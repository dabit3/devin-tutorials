// gen.swift <outdir> "caption 1" ... [--check "item 1" ...] [--logo logo.png] — renders the caption-band layers as PNGs
import Foundation
import CoreGraphics
import CoreText
import ImageIO
import UniformTypeIdentifiers

let W = 3840, H = 2160
let FX = 280, FY = 60, FW = 3280, FH = 1845, R: CGFloat = 36
let bandMid: CGFloat = 2012, progY: CGFloat = 2098
let endSeconds = 3.4
let out = CommandLine.arguments[1]
var args = Array(CommandLine.arguments.dropFirst(2))
var logoPath: String? = nil
if let li = args.firstIndex(of: "--logo") { logoPath = args[li + 1]; args.removeSubrange(li...(li + 1)) }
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
let font = CTFontCreateWithName("SFProDisplay-Medium" as CFString, 80, nil)
for (i, s) in captions.enumerated() {
  let c = ctx(W, 220)
  let attr = NSAttributedString(string: s, attributes: [
    NSAttributedString.Key(kCTFontAttributeName as String): font,
    NSAttributedString.Key(kCTForegroundColorAttributeName as String): col(0.95, 0.95, 0.96),
    NSAttributedString.Key(kCTKernAttributeName as String): 0.4])
  let line = CTLineCreateWithAttributedString(attr)
  let wdt = CTLineGetTypographicBounds(line, nil, nil, nil)
  c.saveGState(); c.translateBy(x: 0, y: 220); c.scaleBy(x: 1, y: -1)  // CoreText wants bottom-left
  c.textPosition = CGPoint(x: (CGFloat(W) - CGFloat(wdt)) / 2, y: 110 - 29)
  CTLineDraw(line, c); c.restoreGState()
  save(c, String(format: "cap%02d.png", i))
}
// Checklist row: chk_off.png has every item dimmed, chk_onK.png lights item K alone (stacked over chk_off)
let chkFont = CTFontCreateWithName("SFProDisplay-Medium" as CFString, 72, nil)
func label(_ s: String, _ a: CGFloat) -> CTLine {
  CTLineCreateWithAttributedString(NSAttributedString(string: s, attributes: [
    NSAttributedString.Key(kCTFontAttributeName as String): chkFont,
    NSAttributedString.Key(kCTForegroundColorAttributeName as String): col(0.95, 0.95, 0.96, a),
    NSAttributedString.Key(kCTKernAttributeName as String): 0.4]))
}
let dot: CGFloat = 62, dotGap: CGFloat = 24, itemGap: CGFloat = 110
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
      c.setStrokeColor(col(0.04, 0.09, 0.06)); c.setLineWidth(7); c.setLineCap(.round); c.setLineJoin(.round); c.strokePath()
    }
    if lit == nil || lit == j {
      c.saveGState(); c.translateBy(x: 0, y: 220); c.scaleBy(x: 1, y: -1)
      c.textPosition = CGPoint(x: x + dot + dotGap, y: 110 - 26)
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
// End card: the Devin mark scales in at the centre, then slides left as the wordmark wipes in beside it.
if let lp = logoPath {
  let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: lp) as CFURL, nil)!
  let logo = CGImageSourceCreateImageAtIndex(src, 0, nil)!
  let lw = logo.width, lh = logo.height
  // Find the transparent gap between the mark and the wordmark from the alpha channel.
  let ac = CGContext(data: nil, width: lw, height: lh, bitsPerComponent: 8, bytesPerRow: lw * 4, space: rgb,
                     bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  ac.draw(logo, in: CGRect(x: 0, y: 0, width: lw, height: lh))
  let px = ac.data!.bindMemory(to: UInt8.self, capacity: lw * lh * 4)
  let colHas = (0..<lw).map { x in (0..<lh).contains { px[($0 * lw + x) * 4 + 3] > 8 } }
  let markEnd = colHas.firstIndex(of: false)!
  let wordStart = colHas[markEnd...].firstIndex(of: true)!
  let mark = logo.cropping(to: CGRect(x: 0, y: 0, width: markEnd, height: lh))!
  let word = logo.cropping(to: CGRect(x: wordStart, y: 0, width: lw - wordStart, height: lh))!
  let scale: CGFloat = 1.3
  let mw = CGFloat(markEnd) * scale, gw = CGFloat(wordStart) * scale, ww = CGFloat(lw - wordStart) * scale, hh = CGFloat(lh) * scale
  let finalX = (CGFloat(W) - CGFloat(lw) * scale) / 2, y0 = (CGFloat(H) - hh) / 2
  func clamp(_ v: CGFloat) -> CGFloat { min(1, max(0, v)) }
  func outCubic(_ v: CGFloat) -> CGFloat { 1 - pow(1 - clamp(v), 3) }
  func inOut(_ v: CGFloat) -> CGFloat { let p = clamp(v); return p < 0.5 ? 4 * p * p * p : 1 - pow(-2 * p + 2, 3) / 2 }
  let dir = URL(fileURLWithPath: out).appendingPathComponent("end").path
  try? FileManager.default.createDirectory(atPath: dir, withIntermediateDirectories: true)
  let fps = 60, frames = Int(endSeconds * Double(fps))
  for f in 0..<frames {
    let t = CGFloat(f) / CGFloat(fps)
    let c = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: 0, space: rgb,
                      bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!  // CG native bottom-left origin
    c.setFillColor(col(0.039, 0.039, 0.047)); c.fill(CGRect(x: 0, y: 0, width: W, height: H))
    let glow = outCubic((t - 0.3) / 1.2) * 0.05
    let grad = CGGradient(colorsSpace: rgb, colors: [col(1, 1, 1, glow), col(1, 1, 1, 0)] as CFArray, locations: [0, 1])!
    c.drawRadialGradient(grad, startCenter: CGPoint(x: W / 2, y: H / 2), startRadius: 0,
                         endCenter: CGPoint(x: W / 2, y: H / 2), endRadius: 1300, options: [])
    let a = outCubic((t - 0.35) / 0.7), s = 0.82 + 0.18 * outCubic((t - 0.35) / 0.8)
    let slide = inOut((t - 1.0) / 0.85)
    let mx = (CGFloat(W) - mw) / 2 + (finalX - (CGFloat(W) - mw) / 2) * slide
    c.saveGState(); c.setAlpha(a)
    c.translateBy(x: mx + mw / 2, y: y0 + hh / 2); c.scaleBy(x: s, y: s)
    c.draw(mark, in: CGRect(x: -mw / 2, y: -hh / 2, width: mw, height: hh)); c.restoreGState()
    let wp = inOut((t - 1.15) / 0.85)
    if wp > 0 {
      let wx = finalX + gw + 36 * (1 - wp)
      c.saveGState(); c.setAlpha(wp)
      c.clip(to: CGRect(x: finalX + gw - 4, y: y0 - 10, width: (ww + 48) * wp, height: hh + 20))
      c.draw(word, in: CGRect(x: wx, y: y0, width: ww, height: hh)); c.restoreGState()
    }
    let url = URL(fileURLWithPath: dir).appendingPathComponent(String(format: "%04d.png", f)) as CFURL
    let d = CGImageDestinationCreateWithURL(url, UTType.png.identifier as CFString, 1, nil)!
    CGImageDestinationAddImage(d, c.makeImage()!, nil); CGImageDestinationFinalize(d)
  }
}
print("ok \(captions.count) captions; band mid \(bandMid), progress \(progY)")
