// Renders the two added graphics for the floating-caption edit, at 4K pixel size.
//   cards caption "<text>" out.png   -> a floating caption pill (dark #0B0D10 at 90%), sized to its text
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
