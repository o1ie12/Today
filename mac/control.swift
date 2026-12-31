// Three small jobs for the page: work the Mac by voice, turn highlighted text from any app into a task,
// and record a message to be opened later. None of it can delete a file, and nothing leaves this Mac.
import AVFoundation
import Cocoa
import CoreAudio

final class Control {
    // runs a small tool and gives back what it printed. it never waits on the main thread
    static func run(_ tool: String, _ args: [String], limit: Double = 12, done: @escaping (Bool, String) -> Void) {
        DispatchQueue.global(qos: .userInitiated).async {
            let p = Process(), o = Pipe(), e = Pipe()
            p.executableURL = URL(fileURLWithPath: tool); p.arguments = args; p.standardOutput = o; p.standardError = e
            guard (try? p.run()) != nil else { return DispatchQueue.main.async { done(false, "") } }
            DispatchQueue.global().asyncAfter(deadline: .now() + limit) { if p.isRunning { p.terminate() } }
            let out = String(decoding: o.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self)
            let err = String(decoding: e.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self)
            p.waitUntilExit()
            let ok = p.terminationStatus == 0
            DispatchQueue.main.async { done(ok, (ok ? out : err).trimmingCharacters(in: .whitespacesAndNewlines)) }
        }
    }
    static func script(_ lines: [String], limit: Double = 60, done: @escaping (Bool, String) -> Void) {
        run("/usr/bin/osascript", lines.flatMap { ["-e", $0] }, limit: limit, done: done)
    }

    // ---------- apps ----------
    private var apps: [String: URL] = [:]
    func list(_ done: @escaping (String) -> Void) {
        DispatchQueue.global(qos: .utility).async {
            var found: [String: URL] = [:]
            let home = FileManager.default.homeDirectoryForCurrentUser
            for d in [URL(fileURLWithPath: "/System/Applications"), URL(fileURLWithPath: "/System/Applications/Utilities"), home.appendingPathComponent("Applications"), URL(fileURLWithPath: "/Applications")] {
                for u in (try? FileManager.default.contentsOfDirectory(at: d, includingPropertiesForKeys: nil, options: .skipsHiddenFiles)) ?? [] where u.pathExtension == "app" {
                    found[u.deletingPathExtension().lastPathComponent] = u
                }
            }
            found["Finder"] = URL(fileURLWithPath: "/System/Library/CoreServices/Finder.app")
            if found["Safari"] == nil { found["Safari"] = NSWorkspace.shared.urlForApplication(withBundleIdentifier: "com.apple.Safari") }
            let json = (try? JSONSerialization.data(withJSONObject: found.keys.sorted())).map { String(decoding: $0, as: UTF8.self) } ?? "[]"
            DispatchQueue.main.async { self.apps = found; done(json) }
        }
    }
    func open(_ name: String, done: @escaping (Bool) -> Void) {
        guard let u = apps[name] else { return done(false) }
        NSWorkspace.shared.openApplication(at: u, configuration: .init()) { a, _ in DispatchQueue.main.async { done(a != nil) } }
    }
    // the polite way: the app can still ask you to save
    func quit(_ name: String) -> Bool {
        guard let u = apps[name], name != "Finder" else { return false }
        let L = NSWorkspace.shared.runningApplications.filter { $0.bundleURL?.standardizedFileURL == u.standardizedFileURL && $0 != .current }
        L.forEach { $0.terminate() }
        return !L.isEmpty
    }

