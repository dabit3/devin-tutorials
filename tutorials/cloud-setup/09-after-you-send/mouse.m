// mouse move X Y SECONDS | mouse click X Y | mouse scroll DY SECONDS | mouse pos   (global points, eased real-pointer motion)
#import <Foundation/Foundation.h>
#import <ApplicationServices/ApplicationServices.h>
static void post(CGEventType t, CGPoint p) { CGEventRef e = CGEventCreateMouseEvent(NULL, t, p, kCGMouseButtonLeft); CGEventPost(kCGHIDEventTap, e); CFRelease(e); }
int main(int c, char **v) {
  CGEventRef q = CGEventCreate(NULL); CGPoint cur = CGEventGetLocation(q); CFRelease(q);
  if (c < 2 || !strcmp(v[1], "pos")) { printf("%.1f %.1f\n", cur.x, cur.y); return 0; }
  if (!strcmp(v[1], "scroll")) { double dy = atof(v[2]), d = c > 3 ? atof(v[3]) : 0.8; int n = (int)(d * 60), done = 0;
    for (int i = 1; i <= n; i++) { double t = (double)i / n; double e = 1 - pow(1 - t, 3); int tgt = (int)(dy * e), st = tgt - done; done = tgt;
      CGEventRef w = CGEventCreateScrollWheelEvent(NULL, kCGScrollEventUnitPixel, 1, -st); CGEventPost(kCGHIDEventTap, w); CFRelease(w); usleep(1e6 / 60); }
    return 0; }
  CGPoint to = CGPointMake(atof(v[2]), atof(v[3]));
  if (!strcmp(v[1], "move")) {
    double d = c > 4 ? atof(v[4]) : 0.6; int n = (int)(d * 120); if (n < 1) n = 1;
    for (int i = 1; i <= n; i++) { double t = (double)i / n; double e = t < .5 ? 4*t*t*t : 1 - pow(-2*t + 2, 3) / 2;
      post(kCGEventMouseMoved, CGPointMake(cur.x + (to.x - cur.x) * e, cur.y + (to.y - cur.y) * e)); usleep(1e6 / 120); }
  } else if (!strcmp(v[1], "click")) { post(kCGEventMouseMoved, to); usleep(30000); post(kCGEventLeftMouseDown, to); usleep(70000); post(kCGEventLeftMouseUp, to); }
  return 0;
}
