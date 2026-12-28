// Hold to talk. Speech becomes text on this Mac only and is never sent anywhere. Answers are written on screen.
import AVFoundation
import Speech

final class Voice {
    let engine = AVAudioEngine(), rec = SFSpeechRecognizer(locale: Locale(identifier: "en-US"))
    var tell: (String, String) -> Void = { _, _ in }, names: [String] = []
    private var req: SFSpeechAudioBufferRecognitionRequest?, task: SFSpeechRecognitionTask?, text = "", live = false, turn = 0, open = 0

    func listen() {
        if live { return }
        let s = SFSpeechRecognizer.authorizationStatus(), m = AVCaptureDevice.authorizationStatus(for: .audio)
        if s == .notDetermined || m == .notDetermined {
            SFSpeechRecognizer.requestAuthorization { a in
                AVCaptureDevice.requestAccess(for: .audio) { ok in DispatchQueue.main.async { self.tell(ok && a == .authorized ? "ready" : "denied", "") } }
            }
            return
        }
        guard s == .authorized, m == .authorized else { return tell("denied", "") }
        guard let rec, rec.isAvailable, rec.supportsOnDeviceRecognition else { return tell("broken", "") }
        let node = engine.inputNode, f = node.outputFormat(forBus: 0)
        guard f.sampleRate > 0, f.channelCount > 0 else { return tell("broken", "") }
        let r = SFSpeechAudioBufferRecognitionRequest()
        r.requiresOnDeviceRecognition = true; r.shouldReportPartialResults = true; r.contextualStrings = names
        req = r; text = ""; turn += 1; open = turn; let mine = turn
        node.installTap(onBus: 0, bufferSize: 1024, format: f) { b, _ in
            r.append(b)
            guard let d = b.floatChannelData?[0], b.frameLength > 0 else { return }
            var sum: Float = 0; for i in 0..<Int(b.frameLength) { sum += d[i] * d[i] }
            let level = min(1, sqrt(sum / Float(b.frameLength)) * 9)
            DispatchQueue.main.async { if self.live { self.tell("level", String(format: "%.3f", level)) } }
        }
        engine.prepare()
        do { try engine.start() } catch { node.removeTap(onBus: 0); return tell("broken", "") }
        live = true; tell("listening", "")
        task = rec.recognitionTask(with: r) { res, err in
            DispatchQueue.main.async {
                guard self.open == mine else { return }
                if let res { self.text = res.bestTranscription.formattedString; self.tell("partial", self.text) }
                if res?.isFinal == true || err != nil { self.finish(mine) }
            }
        }
    }
    func stop() {
        guard live else { return }
        live = false; engine.stop(); engine.inputNode.removeTap(onBus: 0); req?.endAudio()
        let mine = turn; DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { self.finish(mine) }
    }
    private func finish(_ t: Int) {
        guard open == t else { return }
        if live { live = false; engine.stop(); engine.inputNode.removeTap(onBus: 0) }
        open = 0; task?.cancel(); task = nil; req = nil; tell("final", text)
    }
}
