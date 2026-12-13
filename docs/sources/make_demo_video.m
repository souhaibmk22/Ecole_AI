#import <Foundation/Foundation.h>
#import <AVFoundation/AVFoundation.h>
#import <AppKit/AppKit.h>

static CVPixelBufferRef pixelBufferFromImage(NSString *path, int width, int height) {
    NSImage *img = [[NSImage alloc] initWithContentsOfFile:path];
    if (!img) return NULL;
    NSRect rect = NSMakeRect(0, 0, width, height);
    CGImageRef cgImg = [img CGImageForProposedRect:&rect context:nil hints:nil];
    if (!cgImg) return NULL;

    NSDictionary *attrs = @{
        (id)kCVPixelBufferCGImageCompatibilityKey: @YES,
        (id)kCVPixelBufferCGBitmapContextCompatibilityKey: @YES
    };
    CVPixelBufferRef buffer = NULL;
    CVPixelBufferCreate(kCFAllocatorDefault, width, height, kCVPixelFormatType_32ARGB, (__bridge CFDictionaryRef)attrs, &buffer);
    if (!buffer) return NULL;

    CVPixelBufferLockBaseAddress(buffer, 0);
    void *px = CVPixelBufferGetBaseAddress(buffer);
    CGColorSpaceRef cs = CGColorSpaceCreateDeviceRGB();
    CGContextRef ctx = CGBitmapContextCreate(px, width, height, 8, CVPixelBufferGetBytesPerRow(buffer), cs, kCGImageAlphaNoneSkipFirst);
    if (ctx) {
        CGContextSetRGBFillColor(ctx, 1, 1, 1, 1);
        CGContextFillRect(ctx, CGRectMake(0, 0, width, height));
        CGContextDrawImage(ctx, CGRectMake(0, 0, width, height), cgImg);
        CGContextRelease(ctx);
    }
    CGColorSpaceRelease(cs);
    CVPixelBufferUnlockBaseAddress(buffer, 0);
    return buffer;
}

int main(int argc, const char * argv[]) {
    @autoreleasepool {
        if (argc < 3) return 1;
        NSString *dir = [NSString stringWithUTF8String:argv[1]];
        NSString *outPath = [NSString stringWithUTF8String:argv[2]];
        [[NSFileManager defaultManager] removeItemAtPath:outPath error:nil];

        NSArray *all = [[NSFileManager defaultManager] contentsOfDirectoryAtPath:dir error:nil];
        NSPredicate *pred = [NSPredicate predicateWithFormat:@"self ENDSWITH '.png'"];
        NSArray *files = [[all filteredArrayUsingPredicate:pred] sortedArrayUsingSelector:@selector(compare:)];
        if (files.count == 0) return 2;

        int width = 1440, height = 900, fps = 30, secsPerSlide = 3;
        NSError *err = nil;
        AVAssetWriter *writer = [[AVAssetWriter alloc] initWithURL:[NSURL fileURLWithPath:outPath] fileType:AVFileTypeMPEG4 error:&err];
        NSDictionary *settings = @{
            AVVideoCodecKey: AVVideoCodecTypeH264,
            AVVideoWidthKey: @(width),
            AVVideoHeightKey: @(height)
        };
        AVAssetWriterInput *input = [AVAssetWriterInput assetWriterInputWithMediaType:AVMediaTypeVideo outputSettings:settings];
        AVAssetWriterInputPixelBufferAdaptor *adaptor = [AVAssetWriterInputPixelBufferAdaptor
            assetWriterInputPixelBufferAdaptorWithAssetWriterInput:input
            sourcePixelBufferAttributes:@{
                (id)kCVPixelBufferPixelFormatTypeKey: @(kCVPixelFormatType_32ARGB),
                (id)kCVPixelBufferWidthKey: @(width),
                (id)kCVPixelBufferHeightKey: @(height)
            }];
        [writer addInput:input];
        [writer startWriting];
        [writer startSessionAtSourceTime:kCMTimeZero];

        int64_t frame = 0;
        for (NSString *f in files) {
            CVPixelBufferRef buf = pixelBufferFromImage([dir stringByAppendingPathComponent:f], width, height);
            if (!buf) continue;
            for (int i = 0; i < fps * secsPerSlide; i++) {
                while (!input.readyForMoreMediaData) { [NSThread sleepForTimeInterval:0.005]; }
                [adaptor appendPixelBuffer:buf withPresentationTime:CMTimeMake(frame++, fps)];
            }
            CVPixelBufferRelease(buf);
        }
        [input markAsFinished];
        dispatch_semaphore_t sema = dispatch_semaphore_create(0);
        [writer finishWritingWithCompletionHandler:^{ dispatch_semaphore_signal(sema); }];
        dispatch_semaphore_wait(sema, DISPATCH_TIME_FOREVER);
        NSLog(@"MP4 generated (%lu slides, %lu sec): %@", (unsigned long)files.count, (unsigned long)(files.count * secsPerSlide), outPath);
    }
    return 0;
}
