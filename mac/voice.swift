// Hold to talk, or tap once and it keeps listening until you tap again.
// Speech becomes text on this Mac only and is never sent anywhere. Answers are written on screen.
import AVFoundation
import Speech

final class Voice {
    let engine = AVAudioEngine(), rec = SFSpeechRecognizer(locale: Locale(identifier: "en-US"))
    var tell: (String, String) -> Void = { _, _ in }, names: [String] = []
    private var req: SFSpeechAudioBufferRecognitionRequest?, task: SFSpeechRecognitionTask?, text = "", live = false, turn = 0, open = 0
    private var ears = false, lock = NSLock()   // the microphone runs on its own thread, so the request is handed over under a lock

    func listen() {
        if live { return }
        let s = SFSpeechRecognizer.authorizationStatus(), m = AVCaptureDevice.authorizationStatus(for: .audio)
        if s == .notDetermined || m == .notDetermined {
            ears = false
            SFSpeechRecognizer.requestAuthorization { a in
                AVCaptureDevice.requestAccess(for: .audio) { ok in DispatchQueue.main.async { self.tell(ok && a == .authorized ? "ready" : "denied", "") } }
            }
            return
        }
        guard s == .authorized, m == .authorized else { ears = false; return tell("denied", "") }
        guard let rec, rec.isAvailable, rec.supportsOnDeviceRecognition else { ears = false; return tell("broken", "") }
        let node = engine.inputNode, f = node.outputFormat(forBus: 0)
        guard f.sampleRate > 0, f.channelCount > 0 else { ears = false; return tell("broken", "") }
        node.installTap(onBus: 0, bufferSize: 1024, format: f) { b, _ in
            self.lock.lock(); let r = self.req; self.lock.unlock()
            r?.append(b)
            guard let d = b.floatChannelData?[0], b.frameLength > 0 else { return }
            var sum: Float = 0; for i in 0..<Int(b.frameLength) { sum += d[i] * d[i] }
            let level = min(1, sqrt(sum / Float(b.frameLength)) * 9)
            DispatchQueue.main.async { if self.live, !self.ears || level > 0.08 { self.tell("level", String(format: "%.3f", level)) } }
        }
        begin(rec)
        engine.prepare()
        do { try engine.start() } catch { node.removeTap(onBus: 0); drop(); ears = false; return tell("broken", "") }
        live = true; tell("listening", "")
    }
    // one stretch of speech. while it keeps listening, a new one starts after every command
    private func begin(_ rec: SFSpeechRecognizer) {
        let r = SFSpeechAudioBufferRecognitionRequest()
        r.requiresOnDeviceRecognition = true; r.shouldReportPartialResults = true; r.contextualStrings = names
        lock.lock(); req = r; lock.unlock()
        text = ""; turn += 1; open = turn; let mine = turn
        task = rec.recognitionTask(with: r) { res, err in
            DispatchQueue.main.async {
                guard self.open == mine else { return }
                if let res { self.text = res.bestTranscription.formattedString; self.tell("partial", self.text) }
                if res?.isFinal == true || err != nil { self.finish(mine) }
            }
        }
    }
    private func drop() { open = 0; task?.cancel(); task = nil; lock.lock(); req = nil; lock.unlock() }
    private func quiet() { if live { live = false; engine.stop(); engine.inputNode.removeTap(onBus: 0) } }

    func keepListening(_ on: Bool) {
        ears = on
        if on { live ? tell("listening", "") : listen() } else { quiet(); drop() }
    }
    // the page has acted on what was said, so start again from silence
    func cut() { guard live, ears, let rec else { return }; drop(); begin(rec) }

    func stop() {
        guard live, !ears else { return }
        quiet(); req?.endAudio()
        let mine = turn; DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { self.finish(mine) }
    }
    private func finish(_ t: Int) {
        guard open == t else { return }
        drop()
        if ears {   // nothing was said for a while: carry on, but never in a tight circle
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { if self.ears, self.live, self.open == 0, let rec = self.rec { self.begin(rec) } }
            return
        }
        quiet(); tell("final", text)
    }
}
