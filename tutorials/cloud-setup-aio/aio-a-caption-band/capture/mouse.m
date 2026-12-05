#import <Foundation/Foundation.h>
#import <CoreGraphics/CoreGraphics.h>
#include <math.h>
// mouse move X Y [ms] | click X Y [ms] | scroll DY
static CGPoint cur(void){CGEventRef e=CGEventCreate(NULL);CGPoint p=CGEventGetLocation(e);CFRelease(e);return p;}
static void moveTo(CGPoint t,int ms){CGPoint s=cur();int n=ms>0?ms/8:1;for(int i=1;i<=n;i++){double k=(double)i/n;k=k<.5?4*k*k*k:1-pow(-2*k+2,3)/2;CGPoint p=CGPointMake(s.x+(t.x-s.x)*k,s.y+(t.y-s.y)*k);CGEventRef e=CGEventCreateMouseEvent(NULL,kCGEventMouseMoved,p,kCGMouseButtonLeft);CGEventPost(kCGHIDEventTap,e);CFRelease(e);usleep(8000);}}
int main(int c,char**v){@autoreleasepool{NSString*cmd=[NSString stringWithUTF8String:v[1]];
if([cmd isEqual:@"scroll"]){CGEventRef e=CGEventCreateScrollWheelEvent(NULL,kCGScrollEventUnitPixel,1,atoi(v[2]));CGEventPost(kCGHIDEventTap,e);CFRelease(e);return 0;}
CGPoint t=CGPointMake(atof(v[2]),atof(v[3]));int ms=c>4?atoi(v[4]):600;moveTo(t,ms);
if([cmd isEqual:@"click"]){usleep(180000);CGEventRef d=CGEventCreateMouseEvent(NULL,kCGEventLeftMouseDown,t,kCGMouseButtonLeft);CGEventPost(kCGHIDEventTap,d);usleep(70000);CGEventRef u=CGEventCreateMouseEvent(NULL,kCGEventLeftMouseUp,t,kCGMouseButtonLeft);CGEventPost(kCGHIDEventTap,u);CFRelease(d);CFRelease(u);}
}return 0;}
