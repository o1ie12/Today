// Optional: your hands in front of the camera. Each picture is read on this Mac for where the fingers are,
// then thrown away. Nothing is saved or sent. Off until you ask for it.
import AVFoundation
import Vision

final class Hands: NSObject, AVCaptureVideoDataOutputSampleBufferDelegate {
    var tell: (String, String) -> Void = { _, _ in }
    private let session = AVCaptureSession(), work = DispatchQueue(label: "hands", qos: .userInitiated), look = VNDetectHumanHandPoseRequest()
    private var ready = false, wanted = false, last = 0.0, empty = 0

    // the wrist, then every finger from the palm out, so the page can draw the whole hand
    static let order: [VNHumanHandPoseObservation.JointName] = [.wrist, .thumbCMC, .thumbMP, .thumbIP, .thumbTip, .indexMCP, .indexPIP, .indexDIP, .indexTip,
        .middleMCP, .middlePIP, .middleDIP, .middleTip, .ringMCP, .ringPIP, .ringDIP, .ringTip, .littleMCP, .littlePIP, .littleDIP, .littleTip]

    func set(_ on: Bool) {
        wanted = on
        guard on else { work.async { if self.session.isRunning { self.session.stopRunning() } }; return }
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .authorized: go()
        case .notDetermined: AVCaptureDevice.requestAccess(for: .video) { ok in DispatchQueue.main.async { ok ? (self.wanted ? self.go() : ()) : self.tell("denied", "") } }
        default: tell("denied", "")
        }
    }
    private func go() {
        work.async {
            if !self.ready {
                guard let cam = AVCaptureDevice.default(for: .video), let input = try? AVCaptureDeviceInput(device: cam), self.session.canAddInput(input) else {
                    return DispatchQueue.main.async { self.tell("broken", "") }
                }
                let out = AVCaptureVideoDataOutput()
                out.alwaysDiscardsLateVideoFrames = true
                out.setSampleBufferDelegate(self, queue: self.work)
                self.session.beginConfiguration()
                self.session.sessionPreset = .vga640x480
                self.session.addInput(input)
                if self.session.canAddOutput(out) { self.session.addOutput(out) }
                self.session.commitConfiguration()
                self.look.maximumHandCount = 2
                self.ready = true
            }
            self.empty = 0
            self.session.startRunning()
            DispatchQueue.main.async { self.tell("on", "") }
        }
    }
    func captureOutput(_ o: AVCaptureOutput, didOutput b: CMSampleBuffer, from c: AVCaptureConnection) {
        // 20 looks a second is enough to follow a hand, and a quarter of that when there is none
        let now = CACurrentMediaTime()
        guard now - last > (empty > 30 ? 0.2 : 0.048) else { return }
        last = now
        guard (try? VNImageRequestHandler(cmSampleBuffer: b, options: [:]).perform([look])) != nil else { return }
        var found: [[Double]] = []
        for h in look.results ?? [] {
            guard let p = try? h.recognizedPoints(.all), let a = p[.thumbTip], let i = p[.indexTip], let w = p[.wrist], let m = p[.middleMCP],
                  min(a.confidence, i.confidence, w.confidence, m.confidence) > 0.3 else { continue }
            let far = { (p: VNRecognizedPoint, q: VNRecognizedPoint) in hypot((p.x - q.x) * 4 / 3, p.y - q.y) }
            // the picture is mirrored, so your right hand is on the right
            // and how many fingers are stretched out, which tells an open palm from a pinch or a fist
            let up = [(VNHumanHandPoseObservation.JointName.indexTip, VNHumanHandPoseObservation.JointName.indexPIP), (.middleTip, .middlePIP), (.ringTip, .ringPIP), (.littleTip, .littlePIP)]
                .filter { t, j in p[t].map { t in p[j].map { t.confidence > 0.3 && far(t, w) > far($0, w) * 1.2 } ?? false } ?? false }.count
            found.append([1 - (a.x + i.x) / 2, 1 - (a.y + i.y) / 2, far(a, i) / max(0.01, far(w, m)), Double(up)]
                         + Hands.order.flatMap { n -> [Double] in p[n].map { $0.confidence > 0.2 ? [1 - $0.x, 1 - $0.y] : [-1, -1] } ?? [-1, -1] })
        }
        if found.isEmpty { empty += 1; if empty > 3, empty % 10 != 0 { return } } else { empty = 0 }
        let text = "[" + found.map { "[" + $0.map { String(format: "%.4f", $0) }.joined(separator: ",") + "]" }.joined(separator: ",") + "]"
        DispatchQueue.main.async { if self.wanted { self.tell("at", text) } }
    }
}