    // ---------- sound ----------
    func volume(_ v: String, done: @escaping (Bool, String) -> Void) {
        let set: String
        switch v {
        case "mute": set = "set volume with output muted"
        case "unmute": set = "set volume without output muted"
        case "up": set = "set volume output volume ((output volume of (get volume settings)) + 12)"
        case "down": set = "set volume output volume ((output volume of (get volume settings)) - 12)"
        default: guard let n = Int(v) else { return done(false, "") }; set = "set volume output volume \(min(100, max(0, n)))"
        }
        Control.script([set, "output volume of (get volume settings)"], done: done)
    }
    func music(_ what: String, done: @escaping (Bool, String) -> Void) {
        let does = ["play": "play", "pause": "pause", "next": "next track", "previous": "previous track", "what": ""]
        guard let line = does[what] else { return done(false, "") }
        guard let u = NSWorkspace.shared.urlForApplication(withBundleIdentifier: "com.spotify.client") else { return done(false, "none") }
        let on = !NSRunningApplication.runningApplications(withBundleIdentifier: "com.spotify.client").isEmpty
        let go = {
            Control.script(["tell application id \"com.spotify.client\"", line, what == "pause" ? "" : "delay 0.4",
                            "if player state is playing then return (name of current track) & \" by \" & (artist of current track)", "return \"\"", "end tell"].filter { !$0.isEmpty }) { ok, t in
                done(ok, !ok && t.contains("-1743") ? "denied" : t)
            }
        }
        if on { return go() }
        guard what == "play" else { return done(false, "closed") }
        let c = NSWorkspace.OpenConfiguration(); c.activates = false
        NSWorkspace.shared.openApplication(at: u, configuration: c) { _, _ in DispatchQueue.main.asyncAfter(deadline: .now() + 3) { go() } }
    }

    // ---------- files ----------
    // Spotlight already knows every file, so this only asks it. words are cut down to letters and digits before they are used
    func find(_ words: String, kind: String, days: Int, span: Int, done: @escaping (String) -> Void) {
        let w = words.components(separatedBy: CharacterSet.alphanumerics.inverted).filter { !$0.isEmpty }.prefix(6)
        let kinds = ["pdf": "com.adobe.pdf", "picture": "public.image", "video": "public.movie", "slides": "public.presentation", "spreadsheet": "public.spreadsheet", "document": "public.content", "song": "public.audio"]
        var q = w.map { "kMDItemDisplayName == \"*\($0)*\"cd" }
        if let k = kinds[kind] { q.append("kMDItemContentTypeTree == \"\(k)\"") }
        if days >= 0 {
            q.append("(kMDItemFSContentChangeDate >= $time.today(-\(days)) || kMDItemDateAdded >= $time.today(-\(days)))")
            if span > 0 { q.append("(kMDItemFSContentChangeDate < $time.today(-\(days - span)) || kMDItemDateAdded < $time.today(-\(days - span)))") }
        }
        q.append("kMDItemContentTypeTree != \"public.folder\" && kMDItemContentTypeTree != \"com.apple.application\" && kMDItemContentTypeTree != \"public.source-code\"")
        let home = NSHomeDirectory()
        Control.run("/usr/bin/mdfind", ["-attr", "kMDItemFSContentChangeDate", "-onlyin", home, q.joined(separator: " && ")], limit: 8) { _, t in
            var L: [[String: String]] = []
            for l in t.components(separatedBy: "\n") {
                guard let r = l.range(of: "   kMDItemFSContentChangeDate = ") else { continue }
                let path = String(l[..<r.lowerBound]), rel = path.replacingOccurrences(of: home + "/", with: "")
                if rel.hasPrefix("Library/") || rel.contains("node_modules/") || rel.contains("/.") || rel.contains(".app/") || !Control.document(path) { continue }
                L.append(["path": path, "at": String(l[r.upperBound...])])
            }
            L.sort { $0["at"]! > $1["at"]! }
            done((try? JSONSerialization.data(withJSONObject: Array(L.prefix(8)))).map { String(decoding: $0, as: UTF8.self) } ?? "[]")
        }
    }
    // things that would run instead of open are never opened from here
    static func document(_ path: String) -> Bool {
        !["app", "command", "sh", "zsh", "tool", "terminal", "scpt", "scptd", "applescript", "workflow", "action", "pkg", "mpkg", "dmg", "jar", "webloc", "inetloc", "fileloc", "py", "rb", "pl", "js", "mobileconfig", "prefpane", ""].contains((path as NSString).pathExtension.lowercased())
    }
    func openFile(_ path: String) -> Bool {
        guard path.hasPrefix("/"), Control.document(path) else { return false }
        return NSWorkspace.shared.open(URL(fileURLWithPath: path))
    }

