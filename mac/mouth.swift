// Says answers out loud with an open source voice (Kokoro, Apache 2.0) that runs on this Mac. Nothing is sent anywhere.
// The voice is its own small program (speak.c), started when you talk and closed a minute after the last answer.
// Without its files (./mac/voice.sh gets them) answers are only written on screen.
import AVFoundation

final class Mouth: NSObject, AVAudioPlayerDelegate {
    static let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Today/voice")
    var busy: (Bool) -> Void = { _ in }, level: (String) -> Void = { _ in }
    private var run: Process?, feed: FileHandle?, queue: [Data] = [], player: AVAudioPlayer?, timer: Timer?, rest: Timer?, waiting = 0, turn = 0, skip = 0
    private let work = DispatchQueue(label: "mouth", qos: .userInitiated)

    static var volume: Float = 1
    var talking: Bool { player != nil || waiting > 0 }

    // starting it takes about a second, so it starts when you begin to speak, not when the answer is ready
    func warm() {
        keep()
        if run?.isRunning == true { return }
        let exe = Mouth.dir.appendingPathComponent("speak")
        guard FileManager.default.isExecutableFile(atPath: exe.path) else { return }
        let p = Process(), i = Pipe(), o = Pipe()
        p.executableURL = exe; p.arguments = [Mouth.dir.path, "0", "1.0"]; p.standardInput = i; p.standardOutput = o; p.standardError = FileHandle.nullDevice
        guard (try? p.run()) != nil else { return }
        run = p; feed = i.fileHandleForWriting; waiting = 0; skip = 0
        _ = fcntl(i.fileHandleForWriting.fileDescriptor, F_SETNOSIGPIPE, 1)
        let out = o.fileHandleForReading
        work.async {
            while let h = try? out.read(upToCount: 4), h.count == 4 {
                let n = Int(h[0]) | Int(h[1]) << 8 | Int(h[2]) << 16 | Int(h[3]) << 24
                var d = Data()
                while d.count < n, let more = try? out.read(upToCount: n - d.count), !more.isEmpty { d.append(more) }
                DispatchQueue.main.async { if self.run === p { self.got(d) } }
            }
        }
    }
    func say(_ text: String) {
        hush(); warm()
        guard let feed, run?.isRunning == true else { return }
        // a short answer is made in one go, so it flows. a long one is cut after the first sentences, and the rest is made while they are heard
        var parts: [String] = []
        text.enumerateSubstrings(in: text.startIndex..., options: .bySentences) { s, _, _, _ in
            let t = (s ?? "").replacingOccurrences(of: "\n", with: " ").trimmingCharacters(in: .whitespaces); if t.isEmpty { return }
            if let l = parts.last, l.count + t.count < (parts.count == 1 ? 140 : 300) { parts[parts.count - 1] = l + " " + t } else { parts.append(t) }
        }
        waiting = parts.count
        guard waiting > 0 else { return }
        busy(true)
        for t in parts { try? feed.write(contentsOf: Data((String(t.prefix(400)) + "\n").utf8)) }
    }
    // stop at once, and ignore the sentences still being made
    func hush() {
        skip += waiting; waiting = 0; queue = []
        if player != nil { player?.stop(); player = nil }
        timer?.invalidate(); timer = nil; busy(false)
    }
    func close() { hush(); try? feed?.close(); feed = nil; run?.terminate(); run = nil; rest?.invalidate() }
    private func keep() { rest?.invalidate(); rest = Timer.scheduledTimer(withTimeInterval: 60, repeats: false) { [weak self] _ in self?.close() } }

    private func got(_ d: Data) {
        if skip > 0 { skip -= 1; return }
        waiting = max(0, waiting - 1)
        if !d.isEmpty { queue.append(d) }
        if player == nil { next() }
    }
    private func next() {
        guard !queue.isEmpty else {
            player = nil
            if waiting == 0 { timer?.invalidate(); timer = nil; busy(false); keep() }
            return
        }
        guard let p = try? AVAudioPlayer(data: queue.removeFirst()) else { return next() }
        p.delegate = self; p.isMeteringEnabled = true; p.volume = Mouth.volume; player = p; p.play()
        if timer == nil {   // the dots move with the voice
            timer = Timer.scheduledTimer(withTimeInterval: 0.05, repeats: true) { [weak self] _ in
                guard let p = self?.player else { return }
                p.updateMeters()
                let v = min(1, max(0, (p.averagePower(forChannel: 0) + 42) / 36)), s = String(format: "%.2f,%.2f,%.2f", v, v * 0.7, v * 0.5)
                self?.level(s + ";" + s)
            }
        }
    }
    func audioPlayerDidFinishPlaying(_ p: AVAudioPlayer, successfully ok: Bool) { DispatchQueue.main.async { if p === self.player { self.next() } } }
}
