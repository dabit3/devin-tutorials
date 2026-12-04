import AppKit
for s in NSScreen.screens { print(s.localizedName, s.frame, s.backingScaleFactor) }
