// Glide the real macOS cursor (so it is in the recording) to x,y in points on the capture display
// (the 1920x1080-point one), with an ease-in-out over <ms>, then optionally click.
// clang -framework CoreGraphics -framework CoreFoundation mouse.m -o mouse && ./mouse <x> <y> [ms] [click]
#import <CoreGraphics/CoreGraphics.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <math.h>
static void post(CGEventType t, CGPoint p) {
  CGEventRef e = CGEventCreateMouseEvent(NULL, t, p, kCGMouseButtonLeft);
  CGEventPost(kCGHIDEventTap, e); CFRelease(e);
}
int main(int argc, char **argv) {
  if (argc < 3) { fprintf(stderr, "usage: mouse <x> <y> [ms] [click]\n"); return 2; }
  CGDirectDisplayID ids[8]; uint32_t n = 0; CGGetActiveDisplayList(8, ids, &n); CGPoint o = {0, 0}; int found = 0;
  for (uint32_t i = 0; i < n; i++) {
    CGRect b = CGDisplayBounds(ids[i]);
    if (b.size.width == 1920 && b.size.height == 1080) { o = b.origin; found = 1; }
  }
  if (!found) { fprintf(stderr, "capture display not found\n"); return 1; }
  CGPoint to = {o.x + atof(argv[1]), o.y + atof(argv[2])};
  CGEventRef c = CGEventCreate(NULL); CGPoint from = CGEventGetLocation(c); CFRelease(c);
  int ms = argc > 3 ? atoi(argv[3]) : 600, steps = ms / 8;
  for (int i = 1; i <= steps; i++) {
    double t = (double)i / steps, k = t < .5 ? 4 * t * t * t : 1 - pow(-2 * t + 2, 3) / 2;
    post(kCGEventMouseMoved, CGPointMake(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k));
    usleep(8000);
  }
  post(kCGEventMouseMoved, to);
  if (argc > 4 && !strcmp(argv[4], "click")) {
    usleep(150000); post(kCGEventLeftMouseDown, to); usleep(90000); post(kCGEventLeftMouseUp, to);
  }
  return 0;
}
