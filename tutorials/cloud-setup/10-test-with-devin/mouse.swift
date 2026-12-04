import CoreGraphics
import Foundation
// usage: cs10-mouse move X Y MS | click X Y MS | warp X Y
let a = CommandLine.arguments
let x = Double(a[2])!, y = Double(a[3])!
let ms = a.count > 4 ? Double(a[4])! : 0
func cur() -> CGPoint { CGEvent(source: nil)!.location }
func post(_ t: CGEventType, _ p: CGPoint) { CGEvent(mouseEventSource: nil, mouseType: t, mouseCursorPosition: p, mouseButton: .left)!.post(tap: .cghidEventTap) }
let dst = CGPoint(x: x, y: y)
if a[1] == "warp" { CGWarpMouseCursorPosition(dst); exit(0) }
let src = cur(); let steps = max(1, Int(ms / 1000 * 120))
for i in 1...steps {
  let t = Double(i) / Double(steps); let e = t < 0.5 ? 4*t*t*t : 1 - pow(-2*t+2, 3)/2
  post(.mouseMoved, CGPoint(x: src.x + (dst.x-src.x)*e, y: src.y + (dst.y-src.y)*e)); usleep(8333)
}
if a[1] == "click" { usleep(120000); post(.leftMouseDown, dst); usleep(90000); post(.leftMouseUp, dst) }
