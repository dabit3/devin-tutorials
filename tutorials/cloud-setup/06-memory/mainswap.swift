// Make the physical display main so macOS banners land there, off the 4K capture display.
import CoreGraphics
var ids = [CGDirectDisplayID](repeating: 0, count: 8); var n: UInt32 = 0
CGGetActiveDisplayList(8, &ids, &n)
let all = Array(ids[0..<Int(n)])
let virt = all.first { CGDisplayPixelsWide($0) == 1920 && CGDisplayPixelsHigh($0) == 1080 }!
let phys = all.first { $0 != virt }!
var cfg: CGDisplayConfigRef?
CGBeginDisplayConfiguration(&cfg)
CGConfigureDisplayOrigin(cfg, phys, 0, 0)
CGConfigureDisplayOrigin(cfg, virt, Int32(CGDisplayPixelsWide(phys)), 0)
print(CGCompleteDisplayConfiguration(cfg, .forSession).rawValue, phys, virt, CGDisplayPixelsWide(phys))