    // ---------- grab: highlighted text in any app ----------
    private var asked = false
    static let browsers = ["com.google.Chrome": "URL of active tab of front window", "com.brave.Browser": "URL of active tab of front window", "com.microsoft.edgemac": "URL of active tab of front window",
                           "company.thebrowser.Browser": "URL of active tab of front window", "com.apple.Safari": "URL of front document"]
    func grab(_ done: @escaping ([String: String]) -> Void) {
        guard let app = NSWorkspace.shared.frontmostApplication, app != .current else { return done([:]) }
        var got = ["app": app.localizedName ?? ""]
        let finish = { (text: String) in
            got["text"] = String(text.trimmingCharacters(in: .whitespacesAndNewlines).prefix(4000))
            guard !got["text"]!.isEmpty, let id = app.bundleIdentifier, let ask = Control.browsers[id] else { return done(got) }
            Control.script(["tell application id \"\(id)\" to get \(ask)"]) { ok, t in if ok { got["url"] = t }; done(got) }
        }
        let board = NSPasteboard.general, secret = NSPasteboard.PasteboardType("org.nspasteboard.ConcealedType")
        guard AXIsProcessTrusted() else {
            // without permission to read other apps, it takes what you copied
            if !asked { asked = true; AXIsProcessTrustedWithOptions([kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary) }
            got["copied"] = "1"
            return finish(board.types?.contains(secret) == true ? "" : board.string(forType: .string) ?? "")
        }
        func value(_ e: AXUIElement, _ k: String) -> CFTypeRef? { var v: CFTypeRef?; return AXUIElementCopyAttributeValue(e, k as CFString, &v) == .success ? v : nil }
        let ax = AXUIElementCreateApplication(app.processIdentifier)
        AXUIElementSetMessagingTimeout(ax, 0.6)
        if let w = value(ax, kAXFocusedWindowAttribute), let d = value(w as! AXUIElement, kAXDocumentAttribute) as? String, let u = URL(string: d), u.isFileURL { got["file"] = u.path }
        if let f = value(ax, kAXFocusedUIElementAttribute), let t = value(f as! AXUIElement, kAXSelectedTextAttribute) as? String, !t.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { return finish(t) }
        // some apps do not say what is selected, so copy it and put the clipboard back as it was
        let old = (board.pasteboardItems ?? []).map { i -> NSPasteboardItem in let n = NSPasteboardItem(); for t in i.types { if let d = i.data(forType: t) { n.setData(d, forType: t) } }; return n }
        let was = board.changeCount
        for down in [true, false] { let e = CGEvent(keyboardEventSource: nil, virtualKey: 8, keyDown: down); e?.flags = .maskCommand; e?.post(tap: .cghidEventTap) }
        func look(_ n: Int) {
            if board.changeCount == was { return n > 0 ? DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) { look(n - 1) } : finish("") }
            let t = board.string(forType: .string) ?? ""
            board.clearContents(); if !old.isEmpty { board.writeObjects(old) }
            finish(t)
        }
        look(12)
    }
}

// A message to yourself: one minute, saved in today/later, played back only by the page once its day has come.
final class Later: NSObject, AVCaptureFileOutputRecordingDelegate, AVAudioPlayerDelegate {
    var tell: (String, String) -> Void = { _, _ in }
    private var session: AVCaptureSession?, out: AVCaptureAudioFileOutput?, timer: Timer?, player: AVAudioPlayer?, id = "", began = Date(), keep = true
    private let work = DispatchQueue(label: "later")
    static var dir: URL { moreDir.appendingPathComponent("later") }
    // ids that start with j belong to the journal, which has its own private folder
    static func file(_ id: String) -> URL { (id.hasPrefix("j") ? journalDir : dir).appendingPathComponent(safe(id) + ".m4a") }
    var busy: Bool { session != nil && id.hasPrefix("j") }

