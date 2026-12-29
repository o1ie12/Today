// Desk drums: the Mac's own microphone feels you tap the desk. A tap is a sudden jump in loudness.
// Only a few numbers about each tap reach the page. No sound is kept or sent anywhere.
import AVFoundation
import CoreAudio

// Finds taps in sound at 16,000 samples a second. Kept apart from the microphone so it can be tested without one.
struct TapFinder {
    private var low: Float = 0, mid: Float = 0, slow: Float = 1e-5, wait = 0, left = 0, peak: Float = 0
    private var a: Float = 0, b: Float = 0, c: Float = 0, late: Float = 0, block: Float = 0, count = 0, before: Float = 0
    private let kl = Float(1 - exp(-2 * Double.pi * 220 / 16000)), km = Float(1 - exp(-2 * Double.pi * 1800 / 16000))
    static let look = 224   // 14 thousandths of a second is enough to tell a palm from a fingernail

    // strength from 0 to 1, then how much of the tap is low, middle and high, and how long it rings
    mutating func feed(_ d: UnsafePointer<Float>, _ n: Int) -> [[Float]] {
        var out: [[Float]] = []
        for i in 0..<n {
            let v = d[i]; low += kl * (v - low); mid += km * (v - mid)
            let h = v - mid, m = mid - low
            if left > 0 {
                a += low * low; b += m * m; c += h * h; peak = max(peak, abs(v - low * 0.5)); if left < TapFinder.look / 2 { late += v * v }
                left -= 1
                if left == 0 {
                    let all = a + b + c + 1e-12
                    out.append([min(1, sqrt(all / Float(TapFinder.look)) * 14), a / all, b / all, c / all, min(1, late / all * 2)])
                    wait = 900; before = 0; block = 0; count = 0
                }
                continue
            }
            block += m * m + h * h + low * low * 0.5; count += 1
            if count == 32 {
                let e = block / 32; block = 0; count = 0
                if wait > 0 { wait -= 32 } else if e > 2.5e-6, e > slow * 14, e > before * 5 { a = 0; b = 0; c = 0; late = 0; peak = 0; left = TapFinder.look }
                before = max(e, before * 0.8); slow += (e > slow ? 0.004 : 0.03) * (e - slow); slow = max(slow, 1e-8)
            }
        }
        return out
    }
}

final class Taps: NSObject, AVCaptureAudioDataOutputSampleBufferDelegate {
    var tell: (String, String) -> Void = { _, _ in }
    private var session: AVCaptureSession?, finder = TapFinder(), want = false
    private let work = DispatchQueue(label: "taps", qos: .userInteractive)

    func set(_ on: Bool) {
        want = on
        guard on else { if let s = session { session = nil; work.async { s.stopRunning() } }; return }
        if session != nil { return }
        switch AVCaptureDevice.authorizationStatus(for: .audio) {
        case .notDetermined: AVCaptureDevice.requestAccess(for: .audio) { ok in DispatchQueue.main.async { ok && self.want ? self.set(true) : self.tell("denied", "") } }; return
        case .authorized: break
        default: tell("denied", ""); return
        }
        guard let mic = Voice.microphone(), let input = try? AVCaptureDeviceInput(device: mic) else { return tell("broken", "") }
        let s = AVCaptureSession(), out = AVCaptureAudioDataOutput()
        guard s.canAddInput(input), s.canAddOutput(out) else { return tell("broken", "") }
        out.audioSettings = [AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: Voice.rate, AVNumberOfChannelsKey: 1, AVLinearPCMBitDepthKey: 32,
                             AVLinearPCMIsFloatKey: true, AVLinearPCMIsNonInterleaved: false, AVLinearPCMIsBigEndianKey: false]
        out.setSampleBufferDelegate(self, queue: work)
        s.addInput(input); s.addOutput(out); session = s
        work.async {
            self.finder = TapFinder(); s.startRunning()
            DispatchQueue.main.async { if self.session === s { self.tell(s.isRunning ? "on" : "broken", Taps.loud() ? "speakers" : "ears") } }
        }
    }
    // through the Mac's speakers the microphone hears the drums as well, so the page has to be stricter then
    static func loud() -> Bool {
        var id = AudioDeviceID(0), size = UInt32(MemoryLayout<AudioDeviceID>.size), kind = UInt32(0)
        var at = AudioObjectPropertyAddress(mSelector: kAudioHardwarePropertyDefaultOutputDevice, mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
        guard AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &at, 0, nil, &size, &id) == noErr else { return true }
        at.mSelector = kAudioDevicePropertyTransportType; size = UInt32(MemoryLayout<UInt32>.size)
        guard AudioObjectGetPropertyData(id, &at, 0, nil, &size, &kind) == noErr else { return true }
        return kind == kAudioDeviceTransportTypeBuiltIn
    }
    func captureOutput(_ o: AVCaptureOutput, didOutput b: CMSampleBuffer, from c: AVCaptureConnection) {
        guard let data = CMSampleBufferGetDataBuffer(b) else { return }
        var size = 0, raw: UnsafeMutablePointer<Int8>?
        guard CMBlockBufferGetDataPointer(data, atOffset: 0, lengthAtOffsetOut: nil, totalLengthOut: &size, dataPointerOut: &raw) == noErr, let raw, size >= 4 else { return }
        let L = raw.withMemoryRebound(to: Float.self, capacity: size / 4) { finder.feed($0, size / 4) }
        if L.isEmpty { return }
        let t = L.map { $0.map { String(format: "%.3f", $0) }.joined(separator: ",") }.joined(separator: ";")
        DispatchQueue.main.async { if self.want { self.tell("tap", t) } }
    }
}
