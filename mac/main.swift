// Today (formerly Daytick): Mac app (window + menu bar panel) around the web app in ../index.html.
// Serves the bundled web files from a custom app:// scheme so localStorage persists.
// The bundle ID and the app://todo origin stay the same as Daytick's, so existing tasks and history carry over.
// The page's status (open, done, carried) is written to today_status.json, by default in ~/Downloads/claude.
// The folder "today" next to it holds what Claude leaves for the app (brief, watch, council) and state.json, which the app writes.
import Cocoa
import WebKit
import PDFKit
import Carbon.HIToolbox
import ServiceManagement
import UniformTypeIdentifiers

// Folder for today_status.json. The setting keeps its old name (a file path inside that folder):
// defaults write io.github.o1ie12.todo schedulePath /path/to/folder/schedule.md
var statusDir: URL {
    let path = UserDefaults.standard.string(forKey: "schedulePath") ?? "~/Downloads/claude/schedule.md"
    return URL(fileURLWithPath: NSString(string: path).expandingTildeInPath).deletingLastPathComponent()
}

// Every read and write of your files happens here, in order, never on the main thread:
// the first one can wait for macOS to ask "Today would like to access files in your Downloads folder".
let disk = DispatchQueue(label: "today.files")

var moreDir: URL { statusDir.appendingPathComponent("today") }
// Worksheets and pictures used on the whiteboard
var mediaDir: URL { moreDir.appendingPathComponent("media") }
// The journal is private. It lives outside the folder Claude reads and outside Downloads, and only this app opens it.
var journalDir: URL { FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Today/journal") }
func bytes(_ u: URL) -> Int {
    var n = (try? u.resourceValues(forKeys: [.isRegularFileKey, .fileSizeKey])).map { $0.isRegularFile == true ? $0.fileSize ?? 0 : 0 } ?? 0
    if let e = FileManager.default.enumerator(at: u, includingPropertiesForKeys: [.isRegularFileKey, .fileSizeKey]) {
        for case let f as URL in e { if let v = try? f.resourceValues(forKeys: [.isRegularFileKey, .fileSizeKey]), v.isRegularFile == true { n += v.fileSize ?? 0 } }
    }
    return n
}
func safe(_ name: String) -> String {
    let ok = String(name.unicodeScalars.filter { CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_.").contains($0) }.map(Character.init))
    return ok.isEmpty || ok.hasPrefix(".") ? "none" : ok
}

// Every .md note in the folder, for searching. Read-only, and it stays on this Mac.
func notes() -> Data {
    var out: [[String: String]] = []
    let base = statusDir.resolvingSymlinksInPath().path + "/"
    if let e = FileManager.default.enumerator(at: statusDir, includingPropertiesForKeys: nil, options: [.skipsHiddenFiles, .skipsPackageDescendants]) {
        for case let u as URL in e {
            if u.lastPathComponent == "node_modules" { e.skipDescendants(); continue }
            guard u.pathExtension == "md", u.lastPathComponent != "drops.md",
                  let t = try? String(contentsOf: u, encoding: .utf8), t.utf8.count < 400_000 else { continue }
            out.append(["f": u.resolvingSymlinksInPath().path.replacingOccurrences(of: base, with: ""), "t": t])
        }
    }
    return (try? JSONSerialization.data(withJSONObject: out.sorted { $0["f"]! < $1["f"]! })) ?? Data("[]".utf8)
}

final class SchemeHandler: NSObject, WKURLSchemeHandler {
    let root = Bundle.main.resourceURL!.appendingPathComponent("web")
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        var path = task.request.url?.path ?? "/"
        if path == "/" || path.isEmpty { path = "/index.html" }
        // The dashboard's data lives next to today_status.json, so Claude can read and edit it
        let file: URL
        switch path {
        case "/data/dashboard.json": file = statusDir.appendingPathComponent("today_dashboard.json")
        case "/data/brief.json", "/data/watch.json", "/data/council.json", "/data/board.json", "/data/operations.json", "/data/personal.json", "/data/state.json":
            file = moreDir.appendingPathComponent(String(path.dropFirst(6)))
        case _ where path.hasPrefix("/data/media/"): file = mediaDir.appendingPathComponent(safe((path as NSString).lastPathComponent))
        case "/journal/entries.json": file = journalDir.appendingPathComponent("entries.json")
        default: file = root.appendingPathComponent(path)
        }
        guard path.hasPrefix("/data/") || path.hasPrefix("/journal/") else { return reply(task, try? Data(contentsOf: file), file.pathExtension) }
        let id = ObjectIdentifier(task)
        waiting.insert(id)
        disk.async {
            var data: Data?, status = 200
            if path == "/data/notes.json" { data = notes() }
            else {
                do { data = try Data(contentsOf: file) }
                catch { status = (error as NSError).code == NSFileReadNoPermissionError ? 403 : 404; data = Data() }
            }
            DispatchQueue.main.async {
                guard self.waiting.remove(id) != nil else { return }
                self.reply(task, data, path.hasPrefix("/data/media/") ? file.pathExtension : "json", status)
            }
        }
    }
    private var waiting = Set<ObjectIdentifier>()
    private func reply(_ task: WKURLSchemeTask, _ data: Data?, _ ext: String, _ status: Int = 200) {
        guard let data else { task.didFailWithError(URLError(.fileDoesNotExist)); return }
        let types = ["html": "text/html", "js": "text/javascript", "svg": "image/svg+xml", "json": "application/json",
                     "png": "image/png", "jpg": "image/jpeg", "m4a": "audio/mp4", "webmanifest": "application/manifest+json"]
        // An HTTP-style response so fetch() in the page sees response.ok
        task.didReceive(HTTPURLResponse(url: task.request.url!, statusCode: status, httpVersion: "HTTP/1.1",
                                        headerFields: ["Content-Type": "\(types[ext] ?? "application/octet-stream"); charset=utf-8",
                                                       "Content-Length": "\(data.count)", "Cache-Control": "no-store"])!)
        task.didReceive(data)
        task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) { waiting.remove(ObjectIdentifier(task)) }
}

// The menu bar panel. A non-activating floating panel (instead of NSPopover) so it opens
// over full-screen apps and on every Space without switching you back to the desktop.
final class MenuPanel: NSPanel {
    private var clickMonitor: Any?

    init(content: NSView) {
        super.init(contentRect: NSRect(origin: .zero, size: content.frame.size),
                   styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        isFloatingPanel = true
        level = .popUpMenu
        collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .transient, .ignoresCycle]
        hidesOnDeactivate = false
        becomesKeyOnlyIfNeeded = false
        isOpaque = false
        backgroundColor = .clear
        hasShadow = true
        isReleasedWhenClosed = false
        let container = NSView(frame: content.frame)
        container.wantsLayer = true
        container.layer?.cornerRadius = 12
        container.layer?.masksToBounds = true
        content.autoresizingMask = [.width, .height]
        container.addSubview(content)
        contentView = container
    }

    override var canBecomeKey: Bool { true }

    // An inactive app's Edit menu doesn't receive shortcuts, so handle the common ones here
    override func performKeyEquivalent(with event: NSEvent) -> Bool {
        let mods = event.modifierFlags.intersection(.deviceIndependentFlagsMask)
        if mods == .command || mods == [.command, .shift], let key = event.charactersIgnoringModifiers?.lowercased() {
            let actions: [String: Selector] = ["x": #selector(NSText.cut(_:)), "c": #selector(NSText.copy(_:)),
                                               "v": #selector(NSText.paste(_:)), "a": #selector(NSText.selectAll(_:)),
                                               "z": mods.contains(.shift) ? Selector(("redo:")) : Selector(("undo:"))]
            if let action = actions[key], NSApp.sendAction(action, to: nil, from: self) { return true }
        }
        return super.performKeyEquivalent(with: event)
    }

    var isShown: Bool { isVisible }

    func show(below button: NSStatusBarButton) {
        guard let buttonWindow = button.window else { return }
        let anchor = buttonWindow.convertToScreen(button.convert(button.bounds, to: nil))
        let screen = buttonWindow.screen ?? NSScreen.main!
        var origin = NSPoint(x: anchor.midX - frame.width / 2, y: anchor.minY - frame.height - 6)
        origin.x = min(max(origin.x, screen.visibleFrame.minX + 8), screen.visibleFrame.maxX - frame.width - 8)
        setFrameOrigin(origin)
        makeKeyAndOrderFront(nil)
        // Close when clicking anywhere outside the app
        clickMonitor = NSEvent.addGlobalMonitorForEvents(matching: [.leftMouseDown, .rightMouseDown]) { [weak self] _ in
            self?.performClose(nil)
        }
    }

    override func performClose(_ sender: Any?) {
        if let m = clickMonitor { NSEvent.removeMonitor(m); clickMonitor = nil }
        orderOut(nil)
    }

    // Widen to the right (side panel), keeping the left edge and staying on screen
    func setWidth(_ w: CGFloat) {
        var f = frame
        f.size.width = w
        if let vf = screen?.visibleFrame, f.maxX > vf.maxX - 8 { f.origin.x = vf.maxX - 8 - w }
        setFrame(f, display: true, animate: false)
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    var statusItem: NSStatusItem!
    var popover: MenuPanel!
    var window: NSWindow!
    var hotKey: EventHotKeyRef?, talkKey: EventHotKeyRef?, grabKey: EventHotKeyRef?
    let voice = Voice()
    let brain = Brain(), control = Control(), later = Later()
    var web: WKWebView? { window.contentView?.subviews.first as? WKWebView }
    func js(_ code: String, _ args: [String: Any] = [:]) { web?.callAsyncJavaScript(code, arguments: args, in: nil, in: .page, completionHandler: nil) }

    // Each view gets its own web view; they share one data store, and the page
    // listens for storage events, so the window and the panel stay in sync.
    func makeWebView(size: NSSize, ctx: String, page: String = "index.html") -> WKWebView {
        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name: "todo")
        config.setURLSchemeHandler(SchemeHandler(), forURLScheme: "app")
        config.websiteDataStore = .default()
        let wv = WKWebView(frame: NSRect(origin: .zero, size: size), configuration: config)
        wv.setValue(false, forKey: "drawsBackground")
        if #available(macOS 13.3, *) { wv.isInspectable = true }  // lets Safari's Develop menu inspect the page
        wv.navigationDelegate = self
        wv.uiDelegate = self
        wv.load(URLRequest(url: URL(string: "app://todo/\(page)?ctx=\(ctx)")!))
        return wv
    }

    func applicationDidFinishLaunching(_ n: Notification) {
        voice.tell = { [weak self] e, v in self?.js("voice(e, v)", ["e": e, "v": v]) }
        later.tell = { [weak self] e, v in e == "level" ? self?.js("voice('level', v)", ["v": v]) : self?.js("later_(e, v)", ["e": e, "v": v]) }
        // Menu bar panel
        let panelView = makeWebView(size: NSSize(width: 340, height: 460), ctx: "panel")
        popover = MenuPanel(content: panelView)

        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        statusItem.button?.image = NSImage(systemSymbolName: "checklist", accessibilityDescription: "Today")
        statusItem.button?.action = #selector(clicked)
        statusItem.button?.target = self
        statusItem.button?.imagePosition = .imageLeading
        statusItem.button?.sendAction(on: [.leftMouseUp, .rightMouseUp])

        // Main window
        // A real title bar (same color as the page) so the window can be dragged around like any Mac app
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1100, height: 720),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                          backing: .buffered, defer: false)
        window.title = "Today"
        window.titleVisibility = .hidden
        window.titlebarAppearsTransparent = true
        // An empty toolbar gives the taller title bar, so the window buttons sit inside the glass sidebar
        // and the whole top strip (date and clock) drags the window
        window.toolbar = NSToolbar(identifier: "main")
        window.toolbarStyle = .unified
        window.titlebarSeparatorStyle = .none
        window.isReleasedWhenClosed = false
        window.minSize = NSSize(width: 560, height: 560)
        window.delegate = self
        window.setFrameAutosaveName("MainWindow")
        if !window.setFrameUsingName("MainWindow") { window.center() }
        applyDockPolicy()
        if showInDock { showWindow() }

        registerHotKey()
        disk.async { self.watchBoard() }
    }

    // A note saved as today/board.json shows up on the whiteboard a moment later
    var board: DispatchSourceFileSystemObject?
    func watchBoard() {
        let file = moreDir.appendingPathComponent("board.json"), fd = open(moreDir.path, O_EVTONLY)
        guard fd >= 0 else { return }
        let stamp = { (try? FileManager.default.attributesOfItem(atPath: file.path))?[.modificationDate] as? Date }
        var last = stamp()
        let w = DispatchSource.makeFileSystemObjectSource(fileDescriptor: fd, eventMask: .write, queue: disk)
        w.setEventHandler { [weak self] in
            let now = stamp()
            guard now != last else { return }
            last = now
            DispatchQueue.main.async { self?.js("refresh()") }
        }
        w.setCancelHandler { close(fd) }
        w.resume()
        DispatchQueue.main.async { self.board = w }
    }

    // Messages from the page: panel width, Dock visibility, open the window
    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        // The dashboard reports its background color so the glass matches (light or dark)
        if let hex = body["bg"] as? String, message.webView?.window === window, let c = color(hex) {
            window.appearance = NSAppearance(named: c.brightnessComponent < 0.5 ? .darkAqua : .aqua)
        }
        if let w = body["panelWidth"] as? Double, message.webView?.window === popover {
            popover.setWidth(CGFloat(w))
        }
        if let dock = body["dock"] as? Bool, dock != showInDock {
            showInDock = dock
            applyDockPolicy()
        }
        if body["open"] as? String == "window" { showWindow() }
        if body["open"] as? String == "dashboard" { showDashboard() }
        if let json = body["dash"] as? String { writeDashboard(json) }
        if let json = body["state"] as? String { writeState(json) }
        if let t = body["copy"] as? String { NSPasteboard.general.clearContents(); NSPasteboard.general.setString(t, forType: .string) }
        if let l = body["link"] as? String, let u = URL(string: l), u.scheme == "https" { NSWorkspace.shared.open(u) }
        if let id = body["fetch"] as? String, let u = URL(string: body["url"] as? String ?? ""), u.scheme == "https" { read(u, id) }
        if let f = body["note"] as? String, f.hasSuffix(".md"), !f.contains("..") { NSWorkspace.shared.open(statusDir.appendingPathComponent(f)) }
        if let n = body["names"] as? String { voice.names = n.components(separatedBy: "\n") }
        if let words = body["think"] as? String {
            let id = body["id"] as? Int ?? 0
            brain.read(words, place: body["place"] as? String ?? "") { [weak self] a, d in self?.js("thought(id, a, d)", ["id": id, "a": a, "d": d]) }
        }
        if let words = body["chat"] as? String {
            let id = body["id"] as? Int ?? 0
            brain.chat(words, facts: body["facts"] as? String ?? "", before: body["before"] as? String ?? "") { [weak self] t in self?.js("chatted(id, t)", ["id": id, "t": t]) }
        }
        if body["warm"] != nil { brain.warm() }
        if body["listen"] != nil { voice.listen() }
        if body["stop"] != nil { voice.stop() }
        if let on = body["ears"] as? Bool { voice.keepListening(on) }
        if body["cut"] != nil { voice.cut() }
        if let j = body["journal"] as? String { writeJournal(j) }
        if let t = body["journalOut"] as? String { exportJournal(t) }
        if body["sizes"] != nil {
            disk.async { [weak self] in
                let a = bytes(moreDir) + bytes(statusDir.appendingPathComponent("today_dashboard.json")) + bytes(statusDir.appendingPathComponent("today_status.json")), b = bytes(journalDir), c = bytes(Bundle.main.bundleURL)
                DispatchQueue.main.async { self?.js("sizes_(a, b, c)", ["a": a, "b": b, "c": c]) }
            }
        }
        works(body)
        if let n = body["media"] as? String, let b = body["b64"] as? String, let d = Data(base64Encoded: b) { keep(d, mediaDir.appendingPathComponent(safe(n))) }
        if let names = body["trash"] as? [String] {
            disk.async { for n in names { try? FileManager.default.trashItem(at: mediaDir.appendingPathComponent(safe(n)), resultingItemURL: nil) } }
        }
        if let b = body["shot"] as? String, let d = Data(base64Encoded: b) { keep(d, moreDir.appendingPathComponent("shot.png")) }
        if let b = body["pdf"] as? String, let d = Data(base64Encoded: b) { pages(d) }
        if body["haptic"] != nil { NSHapticFeedbackManager.defaultPerformer.perform(.alignment, performanceTime: .now) }
        // Tasks left, shown next to the menu bar icon (0 hides it)
        if let n = body["count"] as? Int {
            statusItem.button?.title = n > 0 ? " \(n)" : ""
        }
        if let json = body["export"] as? String { saveBackup(json, name: body["filename"] as? String, from: message.webView) }
        if body["import"] as? Bool == true { openBackup(into: message.webView) }
        if let status = body["status"] as? String { writeStatus(status) }
    }

    // Orders for the Mac itself (control.swift). Every answer goes back the same way a page that was read does
    func works(_ body: [String: Any]) {
        let id = body["id"] as? String ?? "", back = { [weak self] (ok: Bool, t: String) in self?.js("got(id, ok, text)", ["id": id, "ok": ok, "text": t]); return }
        if body["apps"] != nil { control.list { back(true, $0) } }
        if let a = body["openApp"] as? String { control.open(a) { back($0, "") } }
        if let a = body["quitApp"] as? String { back(control.quit(a), "") }
        if let v = body["volume"] as? String { control.volume(v) { back($0, $1) } }
        if let m = body["music"] as? String { control.music(m) { back(true, ($0 ? "ok:" : "no:") + $1) } }
        if let w = body["find"] as? String { control.find(w, kind: body["kind"] as? String ?? "", days: body["days"] as? Int ?? -1, span: body["span"] as? Int ?? 0) { back(true, $0) } }
        if let f = body["openFile"] as? String { back(control.openFile(f), "") }
        if let n = body["record"] as? String { voice.keepListening(false); later.record(n) }
        if let save = body["recordStop"] as? Bool { later.stop(save) }
        if let n = body["replay"] as? String { voice.keepListening(false); n.isEmpty ? later.stopPlaying() : later.play(n) }
        if let n = body["forget"] as? String { disk.async { try? FileManager.default.trashItem(at: Later.file(n), resultingItemURL: nil) } }
    }

    // ⌥G in any app: the highlighted words become a task that remembers where they came from
    func grab() {
        control.grab { [weak self] got in
            guard let self, let button = self.statusItem.button, let page = self.panelWebView else { return }
            guard let t = got["text"], !t.isEmpty else { return self.flash(button, got.isEmpty ? "" : "Nothing highlighted") }
            page.callAsyncJavaScript("grabbed(g)", arguments: ["g": got], in: nil, in: .page) { _ in self.flash(button, "Added") }
        }
    }
    func flash(_ b: NSStatusBarButton, _ t: String) {
        guard !t.isEmpty else { return }
        b.title = " " + t
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { self.panelWebView?.evaluateJavaScript("render()") }
    }

    // today_status.json records what got done and what piled up.
    // Written at most once every few seconds, and only if the folder exists.
    var pendingStatus: String?
    func writeStatus(_ json: String) {
        let first = pendingStatus == nil
        pendingStatus = json
        guard first else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) {
            guard let text = self.pendingStatus else { return }
            self.pendingStatus = nil
            disk.async {
                let dir = statusDir
                guard FileManager.default.fileExists(atPath: dir.path) else { return }
                try? text.write(to: dir.appendingPathComponent("today_status.json"), atomically: true, encoding: .utf8)
            }
        }
    }

    // today_dashboard.json: events, areas, goals, monthly numbers and reviews (written right away)
    func writeDashboard(_ json: String) { save(json, statusDir.appendingPathComponent("today_dashboard.json")) }

    // today/state.json: questions for Council, what was cleared, and what the watched pages said last time
    func writeState(_ json: String) { save(json, moreDir.appendingPathComponent("state.json")) }

    // The journal. One older copy a day is kept beside it, so a bad save can never cost more than a day.
    func writeJournal(_ json: String) {
        disk.async {
            let f = journalDir.appendingPathComponent("entries.json"), old = journalDir.appendingPathComponent("entries-before.json"), fm = FileManager.default
            do {
                try fm.createDirectory(at: journalDir, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
                let made = (try? fm.attributesOfItem(atPath: old.path))?[.modificationDate] as? Date
                if fm.fileExists(atPath: f.path), made.map({ Date().timeIntervalSince($0) > 72000 }) ?? true, let d = try? Data(contentsOf: f) { try? d.write(to: old, options: .atomic) }
                try Data(json.utf8).write(to: f, options: .atomic)
            } catch { DispatchQueue.main.async { self.alert("Couldn't save your journal", error.localizedDescription) } }
        }
    }
    // Everything in one folder: the words as a text file, the recordings beside it
    func exportJournal(_ text: String) {
        let panel = NSOpenPanel()
        panel.canChooseDirectories = true; panel.canChooseFiles = false; panel.canCreateDirectories = true
        panel.prompt = "Export here"; panel.message = "Your journal is saved as a folder with a text file and your recordings"
        guard panel.runModal() == .OK, let base = panel.url else { return }
        let day = DateFormatter(); day.dateFormat = "yyyy-MM-dd HH.mm"
        let to = base.appendingPathComponent("Journal " + day.string(from: Date()))
        disk.async {
            do {
                try FileManager.default.createDirectory(at: to, withIntermediateDirectories: true)
                try text.write(to: to.appendingPathComponent("Journal.txt"), atomically: true, encoding: .utf8)
                for f in (try? FileManager.default.contentsOfDirectory(at: journalDir, includingPropertiesForKeys: nil)) ?? [] where f.pathExtension == "m4a" { try FileManager.default.copyItem(at: f, to: to.appendingPathComponent(f.lastPathComponent)) }
                DispatchQueue.main.async { NSWorkspace.shared.activateFileViewerSelecting([to]) }
            } catch { DispatchQueue.main.async { self.alert("Couldn't export your journal", error.localizedDescription) } }
        }
    }

    func save(_ json: String, _ file: URL) {
        disk.async {
            do {
                guard FileManager.default.fileExists(atPath: statusDir.path) else { throw CocoaError(.fileNoSuchFile) }
                try FileManager.default.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
                try json.write(to: file, atomically: true, encoding: .utf8)
            } catch { DispatchQueue.main.async { self.alert("Couldn't save \(file.lastPathComponent)", error.localizedDescription) } }
        }
    }

    func keep(_ data: Data, _ file: URL) {
        disk.async {
            do {
                try FileManager.default.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
                try data.write(to: file, options: .atomic)
            } catch { DispatchQueue.main.async { self.alert("Couldn't save \(file.lastPathComponent)", error.localizedDescription) } }
        }
    }

    // A worksheet becomes one picture per page, so it can be written on
    func pages(_ data: Data) {
        disk.async {
            var out: [[String: Any]] = []
            if let doc = PDFDocument(data: data) {
                let id = String(Int(Date().timeIntervalSince1970), radix: 36)
                try? FileManager.default.createDirectory(at: mediaDir, withIntermediateDirectories: true)
                for i in 0..<min(12, doc.pageCount) {
                    guard let page = doc.page(at: i) else { continue }
                    let box = page.bounds(for: .cropBox), turned = page.rotation % 180 != 0
                    let w = turned ? box.height : box.width, h = turned ? box.width : box.height
                    guard w > 0, h > 0 else { continue }
                    let k = 1600 / max(w, h), W = Int(w * k), H = Int(h * k)
                    guard let g = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { continue }
                    g.setFillColor(.white)
                    g.fill(CGRect(x: 0, y: 0, width: W, height: H))
                    g.scaleBy(x: k, y: k)
                    page.draw(with: .cropBox, to: g)
                    guard let img = g.makeImage(), let png = NSBitmapImageRep(cgImage: img).representation(using: .png, properties: [:]) else { continue }
                    let name = "page-\(id)-\(i + 1).png"
                    if (try? png.write(to: mediaDir.appendingPathComponent(name), options: .atomic)) != nil { out.append(["src": name, "w": W, "h": H]) }
                }
            }
            let json = (try? JSONSerialization.data(withJSONObject: out)).map { String(decoding: $0, as: UTF8.self) } ?? "[]"
            DispatchQueue.main.async { self.js("pdfDone(j)", ["j": json]) }
        }
    }

    // "Picture or PDF" on the whiteboard
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        completionHandler(panel.runModal() == .OK ? panel.urls : nil)
    }

    // Reads a page listed in today/watch.json. Nothing about you is sent, only the request for the page.
    func read(_ u: URL, _ id: String) {
        var r = URLRequest(url: u, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 25)
        r.setValue("Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Safari/605.1.15", forHTTPHeaderField: "User-Agent")
        URLSession.shared.dataTask(with: r) { d, res, _ in
            let ok = (res as? HTTPURLResponse)?.statusCode == 200 && (d?.count ?? 0) < 4_000_000
            let text = ok ? String(decoding: d ?? Data(), as: UTF8.self) : ""
            DispatchQueue.main.async { self.js("got(id, ok, text)", ["id": id, "ok": ok, "text": text]) }
        }.resume()
    }

    // The app window is the dashboard; the menu bar panel is the quick task list
    @objc func showDashboard() { showWindow() }

    // Backups use native Save/Open dialogs; the page builds and restores the JSON.
    func saveBackup(_ json: String, name: String?, from wv: WKWebView?) {
        popover.performClose(nil)
        let panel = NSSavePanel()
        panel.nameFieldStringValue = name ?? "today-backup.json"
        panel.allowedContentTypes = [.json]
        NSApp.activate(ignoringOtherApps: true)
        guard panel.runModal() == .OK, let url = panel.url else { return }
        do {
            try json.write(to: url, atomically: true, encoding: .utf8)
            wv?.evaluateJavaScript("backupSaved()")
        } catch { alert("Couldn't save the file", error.localizedDescription) }
    }

    func openBackup(into wv: WKWebView?) {
        popover.performClose(nil)
        let panel = NSOpenPanel()
        panel.allowedContentTypes = [.json]
        NSApp.activate(ignoringOtherApps: true)
        guard panel.runModal() == .OK, let url = panel.url,
              let text = try? String(contentsOf: url, encoding: .utf8) else { return }
        let confirm = NSAlert()
        confirm.messageText = "Restore this backup?"
        confirm.informativeText = "Your current tasks, history and settings will be replaced."
        confirm.addButton(withTitle: "Restore")
        confirm.addButton(withTitle: "Cancel")
        guard confirm.runModal() == .alertFirstButtonReturn else { return }
        // Restore in the window's page; the storage event syncs the menu bar panel
        let target = panelWebView ?? wv
        target?.callAsyncJavaScript("return restoreBackup(text)", arguments: ["text": text], in: nil, in: .page) { result in
            if case .success(let ok) = result, ok as? Bool == false {
                self.alert("That file isn't a Today backup", "Choose a file saved with “save backup”.")
            }
        }
    }

    func color(_ hex: String) -> NSColor? {
        let h = hex.trimmingCharacters(in: CharacterSet(charactersIn: "# \n"))
        guard h.count == 6, let v = UInt32(h, radix: 16) else { return nil }
        return NSColor(srgbRed: CGFloat(v >> 16 & 255) / 255, green: CGFloat(v >> 8 & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: 1)
    }

    func alert(_ title: String, _ info: String) {
        let a = NSAlert(); a.messageText = title; a.informativeText = info; a.runModal()
    }

    // Remembered natively too, so a menu-bar-only launch doesn't flash the window or Dock icon
    var showInDock: Bool {
        get { UserDefaults.standard.object(forKey: "showInDock") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "showInDock") }
    }

    func applyDockPolicy() {
        NSApp.setActivationPolicy(showInDock ? .regular : .accessory)
        // Switching to .accessory hides the app's windows; bring the window back if it was open
        if window.isVisible { DispatchQueue.main.async { self.window.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true) } }
    }

    // If a page's web process is ended (memory pressure, sleep), load it again instead of staying blank
    func webViewWebContentProcessDidTerminate(_ wv: WKWebView) { wv.reload() }

    // Links to the web (About, Updates) open in the default browser
    func webView(_ wv: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = action.request.url, url.scheme == "https" || url.scheme == "http",
           action.navigationType == .linkActivated || action.targetFrame == nil {
            NSWorkspace.shared.open(url); decisionHandler(.cancel); return
        }
        decisionHandler(.allow)
    }
    func webView(_ wv: WKWebView, createWebViewWith c: WKWebViewConfiguration, for action: WKNavigationAction,
                 windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url { NSWorkspace.shared.open(url) }
        return nil
    }

    // Clicking the Dock icon reopens the window after it was closed
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows: Bool) -> Bool {
        if !hasVisibleWindows { showWindow() }
        return true
    }

    @objc func showWindow() {
        popover.performClose(nil)
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        // A fresh page each time the window opens
        if web == nil {
            // The page is see-through and sits on macOS's own glass, which blurs whatever is behind the window
            let glass = NSVisualEffectView(frame: NSRect(origin: .zero, size: window.frame.size))
            glass.material = .underWindowBackground
            glass.blendingMode = .behindWindow
            glass.state = .active
            window.contentView = glass
            let wv = makeWebView(size: glass.bounds.size, ctx: "dash", page: "dashboard.html")
            wv.setValue(false, forKey: "automaticallyAdjustsContentInsets")  // draw under the title bar too
            wv.frame = glass.bounds
            wv.autoresizingMask = [.width, .height]
            glass.addSubview(wv)
            wheelKind = ""
            window.makeFirstResponder(wv)
        }
        // The page cannot tell a mouse wheel from a trackpad, and on the whiteboard one zooms while the other slides
        if wheelWatch == nil {
            wheelWatch = NSEvent.addLocalMonitorForEvents(matching: .scrollWheel) { [weak self] e in
                guard let self, let web = self.web, e.window === self.window else { return e }
                // fingers have a beginning and an end, a wheel never does. some mice scroll as finely as a trackpad, so that alone says nothing
                let kind = !e.phase.isEmpty || !e.momentumPhase.isEmpty ? "pad" : e.hasPreciseScrollingDeltas ? "fine" : "notch"
                if kind != self.wheelKind { self.wheelKind = kind; web.evaluateJavaScript("wheelKind='\(kind)';0") }
                return e
            }
        }
    }

    // A journal recording is finished and kept before the window or the app goes away
    func windowShouldClose(_ w: NSWindow) -> Bool {
        guard w === window, later.busy else { return true }
        later.stop(true)
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { w.close() }
        return false
    }
    func applicationShouldTerminate(_ a: NSApplication) -> NSApplication.TerminateReply {
        guard later.busy else { return .terminateNow }
        later.stop(true)
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { disk.async { DispatchQueue.main.async { a.reply(toApplicationShouldTerminate: true) } } }
        return .terminateLater
    }

    // Closing the window drops its page. Everything is already saved, and it frees the memory.
    func windowWillClose(_ n: Notification) {
        guard (n.object as? NSWindow) === window else { return }
        voice.keepListening(false)
        later.stop(false); later.stopPlaying()
        window.contentView = NSView()
    }

    private var wheelWatch: Any?
    private var wheelKind = ""
    var panelWebView: WKWebView? { popover.contentView?.subviews.first as? WKWebView }

    @objc func clicked() {
        if NSApp.currentEvent?.type == .rightMouseUp { showMenu() } else { togglePanel() }
    }

    @objc func togglePanel() {
        if popover.isShown { popover.performClose(nil); return }
        guard let button = statusItem.button else { return }
        popover.show(below: button)
        panelWebView?.evaluateJavaScript("render(); document.getElementById('new')?.focus()")
    }

    func showMenu() {
        let menu = NSMenu()
        menu.addItem(withTitle: "Open Today", action: #selector(showWindow), keyEquivalent: "").target = self
        let login = menu.addItem(withTitle: "Open at Login", action: #selector(toggleLogin), keyEquivalent: "")
        login.target = self
        login.state = SMAppService.mainApp.status == .enabled ? .on : .off
        menu.addItem(.separator())
        menu.addItem(withTitle: "Shortcut: ⌥⌘T", action: nil, keyEquivalent: "").isEnabled = false
        menu.addItem(withTitle: "Quit Today", action: #selector(NSApp.terminate), keyEquivalent: "q")
        statusItem.menu = menu
        statusItem.button?.performClick(nil)
        statusItem.menu = nil
    }

    @objc func toggleLogin() {
        do {
            if SMAppService.mainApp.status == .enabled { try SMAppService.mainApp.unregister() }
            else { try SMAppService.mainApp.register() }
        } catch {
            let a = NSAlert(); a.messageText = "Couldn't change Open at Login"
            a.informativeText = "Move Today into Applications and try again.\n\n\(error.localizedDescription)"
            a.runModal()
        }
    }

    // Global ⌥⌘T toggles the menu bar panel; ⌥J talks to the window; ⌥G grabs highlighted text (Carbon hot keys need no Accessibility permission).
    func registerHotKey() {
        var kinds = [EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed)),
                     EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyReleased))]
        InstallEventHandler(GetApplicationEventTarget(), { _, event, ctx in
            let me = Unmanaged<AppDelegate>.fromOpaque(ctx!).takeUnretainedValue()
            var key = EventHotKeyID()
            GetEventParameter(event, EventParamName(kEventParamDirectObject), EventParamType(typeEventHotKeyID), nil,
                              MemoryLayout<EventHotKeyID>.size, nil, &key)
            let down = GetEventKind(event) == UInt32(kEventHotKeyPressed), id = key.id
            DispatchQueue.main.async {
                if id == 1 { if down { me.togglePanel() } }
                else if id == 3 { if down { me.grab() } }
                else {
                    if down { me.showWindow() }
                    me.js(down ? "talkDown()" : "talkUp()")
                }
            }
            return noErr
        }, 2, &kinds, Unmanaged.passUnretained(self).toOpaque(), nil)
        RegisterEventHotKey(UInt32(kVK_ANSI_T), UInt32(cmdKey | optionKey), EventHotKeyID(signature: OSType(0x54444f21), id: 1),
                            GetApplicationEventTarget(), 0, &hotKey)
        RegisterEventHotKey(UInt32(kVK_ANSI_J), UInt32(optionKey), EventHotKeyID(signature: OSType(0x54444f21), id: 2),
                            GetApplicationEventTarget(), 0, &talkKey)
        RegisterEventHotKey(UInt32(kVK_ANSI_G), UInt32(optionKey), EventHotKeyID(signature: OSType(0x54444f21), id: 3),
                            GetApplicationEventTarget(), 0, &grabKey)
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate

// Standard Edit menu so ⌘C/⌘V/⌘A/⌘Z work in the text field
let mainMenu = NSMenu(), appItem = NSMenuItem(), editItem = NSMenuItem(), windowItem = NSMenuItem()
mainMenu.addItem(appItem); mainMenu.addItem(editItem); mainMenu.addItem(windowItem)
let appMenu = NSMenu(); appItem.submenu = appMenu
appMenu.addItem(withTitle: "Hide Today", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
appMenu.addItem(withTitle: "Quit Today", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
let windowMenu = NSMenu(title: "Window"); windowItem.submenu = windowMenu
windowMenu.addItem(withTitle: "Close", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
windowMenu.addItem(withTitle: "Minimize", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
let edit = NSMenu(title: "Edit"); editItem.submenu = edit
edit.addItem(withTitle: "Undo", action: Selector(("undo:")), keyEquivalent: "z")
edit.addItem(withTitle: "Redo", action: Selector(("redo:")), keyEquivalent: "Z")
edit.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
edit.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
edit.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
edit.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
app.mainMenu = mainMenu
app.run()