    func record(_ name: String) {
        stopPlaying()
        guard session == nil else { return }
        switch AVCaptureDevice.authorizationStatus(for: .audio) {
        case .notDetermined: AVCaptureDevice.requestAccess(for: .audio) { ok in DispatchQueue.main.async { ok ? self.record(name) : self.tell("denied", "") } }; return
        case .authorized: break
        default: return tell("denied", "")
        }
        guard let mic = Voice.microphone(), let input = try? AVCaptureDeviceInput(device: mic) else { return tell("broken", "") }
        let s = AVCaptureSession(), o = AVCaptureAudioFileOutput()
        guard s.canAddInput(input), s.canAddOutput(o) else { return tell("broken", "") }
        s.addInput(input); s.addOutput(o)
        // a voice needs little room: about a quarter of a megabyte a minute
        o.audioSettings = [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 24000, AVNumberOfChannelsKey: 1, AVEncoderBitRateKey: 32000]
        id = name; session = s; out = o; keep = true
        work.async {
            s.startRunning()
            DispatchQueue.main.async {
                guard self.session === s, s.isRunning else { self.end(); return self.tell("broken", "") }
                let tmp = FileManager.default.temporaryDirectory.appendingPathComponent(safe(name) + ".m4a")
                try? FileManager.default.removeItem(at: tmp)
                o.startRecording(to: tmp, outputFileType: .m4a, recordingDelegate: self)
                self.began = Date(); self.tell("recording", "")
                self.timer = Timer.scheduledTimer(withTimeInterval: 0.05, repeats: true) { [weak self] _ in
                    guard let self else { return }
                    let p = self.out?.connections.first?.audioChannels.first?.averagePowerLevel ?? -60, secs = Date().timeIntervalSince(self.began)
                    self.tell("level", Later.slices(p)); self.tell("time", String(format: "%.1f", secs))
                    if secs >= (name.hasPrefix("j") ? 1800 : 60) { self.stop() }
                }
            }
        }
    }
    static func slices(_ power: Float) -> String { let v = min(1, max(0, (power + 46) / 38)), s = String(format: "%.2f,%.2f,%.2f", v, v * 0.7, v * 0.5); return s + ";" + s }
    func stop(_ save: Bool = true) { guard session != nil else { return }; keep = save; timer?.invalidate(); timer = nil; if out?.isRecording == true { out?.stopRecording() } else { end() } }
    private func end() { timer?.invalidate(); timer = nil; if let s = session { work.async { s.stopRunning() } }; session = nil; out = nil }
    func fileOutput(_ o: AVCaptureFileOutput, didFinishRecordingTo tmp: URL, from c: [AVCaptureConnection], error: Error?) {
        DispatchQueue.main.async {
            let secs = Date().timeIntervalSince(self.began), name = self.id, save = self.keep && secs >= 1
            self.end()
            disk.async {
                var ok = false
                if save { try? FileManager.default.createDirectory(at: Later.file(name).deletingLastPathComponent(), withIntermediateDirectories: true); ok = (try? FileManager.default.moveItem(at: tmp, to: Later.file(name))) != nil } else { try? FileManager.default.removeItem(at: tmp) }
                DispatchQueue.main.async { self.tell(ok ? "saved" : save ? "broken" : "dropped", ok ? "\(name)|\(Int(secs.rounded()))" : "") }
            }
        }
    }
    func play(_ name: String) {
        stopPlaying()
        disk.async {
            let d = try? Data(contentsOf: Later.file(name))
            DispatchQueue.main.async {
                guard let d, let p = try? AVAudioPlayer(data: d) else { return self.tell("lost", name) }
                p.delegate = self; p.isMeteringEnabled = true; self.player = p; p.play(); self.tell("playing", name)
                self.timer = Timer.scheduledTimer(withTimeInterval: 0.05, repeats: true) { [weak self] _ in guard let p = self?.player else { return }; p.updateMeters(); self?.tell("level", Later.slices(p.averagePower(forChannel: 0))) }
            }
        }
    }
    func stopPlaying() { guard player != nil else { return }; player?.stop(); player = nil; timer?.invalidate(); timer = nil; tell("ended", "") }
    func audioPlayerDidFinishPlaying(_ p: AVAudioPlayer, successfully ok: Bool) { DispatchQueue.main.async { if p === self.player { self.stopPlaying() } } }
}
