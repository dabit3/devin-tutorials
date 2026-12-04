// Move the first window of a pid to x,y (global points) through Accessibility, e.g. onto the capture display.
// clang -fobjc-arc -framework ApplicationServices -framework AppKit move-window.m -o move-window
#import <ApplicationServices/ApplicationServices.h>
#import <AppKit/AppKit.h>
int main(int argc, char **argv) {
  pid_t pid = atoi(argv[1]); double x = atof(argv[2]), y = atof(argv[3]);
  AXUIElementRef app = AXUIElementCreateApplication(pid); CFArrayRef wins = NULL;
  AXUIElementCopyAttributeValue(app, kAXWindowsAttribute, (CFTypeRef *)&wins);
  if (!wins || !CFArrayGetCount(wins)) { printf("no windows\n"); return 1; }
  AXUIElementRef w = (AXUIElementRef)CFArrayGetValueAtIndex(wins, 0); CGPoint p = {x, y};
  AXValueRef v = AXValueCreate(kAXValueCGPointType, &p);
  printf("set=%d\n", AXUIElementSetAttributeValue(w, kAXPositionAttribute, v)); return 0;
}
