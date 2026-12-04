// mouse move X Y MS  -> eased move of the real pointer (global points)
// mouse click X Y    -> left click at X Y
// mouse pos          -> print pointer position
#import <Foundation/Foundation.h>
#import <ApplicationServices/ApplicationServices.h>
static CGPoint cur(void) { CGEventRef e = CGEventCreate(NULL); CGPoint p = CGEventGetLocation(e); CFRelease(e); return p; }
static void post(CGEventType t, CGPoint p) { CGEventRef e = CGEventCreateMouseEvent(NULL, t, p, kCGMouseButtonLeft); CGEventPost(kCGHIDEventTap, e); CFRelease(e); }
int main(int argc, char **argv) { @autoreleasepool {
  NSString *cmd = argc > 1 ? @(argv[1]) : @"pos";
  if ([cmd isEqual:@"pos"]) { CGPoint p = cur(); printf("%.1f %.1f\n", p.x, p.y); return 0; }
  CGPoint to = CGPointMake(atof(argv[2]), atof(argv[3]));
  if ([cmd isEqual:@"move"]) {
    double ms = argc > 4 ? atof(argv[4]) : 600; CGPoint a = cur(); int n = (int)(ms / 1000.0 * 120); if (n < 1) n = 1;
    for (int i = 1; i <= n; i++) { double t = (double)i / n; double k = t < .5 ? 4*t*t*t : 1 - pow(-2*t + 2, 3) / 2;
      post(kCGEventMouseMoved, CGPointMake(a.x + (to.x - a.x) * k, a.y + (to.y - a.y) * k)); usleep((useconds_t)(ms * 1000 / n)); }
  } else if ([cmd isEqual:@"click"]) { post(kCGEventMouseMoved, to); usleep(30000); post(kCGEventLeftMouseDown, to); usleep(70000); post(kCGEventLeftMouseUp, to); }
  else if ([cmd isEqual:@"warp"]) { CGWarpMouseCursorPosition(to); post(kCGEventMouseMoved, to); }
}}
