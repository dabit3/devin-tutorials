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
        CGVirtualDisplayDescriptor *descriptor = [CGVirtualDisplayDescriptor new];
        descriptor.name = @"aio-b 4K";
        descriptor.maxPixelsWide = 3840;
        descriptor.maxPixelsHigh = 2160;
        descriptor.sizeInMillimeters = CGSizeMake(600, 338);
        descriptor.vendorID = 0x1234;
        descriptor.productID = 0x9876;
        descriptor.serialNum = 2202;
        descriptor.queue = dispatch_get_main_queue();
        CGVirtualDisplay *display = [[CGVirtualDisplay alloc] initWithDescriptor:descriptor];
        CGVirtualDisplaySettings *settings = [CGVirtualDisplaySettings new];
        settings.hiDPI = 1;
        settings.modes = @[[[CGVirtualDisplayMode alloc] initWithWidth:3840 height:2160 refreshRate:60], [[CGVirtualDisplayMode alloc] initWithWidth:1920 height:1080 refreshRate:60]];
        if (!display || ![display applySettings:settings]) return 1;
        [NSThread sleepForTimeInterval:1];
        CGDisplayConfigRef config;
        CGBeginDisplayConfiguration(&config);
        
        CGConfigureDisplayOrigin(config, display.displayID, 1600, 0);
        CGCompleteDisplayConfiguration(config, kCGConfigureForSession);
        printf("Virtual display %u; original %u\n", display.displayID, original);
        fflush(stdout);
        [[NSRunLoop currentRunLoop] run];
    }
}
