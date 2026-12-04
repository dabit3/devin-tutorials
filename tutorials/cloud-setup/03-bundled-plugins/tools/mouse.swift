// mouse move X Y SECONDS | mouse click X Y | mouse pos   (global points, eased move at 120 Hz)
import Foundation; import CoreGraphics
let a = CommandLine.arguments
func cur() -> CGPoint { CGEvent(source: nil)!.location }
func post(_ t: CGEventType, _ p: CGPoint) { CGEvent(mouseEventSource: nil, mouseType: t, mouseCursorPosition: p, mouseButton: .left)!.post(tap: .cghidEventTap) }
func ease(_ t: Double) -> Double { t < 0.5 ? 4*t*t*t : 1 - pow(-2*t + 2, 3) / 2 }
switch a[1] {
case "move":
  let to = CGPoint(x: Double(a[2])!, y: Double(a[3])!), dur = Double(a[4]) ?? 0.6, from = cur()
  let n = max(1, Int(dur * 120))
  for i in 1...n { let k = ease(Double(i)/Double(n)); post(.mouseMoved, CGPoint(x: from.x + (to.x-from.x)*k, y: from.y + (to.y-from.y)*k)); usleep(UInt32(1_000_000/120)) }
case "click":
  let p = CGPoint(x: Double(a[2])!, y: Double(a[3])!); post(.leftMouseDown, p); usleep(70000); post(.leftMouseUp, p)
case "warp":
  CGWarpMouseCursorPosition(CGPoint(x: Double(a[2])!, y: Double(a[3])!))
default: let p = cur(); print(p.x, p.y)
}
