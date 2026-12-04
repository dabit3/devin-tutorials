// gen.swift <outdir> "caption 1" ... [--check "item 1" ...] — renders the caption-band layers as PNGs
import Foundation
import CoreGraphics
import CoreText
import ImageIO
import UniformTypeIdentifiers

let W = 3840, H = 2160
let FX = 280, FY = 60, FW = 3280, FH = 1845, R: CGFloat = 36
let bandMid: CGFloat = 2012, progY: CGFloat = 2098
let out = CommandLine.arguments[1]
let args = Array(CommandLine.arguments.dropFirst(2))
let split = args.firstIndex(of: "--check") ?? args.count
let captions = Array(args[..<split])
let checks = split < args.count ? Array(args[(split + 1)...]) : []
let rgb = CGColorSpace(name: CGColorSpace.sRGB)!

func ctx(_ w: Int, _ h: Int) -> CGContext {
  let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: rgb,
                    bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  c.translateBy(x: 0, y: CGFloat(h)); c.scaleBy(x: 1, y: -1)  // top-left origin
  return c
}
func save(_ c: CGContext, _ name: String) {
  let url = URL(fileURLWithPath: out).appendingPathComponent(name) as CFURL
  let d = CGImageDestinationCreateWithURL(url, UTType.png.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(d, c.makeImage()!, nil); CGImageDestinationFinalize(d)
}
func col(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat, _ a: CGFloat = 1) -> CGColor { CGColor(colorSpace: rgb, components: [r, g, b, a])! }
let frame = CGRect(x: FX, y: FY, width: FW, height: FH)
func rr(_ r: CGRect, _ rad: CGFloat) -> CGPath { CGPath(roundedRect: r, cornerWidth: rad, cornerHeight: rad, transform: nil) }

// Canvas + soft shadow under the footage
do {
  let c = ctx(W, H)
  c.setFillColor(col(0.039, 0.039, 0.047)); c.fill(CGRect(x: 0, y: 0, width: W, height: H))
  c.saveGState()
  c.setShadow(offset: CGSize(width: 0, height: -24), blur: 90, color: col(0, 0, 0, 0.75))
  c.addPath(rr(frame, R)); c.setFillColor(col(0.06, 0.06, 0.07)); c.fillPath()
  c.restoreGState()
  save(c, "bg.png")
}
// Rounded mask for the footage (white = visible)
do {
  let c = ctx(FW, FH)
  c.setFillColor(col(0, 0, 0)); c.fill(CGRect(x: 0, y: 0, width: FW, height: FH))
  c.addPath(rr(CGRect(x: 0, y: 0, width: FW, height: FH), R)); c.setFillColor(col(1, 1, 1)); c.fillPath()
  save(c, "mask.png")
}
// 2px hairline border on top of the footage edge
do {
  let c = ctx(W, H)
  c.addPath(rr(frame.insetBy(dx: -1, dy: -1), R + 1)); c.setStrokeColor(col(1, 1, 1, 0.12)); c.setLineWidth(2); c.strokePath()
  save(c, "border.png")
}
// One caption line per beat, centred in the band (rendered on a 3840x220 strip)
let font = CTFontCreateWithName("SFProDisplay-Medium" as CFString, 66, nil)
for (i, s) in captions.enumerated() {
  let c = ctx(W, 220)
  let attr = NSAttributedString(string: s, attributes: [
    NSAttributedString.Key(kCTFontAttributeName as String): font,
    NSAttributedString.Key(kCTForegroundColorAttributeName as String): col(0.95, 0.95, 0.96),
    NSAttributedString.Key(kCTKernAttributeName as String): 0.4])
  let line = CTLineCreateWithAttributedString(attr)
  let wdt = CTLineGetTypographicBounds(line, nil, nil, nil)
  c.saveGState(); c.translateBy(x: 0, y: 220); c.scaleBy(x: 1, y: -1)  // CoreText wants bottom-left
  c.textPosition = CGPoint(x: (CGFloat(W) - CGFloat(wdt)) / 2, y: 110 - 24)
  CTLineDraw(line, c); c.restoreGState()
  save(c, String(format: "cap%02d.png", i))
}
// Checklist row: chk_off.png has every item dimmed, chk_onK.png lights item K alone (stacked over chk_off)
let chkFont = CTFontCreateWithName("SFProDisplay-Medium" as CFString, 60, nil)
func label(_ s: String, _ a: CGFloat) -> CTLine {
  CTLineCreateWithAttributedString(NSAttributedString(string: s, attributes: [
    NSAttributedString.Key(kCTFontAttributeName as String): chkFont,
    NSAttributedString.Key(kCTForegroundColorAttributeName as String): col(0.95, 0.95, 0.96, a),
    NSAttributedString.Key(kCTKernAttributeName as String): 0.4]))
}
let dot: CGFloat = 52, dotGap: CGFloat = 22, itemGap: CGFloat = 96
let widths = checks.map { CGFloat(CTLineGetTypographicBounds(label($0, 1), nil, nil, nil)) }
let rowW = widths.reduce(0) { $0 + dot + dotGap + $1 } + itemGap * CGFloat(max(0, checks.count - 1))
func drawChecks(_ lit: Int?, _ name: String) {
  let c = ctx(W, 220)
  var x = (CGFloat(W) - rowW) / 2
  let mint = col(0.30, 0.86, 0.56)
  for (j, s) in checks.enumerated() {
    let box = CGRect(x: x, y: 110 - dot / 2, width: dot, height: dot)
    if lit == nil {
      c.addEllipse(in: box.insetBy(dx: 1.5, dy: 1.5)); c.setStrokeColor(col(1, 1, 1, 0.22)); c.setLineWidth(3); c.strokePath()
    } else if lit == j {
      c.saveGState(); c.setShadow(offset: .zero, blur: 34, color: col(0.30, 0.86, 0.56, 0.85))
      c.addEllipse(in: box); c.setFillColor(mint); c.fillPath(); c.restoreGState()
      c.move(to: CGPoint(x: box.minX + dot * 0.28, y: box.midY + dot * 0.02))
      c.addLine(to: CGPoint(x: box.minX + dot * 0.44, y: box.midY + dot * 0.17))
      c.addLine(to: CGPoint(x: box.minX + dot * 0.73, y: box.midY - dot * 0.16))
      c.setStrokeColor(col(0.04, 0.09, 0.06)); c.setLineWidth(6); c.setLineCap(.round); c.setLineJoin(.round); c.strokePath()
    }
    if lit == nil || lit == j {
      c.saveGState(); c.translateBy(x: 0, y: 220); c.scaleBy(x: 1, y: -1)
      c.textPosition = CGPoint(x: x + dot + dotGap, y: 110 - 22)
      CTLineDraw(label(s, lit == nil ? 0.30 : 1), c); c.restoreGState()
    }
    x += dot + dotGap + widths[j] + itemGap
  }
  save(c, name)
}
if !checks.isEmpty {
  drawChecks(nil, "chk_off.png")
  for k in checks.indices { drawChecks(k, "chk_on\(k + 1).png") }
}
// Progress pills: 3 beats (Desktop, Cloud, test), one highlighted
for k in 0..<3 {
  let c = ctx(W, 40)
  let pw: CGFloat = 64, ph: CGFloat = 6, gap: CGFloat = 16
  let x0 = (CGFloat(W) - (3 * pw + 2 * gap)) / 2
  for j in 0..<3 {
    c.addPath(rr(CGRect(x: x0 + CGFloat(j) * (pw + gap), y: 17, width: pw, height: ph), 3))
    c.setFillColor(col(1, 1, 1, j == k ? 0.78 : 0.16)); c.fillPath()
  }
  save(c, "prog\(k).png")
}
print("ok \(captions.count) captions; band mid \(bandMid), progress \(progY)")
