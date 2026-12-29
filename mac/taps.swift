// Desk drums: the Mac's own microphone feels you tap the desk. A tap is a sudden jump in loudness.
// Only a few numbers about each tap reach the page. No sound is kept or sent anywhere.
import AVFoundation
import CoreAudio

// Finds taps in sound at 16,000 samples a second. Kept apart from the microphone so it can be tested without one.
struct TapFinder {
    static let look = 320, bands = 6   // 20 thousandths of a second, in six steps from a thud to a click
    private var hold = [Float](repeating: 0, count: TapFinder.look), have = 0, on = false
    private var low: Float = 0, slow: Float = 1e-6, before: Float = 1e-6, block: Float = 0, count = 0, wait = 1600
    private var last = [Float](repeating: 0, count: 64), at = 0
    // four notes in each band, and a window that fades the end of the tap out
    private static let waves: [[(Float, Float)]] = {
        let edge: [Double] = [55, 140, 330, 780, 1750, 3700, 7400]
        var all: [[(Float, Float)]] = []
        for b in 0..<bands { for q in 0..<4 {
            let f: Double = edge[b] * pow(edge[b + 1] / edge[b], (Double(q) + 0.5) / 4)
            all.append((0..<look).map { (i: Int) -> (Float, Float) in
                let x = Double(i), w: Double = 0.5 + 0.5 * cos(Double.pi * x / Double(look)), a: Double = 2 * Double.pi * f * x / 16000
                return (Float(w * cos(a)), Float(w * sin(a)))
            })
        } }
        return all
    }()

    // strength from 0 to 1, how strong each band is next to the strongest, and how long the tap rings
    private func read() -> [Float] {
        var e = [Float](repeating: 0, count: TapFinder.bands)
        for (k, w) in TapFinder.waves.enumerated() { var c: Float = 0, s: Float = 0; for i in 0..<TapFinder.look { c += hold[i] * w[i].0; s += hold[i] * w[i].1 }; e[k / 4] += c * c + s * s }
        let top = (e.max() ?? 0) + 1e-9, half = TapFinder.look / 2
        let first = hold[..<half].reduce(1e-9) { $0 + $1 * $1 }, rest = hold[half...].reduce(1e-9) { $0 + $1 * $1 }
        let loud = 10 * log10((first + rest) / Float(TapFinder.look))
        return [min(1, max(0, (loud + 62) / 44))] + e.map { max(0, 1 + 10 * log10($0 / top + 1e-6) / 36) } + [min(1, max(0, 1 + 10 * log10(rest / first) / 24))]
    }
    mutating func feed(_ d: UnsafePointer<Float>, _ n: Int) -> [[Float]] {
        var out: [[Float]] = []
        for i in 0..<n {
            let v = d[i]
            if on { hold[have] = v; have += 1; if have == TapFinder.look { on = false; have = 0; out.append(read()); wait = 720; block = 0; count = 0 }; continue }
            last[at] = v; at = (at + 1) & 63
            low += 0.035 * (v - low); let h = v - low; block += h * h + low * low * 0.35; count += 1
            if count < 32 { continue }
            let e = block / 32; block = 0; count = 0
            if wait > 0 { wait -= 32; before = max(e, before * 0.75); continue }
            // much louder than the room, and much louder than a moment ago. speech rises too slowly for that
            if e > 6e-7, e > slow * 9, e > before * 3.2 { on = true; have = 0; for k in 0..<64 { hold[k] = last[(at + k) & 63] }; have = 64; before = e; continue }
            before = max(e, before * 0.75); slow += (e > slow ? 0.004 : 0.03) * (e - slow); slow = max(slow, 2e-8)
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
            DispatchQueue.main.async { if self.session === s { self.tell(s.isRunning ? "on" : "broken", Taps.out()) } }
        }
    }
    // through the Mac's speakers the microphone hears the drums as well, so the page has to be stricter then
    static func out() -> String {
        var id = AudioDeviceID(0), size = UInt32(MemoryLayout<AudioDeviceID>.size), kind = UInt32(0)
        var at = AudioObjectPropertyAddress(mSelector: kAudioHardwarePropertyDefaultOutputDevice, mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
        guard AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &at, 0, nil, &size, &id) == noErr else { return "speakers" }
        at.mSelector = kAudioDevicePropertyTransportType; size = UInt32(MemoryLayout<UInt32>.size)
        guard AudioObjectGetPropertyData(id, &at, 0, nil, &size, &kind) == noErr else { return "speakers" }
        return kind == kAudioDeviceTransportTypeBuiltIn ? "speakers" : kind == kAudioDeviceTransportTypeBluetooth || kind == kAudioDeviceTransportTypeBluetoothLE ? "air" : "ears"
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
