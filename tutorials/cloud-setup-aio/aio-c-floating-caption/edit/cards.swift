// Renders the two added graphics for the floating-caption edit, at 4K pixel size.
//   cards caption "<text>" out.png   -> a floating caption pill (dark #0B0D10 at 90%), sized to its text
//   cards lift A.png B.png dir n     -> the lift-and-shift handoff from Desktop to Cloud, as n frames
//   cards frame out.png              -> full 3840x2160 surround: dark margin with a rounded transparent window
import AppKit
import CoreText

let W = 3840, H = 2160
let args = CommandLine.arguments
func save(_ ctx: CGContext, _ path: String) {
  let img = ctx.makeImage()!
  let dst = CGImageDestinationCreateWithURL(URL(fileURLWithPath: path) as CFURL, "public.png" as CFString, 1, nil)!
  CGImageDestinationAddImage(dst, img, nil); CGImageDestinationFinalize(dst)
}
func context(_ w: Int, _ h: Int) -> CGContext {
  CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0,
            space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
}
let rgb = { (r: CGFloat, g: CGFloat, b: CGFloat, a: CGFloat) in CGColor(srgbRed: r / 255, green: g / 255, blue: b / 255, alpha: a) }

if args[1] == "frame" {
  // Footage sits at (64,36) 3712x2088 (uniform 96.7% scale); corner radius 40.
  let ctx = context(W, H)
  ctx.setFillColor(rgb(5, 6, 8, 1)); ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
  ctx.setBlendMode(.clear)
  ctx.addPath(CGPath(roundedRect: CGRect(x: 64, y: 36, width: 3712, height: 2088), cornerWidth: 40, cornerHeight: 40, transform: nil))
  ctx.fillPath()
  ctx.setBlendMode(.normal)
  ctx.setStrokeColor(rgb(255, 255, 255, 0.07)); ctx.setLineWidth(3)
  ctx.addPath(CGPath(roundedRect: CGRect(x: 62.5, y: 34.5, width: 3715, height: 2091), cornerWidth: 41.5, cornerHeight: 41.5, transform: nil))
  ctx.strokePath()
  save(ctx, args[2]); exit(0)
}


if args[1] == "lift" {
  // cards lift A.png B.png outdir frames: the local window lifts, both windows shift up (local out the top,
  // cloud in from below), then the cloud window settles into the footage frame. Writes outdir/f0001.png...
  func load(_ p: String) -> CGImage {
    CGImageSourceCreateImageAtIndex(CGImageSourceCreateWithURL(URL(fileURLWithPath: p) as CFURL, nil)!, 0, nil)!
  }
  let a = load(args[2]), b = load(args[3]), dir = args[4], n = Int(args[5])!
  let fw: CGFloat = 3712, fh: CGFloat = 2088, cx: CGFloat = 1920, cy: CGFloat = 1080, lifted: CGFloat = 0.84, d: CGFloat = 2010
  func ease(_ t: CGFloat) -> CGFloat { let x = min(1, max(0, t)); return x < 0.5 ? 4 * x * x * x : 1 - pow(-2 * x + 2, 3) / 2 }
  func card(_ ctx: CGContext, _ img: CGImage, _ y: CGFloat, _ sc: CGFloat, _ lift: CGFloat) {
    let w = fw * sc, h = fh * sc
    let r = CGRect(x: cx - w / 2, y: CGFloat(H) - (y + h / 2), width: w, height: h)   // y = centre, top-left coords
    let path = CGPath(roundedRect: r, cornerWidth: 40, cornerHeight: 40, transform: nil)
    ctx.saveGState()
    ctx.setShadow(offset: CGSize(width: 0, height: -36 * lift), blur: 140 * lift, color: rgb(0, 0, 0, 0.75 * lift))
    ctx.setFillColor(rgb(11, 13, 16, 1)); ctx.addPath(path); ctx.fillPath()
    ctx.restoreGState()
    ctx.saveGState(); ctx.addPath(path); ctx.clip(); ctx.interpolationQuality = .high; ctx.draw(img, in: r); ctx.restoreGState()
    ctx.setStrokeColor(rgb(255, 255, 255, 0.07 + 0.08 * lift)); ctx.setLineWidth(3); ctx.addPath(path); ctx.strokePath()
  }
  for i in 0..<n {
    let t = CGFloat(i) / CGFloat(n - 1)
    let up = ease(t / 0.28), move = ease((t - 0.22) / 0.56), down = ease((t - 0.76) / 0.24)
    let ctx = context(W, H)
    ctx.setFillColor(rgb(5, 6, 8, 1)); ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
    if move < 1 { card(ctx, a, cy - d * move, 1 - (1 - lifted) * up, up) }
    if move > 0 { card(ctx, b, cy + d * (1 - move), lifted + (1 - lifted) * down, 1 - down) }
    save(ctx, String(format: "%@/f%04d.png", dir, i + 1))
  }
  exit(0)
}

let text = args[2], out = args[3]
let font = NSFont.systemFont(ofSize: 66, weight: .medium)
let attr = NSAttributedString(string: text, attributes: [
  .font: font, .foregroundColor: NSColor(srgbRed: 0.95, green: 0.96, blue: 0.97, alpha: 1), .kern: 0.2])
let line = CTLineCreateWithAttributedString(attr)
var asc: CGFloat = 0, desc: CGFloat = 0, lead: CGFloat = 0
let tw = CGFloat(CTLineGetTypographicBounds(line, &asc, &desc, &lead))
let padX: CGFloat = 84, h: CGFloat = 156
let w = Int(ceil(tw + padX * 2)), ih = Int(h)
let ctx = context(w, ih)
let pill = CGPath(roundedRect: CGRect(x: 1.5, y: 1.5, width: CGFloat(w) - 3, height: h - 3), cornerWidth: 76.5, cornerHeight: 76.5, transform: nil)
ctx.addPath(pill); ctx.setFillColor(rgb(11, 13, 16, 0.9)); ctx.fillPath()
ctx.addPath(pill); ctx.setStrokeColor(rgb(255, 255, 255, 0.10)); ctx.setLineWidth(3); ctx.strokePath()
ctx.textPosition = CGPoint(x: padX, y: (h - (asc + desc)) / 2 + desc)
CTLineDraw(line, ctx)
save(ctx, out)
