// Hold to talk, or tap once and it keeps listening until you tap again.
// Speech becomes text on this Mac only and is never sent anywhere.
// It always listens with the Mac's own microphone. Opening the microphone on Bluetooth earbuds puts them
// in phone call mode, which makes everything you are playing sound bad, so theirs is never touched.
import AVFoundation
import CoreAudio
import Speech

final class Voice: NSObject, AVCaptureAudioDataOutputSampleBufferDelegate {
    let rec = SFSpeechRecognizer(locale: Locale(identifier: "en-US"))
    var tell: (String, String) -> Void = { _, _ in }, names: [String] = []
    private var req: SFSpeechAudioBufferRecognitionRequest?, task: SFSpeechRecognitionTask?, text = "", live = false, turn = 0, open = 0
    private var session: AVCaptureSession?, lo: Float = 0, md: Float = 0, deaf = false
    private let work = DispatchQueue(label: "voice", qos: .userInitiated)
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
        guard let mic = Voice.microphone(), let input = try? AVCaptureDeviceInput(device: mic) else { ears = false; return tell("broken", "") }
        let s2 = AVCaptureSession(), out = AVCaptureAudioDataOutput()
        guard s2.canAddInput(input), s2.canAddOutput(out) else { ears = false; return tell("broken", "") }
        out.audioSettings = [AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: Voice.rate, AVNumberOfChannelsKey: 1, AVLinearPCMBitDepthKey: 32,
                             AVLinearPCMIsFloatKey: true, AVLinearPCMIsNonInterleaved: false, AVLinearPCMIsBigEndianKey: false]
        out.setSampleBufferDelegate(self, queue: work)
        s2.addInput(input); s2.addOutput(out)
        session = s2; live = true; begin(rec)
        work.async {
            s2.startRunning()
            DispatchQueue.main.async {
                guard self.session === s2 else { return }
                if s2.isRunning { self.tell("listening", "") } else { self.quiet(); self.drop(); self.ears = false; self.tell("broken", "") }
            }
        }
    }
    static let rate = 16000.0
    // the one built into the Mac, and only if there is none (a closed lid, a desktop Mac) whatever the Mac is set to use
    static func microphone() -> AVCaptureDevice? {
        let kind: AVCaptureDevice.DeviceType
        if #available(macOS 14.0, *) { kind = .microphone } else { kind = .builtInMicrophone }
        let all = AVCaptureDevice.DiscoverySession(deviceTypes: [kind], mediaType: .audio, position: .unspecified).devices
        return all.first { $0.transportType == Int32(bitPattern: kAudioDeviceTransportTypeBuiltIn) } ?? AVCaptureDevice.default(for: .audio)
    }
    // while the app is talking it does not listen, or it would hear itself
    func deafen(_ on: Bool) { lock.lock(); deaf = on; lock.unlock() }

    func captureOutput(_ o: AVCaptureOutput, didOutput b: CMSampleBuffer, from c: AVCaptureConnection) {
        lock.lock(); let r = req, off = deaf; lock.unlock()
        if off { return }
        r?.appendAudioSampleBuffer(b)
        // low, middle and high parts of the voice, about 50 times a second. only these numbers reach the page
        guard let data = CMSampleBufferGetDataBuffer(b) else { return }
        var size = 0, raw: UnsafeMutablePointer<Int8>?
        guard CMBlockBufferGetDataPointer(data, atOffset: 0, lengthAtOffsetOut: nil, totalLengthOut: &size, dataPointerOut: &raw) == noErr, let raw, size >= 4 else { return }
        let n = size / 4, step = Int(Voice.rate / 50), a = Float(1 - exp(-2 * Double.pi * 400 / Voice.rate)), c = Float(1 - exp(-2 * Double.pi * 2000 / Voice.rate))
        var out: [String] = [], loud: Float = 0, i = 0
        raw.withMemoryRebound(to: Float.self, capacity: n) { d in
            while i < n {
                let e = min(n, i + step); var x: Float = 0, y: Float = 0, z: Float = 0
                for k in i..<e { let v = d[k]; lo += a * (v - lo); md += c * (v - md); x += lo * lo; y += (md - lo) * (md - lo); z += (v - md) * (v - md) }
                let m = Float(e - i), q = [sqrt(x / m) * 9, sqrt(y / m) * 12, sqrt(z / m) * 20].map { min(1, $0) }
                loud = max(loud, q.max() ?? 0); out.append(q.map { String(format: "%.3f", $0) }.joined(separator: ",")); i = e
            }
        }
        let said = out.joined(separator: ";"), peak = loud
        DispatchQueue.main.async { if self.live, !self.ears || peak > 0.05 { self.tell("level", said) } }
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
    private func quiet() { live = false; if let s = session { session = nil; work.async { s.stopRunning() } } }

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
