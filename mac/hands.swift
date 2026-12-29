// Optional: your hands in front of the camera. Each picture is read on this Mac for where the fingers are,
// then thrown away. Nothing is saved or sent. Off until you ask for it.
import AppKit
import AVFoundation
import Vision

// The small live picture in the corner, so you can see where your hands are. The line marks the part that reaches the whole window,
// and a dot follows each thumb and finger: hollow when open, filled when they are pinched.
final class Mirror: NSView {
    private let dots = CAShapeLayer(), full = CAShapeLayer(), reach = CAShapeLayer()
    init(_ session: AVCaptureSession, in host: NSView) {
        let size = NSSize(width: 208, height: 156)
        super.init(frame: NSRect(x: host.bounds.width - size.width - 32, y: 84, width: size.width, height: size.height))
        autoresizingMask = [.minXMargin, .maxYMargin]
        wantsLayer = true
        layer?.cornerRadius = 12
        layer?.masksToBounds = true
        layer?.backgroundColor = NSColor.black.cgColor
        let picture = AVCaptureVideoPreviewLayer(session: session)
        picture.frame = bounds
        picture.videoGravity = .resizeAspectFill
        if let c = picture.connection, c.isVideoMirroringSupported { c.automaticallyAdjustsVideoMirroring = false; c.isVideoMirrored = true }
        layer?.addSublayer(picture)
        reach.path = CGPath(roundedRect: bounds.insetBy(dx: size.width * 0.13, dy: size.height * 0.155), cornerWidth: 6, cornerHeight: 6, transform: nil)
        for (l, fill) in [(reach, NSColor.clear), (dots, .clear), (full, .white)] {
            l.fillColor = fill.cgColor
            l.strokeColor = NSColor.white.withAlphaComponent(l === reach ? 0.45 : 1).cgColor
            l.lineWidth = l === reach ? 1 : 2
            layer?.addSublayer(l)
        }
    }
    required init?(coder: NSCoder) { nil }
    override func hitTest(_ p: NSPoint) -> NSView? { nil }   // clicks go to the page under it
    func mark(_ hands: [[Double]]) {
        let open = CGMutablePath(), shut = CGMutablePath()
        for h in hands {
            let x = CGFloat(h[0]) * bounds.width, y = CGFloat(1 - h[1]) * bounds.height
            (h[2] < 0.32 ? shut : open).addEllipse(in: CGRect(x: x - 5, y: y - 5, width: 10, height: 10))
        }
        CATransaction.begin(); CATransaction.setDisableActions(true)
        dots.path = open; full.path = shut
        CATransaction.commit()
    }
}

final class Hands: NSObject, AVCaptureVideoDataOutputSampleBufferDelegate {
    var tell: (String, String) -> Void = { _, _ in }
    var host: () -> NSView? = { nil }
    private var mirror: Mirror?
    private let session = AVCaptureSession(), work = DispatchQueue(label: "hands", qos: .userInitiated), look = VNDetectHumanHandPoseRequest(), limbs = VNDetectHumanBodyPoseRequest()
    private var ready = false, wanted = false, last = 0.0, empty = 0, turn = 0
    private var arms: [(wrist: CGPoint, bend: CGVector)] = []   // where each elbow is, counted from its wrist

    // the wrist, then every finger from the palm out, so the page can draw the whole hand
    static let order: [VNHumanHandPoseObservation.JointName] = [.wrist, .thumbCMC, .thumbMP, .thumbIP, .thumbTip, .indexMCP, .indexPIP, .indexDIP, .indexTip,
        .middleMCP, .middlePIP, .middleDIP, .middleTip, .ringMCP, .ringPIP, .ringDIP, .ringTip, .littleMCP, .littlePIP, .littleDIP, .littleTip]

    func set(_ on: Bool) {
        wanted = on
        guard on else { mirror?.removeFromSuperview(); mirror = nil; work.async { if self.session.isRunning { self.session.stopRunning() } }; return }
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .authorized: go()
        case .notDetermined: AVCaptureDevice.requestAccess(for: .video) { ok in DispatchQueue.main.async { ok ? (self.wanted ? self.go() : ()) : self.tell("denied", "") } }
        default: tell("denied", "")
        }
    }
    private func go() {
        work.async {
            if !self.ready {
                // the Mac's own camera first: a phone or a screen camera looks from another angle
                guard let cam = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .unspecified) ?? AVCaptureDevice.default(for: .video), let input = try? AVCaptureDeviceInput(device: cam), self.session.canAddInput(input) else {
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
            DispatchQueue.main.async {
                guard self.wanted else { return self.work.async { self.session.stopRunning() } }
                self.mirror?.removeFromSuperview()
                if let h = self.host() { let m = Mirror(self.session, in: h); h.addSubview(m); self.mirror = m }
                self.tell("on", "")
            }
        }
    }
    private func elbow(_ w: VNRecognizedPoint) -> [Double] {
        let near = arms.min { hypot($0.wrist.x - w.x, $0.wrist.y - w.y) < hypot($1.wrist.x - w.x, $1.wrist.y - w.y) }
        guard let a = near, hypot(a.wrist.x - w.x, a.wrist.y - w.y) < 0.14 else { return [-9, -9] }
        return [1 - (w.x + a.bend.dx), 1 - (w.y + a.bend.dy)]
    }
    func captureOutput(_ o: AVCaptureOutput, didOutput b: CMSampleBuffer, from c: AVCaptureConnection) {
        // every picture while a hand is there, so quick moves are seen, and five a second when there is none
        let now = CACurrentMediaTime()
        guard now - last > (empty > 30 ? 0.2 : 0.03) else { return }
        last = now
        // the arm moves slower than the fingers, so it is only looked for in every third picture
        turn += 1
        let both = turn % 3 == 0 && empty == 0
        guard (try? VNImageRequestHandler(cmSampleBuffer: b, options: [:]).perform(both ? [look, limbs] : [look])) != nil else { return }
        if both {
            arms = (limbs.results ?? []).flatMap { p in
                [(VNHumanBodyPoseObservation.JointName.leftWrist, VNHumanBodyPoseObservation.JointName.leftElbow), (.rightWrist, .rightElbow)].compactMap { w, e in
                    guard let a = try? p.recognizedPoint(w), let c = try? p.recognizedPoint(e), a.confidence > 0.25, c.confidence > 0.25 else { return nil }
                    return (a.location, CGVector(dx: c.x - a.x, dy: c.y - a.y))
                }
            }
        }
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
                         + Hands.order.flatMap { n -> [Double] in p[n].map { $0.confidence > 0.2 ? [1 - $0.x, 1 - $0.y] : [-1, -1] } ?? [-1, -1] }
                         + elbow(w) + [h.chirality == .left ? -1 : h.chirality == .right ? 1 : 0])
        }
        if found.isEmpty { empty += 1; if empty > 3, empty % 10 != 0 { return } } else { empty = 0 }
        let seen = found
        let text = "[" + found.map { "[" + $0.map { String(format: "%.4f", $0) }.joined(separator: ",") + "]" }.joined(separator: ",") + "]"
        DispatchQueue.main.async { if self.wanted { self.mirror?.mark(seen); self.tell("at", text) } }
    }
}
