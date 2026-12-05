#import <AppKit/AppKit.h>
#import <CoreGraphics/CoreGraphics.h>

// Native virtual monitor used only for a readable, uncropped demo desktop.
@interface CGVirtualDisplayMode : NSObject
- (instancetype)initWithWidth:(unsigned int)width height:(unsigned int)height refreshRate:(double)rate;
@end
@interface CGVirtualDisplaySettings : NSObject
@property(nonatomic) unsigned int hiDPI;
@property(nonatomic, retain) NSArray *modes;
@end
@interface CGVirtualDisplayDescriptor : NSObject
@property(nonatomic, retain) NSString *name;
@property(nonatomic) unsigned int maxPixelsWide;
@property(nonatomic) unsigned int maxPixelsHigh;
@property(nonatomic) CGSize sizeInMillimeters;
@property(nonatomic) unsigned int vendorID;
@property(nonatomic) unsigned int productID;
@property(nonatomic) unsigned int serialNum;
@property(nonatomic, retain) dispatch_queue_t queue;
@end
@interface CGVirtualDisplay : NSObject
- (instancetype)initWithDescriptor:(CGVirtualDisplayDescriptor *)descriptor;
- (BOOL)applySettings:(CGVirtualDisplaySettings *)settings;
@property(nonatomic, readonly) CGDirectDisplayID displayID;
@end

int main(void) {
    @autoreleasepool {
        CGDirectDisplayID original = CGMainDisplayID();
        CGVirtualDisplayDescriptor *d = [CGVirtualDisplayDescriptor new];
        d.name = @"Capture 4K";
        d.maxPixelsWide = 3840; d.maxPixelsHigh = 2160;
        d.sizeInMillimeters = CGSizeMake(600, 338);
        d.vendorID = 0x1234; d.productID = 0x4242; d.serialNum = 7;
        d.queue = dispatch_get_main_queue();
        CGVirtualDisplay *display = [[CGVirtualDisplay alloc] initWithDescriptor:d];
        CGVirtualDisplaySettings *s = [CGVirtualDisplaySettings new];
        s.hiDPI = 1;
        s.modes = @[[[CGVirtualDisplayMode alloc] initWithWidth:1920 height:1080 refreshRate:60]];
        if (!display || ![display applySettings:s]) return 1;
        [NSThread sleepForTimeInterval:1.5];
        CGDisplayConfigRef c; CGBeginDisplayConfiguration(&c);
        CGConfigureDisplayOrigin(c, original, 0, 0);
        CGConfigureDisplayOrigin(c, display.displayID, 1600, 0);
        CGCompleteDisplayConfiguration(c, kCGConfigureForSession);
        printf("Virtual display %u; original %u\n", display.displayID, original); fflush(stdout);
        dispatch_main();
    }
}
