#!/usr/bin/env bash
# Opens the Android app on a simulated phone with no internet, and checks it shows Orcanizer and that Back leaves it.
set -euo pipefail
app=malistudio.orcanizer
mkdir -p phone-screens
trap 'adb logcat -d > phone-screens/log.txt || true' EXIT

adb install -r android/app/build/outputs/apk/release/app-release.apk
adb shell cmd connectivity airplane-mode enable
adb logcat -c
adb shell am start -W -n "$app/.MainActivity"

shown=
for _ in $(seq 1 20); do
  sleep 3
  adb shell uiautomator dump /sdcard/screen.xml > /dev/null 2>&1 || continue
  adb pull /sdcard/screen.xml phone-screens/screen.xml > /dev/null 2>&1 || continue
  if grep -q "package=\"$app\"" phone-screens/screen.xml && grep -q 'class="android.widget.Button"' phone-screens/screen.xml; then shown=yes; break; fi
done
adb exec-out screencap -p > phone-screens/open.png
[ -n "$shown" ] || { echo "Orcanizer's first screen never appeared"; exit 1; }

adb shell input keyevent KEYCODE_BACK
sleep 3
adb exec-out screencap -p > phone-screens/after-back.png
if adb shell dumpsys activity activities | grep -E 'ResumedActivity' | grep -q "$app"; then echo "Back did not leave the app"; exit 1; fi

if adb logcat -d | grep -E "FATAL EXCEPTION" -A 3 | grep -q "$app"; then echo "The app crashed"; exit 1; fi
echo "Opens offline, shows its first screen, and Back leaves it."
