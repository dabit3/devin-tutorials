import Foundation
import CoreGraphics
// drag x1 y1 x2 y2 (global points)
let a = CommandLine.arguments.dropFirst().map { Double($0)! }
func post(_ t: CGEventType, _ p: CGPoint) { CGEvent(mouseEventSource: nil, mouseType: t, mouseCursorPosition: p, mouseButton: .left)!.post(tap: .cghidEventTap) }
let s = CGPoint(x: a[0], y: a[1])
post(.mouseMoved, s); usleep(200000); post(.leftMouseDown, s); usleep(300000)
for i in 1...60 { let t = Double(i)/60; post(.leftMouseDragged, CGPoint(x: a[0] + (a[2]-a[0])*t, y: a[1] + (a[3]-a[1])*t)); usleep(16000) }
usleep(300000); post(.leftMouseUp, CGPoint(x: a[2], y: a[3]))
