#import <Foundation/Foundation.h>
#import <CoreGraphics/CoreGraphics.h>
@interface CGVirtualDisplayDescriptor : NSObject
@property(retain) dispatch_queue_t queue; @property(retain) NSString *name;
@property unsigned int maxPixelsWide, maxPixelsHigh, vendorID, productID, serialNum;
@property CGSize sizeInMillimeters; @property(copy) void (^terminationHandler)(id, id);
@end
@interface CGVirtualDisplayMode : NSObject
- (instancetype)initWithWidth:(unsigned)w height:(unsigned)h refreshRate:(double)r;
@end
@interface CGVirtualDisplaySettings : NSObject
@property unsigned int hiDPI; @property(retain) NSArray *modes;
@end
@interface CGVirtualDisplay : NSObject
- (instancetype)initWithDescriptor:(CGVirtualDisplayDescriptor *)d;
- (BOOL)applySettings:(CGVirtualDisplaySettings *)s;
@property(readonly) unsigned int displayID;
@end
int main(){ @autoreleasepool{
  CGVirtualDisplayDescriptor *d=[CGVirtualDisplayDescriptor new];
  d.queue=dispatch_get_main_queue(); d.name=@"cs10-4K"; d.maxPixelsWide=3840; d.maxPixelsHigh=2160;
  d.sizeInMillimeters=CGSizeMake(600,340); d.vendorID=0x1234; d.productID=0x5678; d.serialNum=10;
  CGVirtualDisplay *v=[[CGVirtualDisplay alloc] initWithDescriptor:d];
  CGVirtualDisplaySettings *s=[CGVirtualDisplaySettings new]; s.hiDPI=1;
  s.modes=@[[[CGVirtualDisplayMode alloc] initWithWidth:1920 height:1080 refreshRate:60]];
  BOOL ok=[v applySettings:s]; printf("id=%u ok=%d\n",v.displayID,ok); fflush(stdout);
  dispatch_main(); } }
