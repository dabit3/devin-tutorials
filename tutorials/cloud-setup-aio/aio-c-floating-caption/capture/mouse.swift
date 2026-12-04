import Foundation
import CoreGraphics
// mouse move x y ms | mouse click x y ms   (global points, eased path from current position)
let a = CommandLine.arguments
func pos() -> CGPoint { CGEvent(source: nil)!.location }
func post(_ t: CGEventType, _ p: CGPoint) { CGEvent(mouseEventSource: nil, mouseType: t, mouseCursorPosition: p, mouseButton: .left)!.post(tap: .cghidEventTap) }
let x = Double(a[2])!, y = Double(a[3])!, ms = a.count > 4 ? Double(a[4])! : 700
let s = pos(); let n = max(1, Int(ms / 1000 * 120))
for i in 1...n { let t = Double(i) / Double(n); let e = t < 0.5 ? 4*t*t*t : 1 - pow(-2*t + 2, 3) / 2
  post(.mouseMoved, CGPoint(x: s.x + (x - s.x) * e, y: s.y + (y - s.y) * e)); usleep(useconds_t(ms * 1000 / Double(n))) }
if a[1] == "click" { let p = CGPoint(x: x, y: y); usleep(120000); post(.leftMouseDown, p); usleep(70000); post(.leftMouseUp, p) }
