// Move the first window of a pid onto the capture display (the 1920x1080-point one) through Accessibility,
// or to x,y (global points) if given. clang -fobjc-arc -framework ApplicationServices -framework AppKit
// move-window.m -o move-window && ./move-window <pid> [x y]
#import <ApplicationServices/ApplicationServices.h>
#import <AppKit/AppKit.h>
int main(int argc, char **argv) {
  if (argc < 2) { fprintf(stderr, "usage: move-window <pid> [x y]\n"); return 2; }
  pid_t pid = atoi(argv[1]); CGPoint p = {0, 0};
  if (argc > 3) { p.x = atof(argv[2]); p.y = atof(argv[3]); }
  else {
    CGDirectDisplayID ids[8]; uint32_t n = 0; CGGetActiveDisplayList(8, ids, &n); BOOL found = NO;
    for (uint32_t i = 0; i < n; i++) {
      CGRect b = CGDisplayBounds(ids[i]);
      if (b.size.width == 1920 && b.size.height == 1080) { p = CGPointMake(b.origin.x + 100, b.origin.y + 80); found = YES; }
    }
    if (!found) { fprintf(stderr, "capture display not found\n"); return 1; }
  }
  AXUIElementRef app = AXUIElementCreateApplication(pid); CFArrayRef wins = NULL;
  AXUIElementCopyAttributeValue(app, kAXWindowsAttribute, (CFTypeRef *)&wins);
  if (!wins || !CFArrayGetCount(wins)) { fprintf(stderr, "no windows\n"); return 1; }
  AXUIElementRef w = (AXUIElementRef)CFArrayGetValueAtIndex(wins, 0);
  AXValueRef v = AXValueCreate(kAXValueCGPointType, &p);
  AXError e = AXUIElementSetAttributeValue(w, kAXPositionAttribute, v);
  printf("moved to %.0f,%.0f err=%d\n", p.x, p.y, e); return e;
}
