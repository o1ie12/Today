#!/bin/sh
# Builds "Today.app" (was Daytick) into mac/build/. Run from anywhere: ./mac/build.sh
set -e
cd "$(dirname "$0")"
APP="build/Today.app"
rm -rf build && mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/web"

nice -n 19 swiftc -O -target arm64-apple-macos13.0 main.swift voice.swift hands.swift brain.swift mouth.swift control.swift -o "$APP/Contents/MacOS/Today"
cp ../index.html ../dashboard.html ../workshop.js ../solid.js ../pad.js ../bench.js ../suit.js ../figure.js ../life.js ../play.js ../games.js ../holdem.js ../icon.svg ../icon-512.png "$APP/Contents/Resources/web/"
cp -R ../real "$APP/Contents/Resources/web/"

# App icon from icon-512.png
ICONSET=build/AppIcon.iconset && mkdir -p $ICONSET
for s in 16 32 128 256 512; do
  sips -z $s $s ../icon-512.png --out $ICONSET/icon_${s}x${s}.png >/dev/null
  sips -z $((s*2)) $((s*2)) ../icon-512.png --out $ICONSET/icon_${s}x${s}@2x.png >/dev/null
done
iconutil -c icns $ICONSET -o "$APP/Contents/Resources/AppIcon.icns" && rm -rf $ICONSET

cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Today</string>
  <key>CFBundleIdentifier</key><string>io.github.o1ie12.todo</string>
  <key>CFBundleExecutable</key><string>Today</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>18.2</string>
  <key>NSMicrophoneUsageDescription</key><string>Today listens while you hold the key, or until you tap again, and turns your words into text on this Mac.</string>
  <key>NSAppleEventsUsageDescription</key><string>To play or pause Spotify when you ask, and to remember which web page a highlighted task came from.</string>
  <key>NSCameraUsageDescription</key><string>Only if you turn on hand control. Pictures are read on this Mac and never saved or sent.</string>
  <key>NSSpeechRecognitionUsageDescription</key><string>Your words are recognised on this Mac and are not sent anywhere.</string>
  <key>LSMinimumSystemVersion</key><string>13.2</string>
</dict></plist>
PLIST

codesign --force --sign - "$APP"
echo "Built $APP"

if [ "$1" = "--install" ]; then
  pkill -f "/Applications/Today.app/Contents/MacOS/Today" 2>/dev/null && sleep 1 || true
  rm -rf /Applications/Today.app
  cp -R "$APP" /Applications/
  open /Applications/Today.app
  echo "Installed /Applications/Today.app"
fi
