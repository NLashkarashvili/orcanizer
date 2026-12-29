#!/usr/bin/env bash
# Installs the Android app on the simulated phone, turns its internet off, and uses it (android-smoke.py).
set -euo pipefail
mkdir -p phone-screens
trap 'adb logcat -d > phone-screens/log.txt || true' EXIT
adb install -r android/app/build/outputs/apk/release/app-release.apk
adb shell cmd connectivity airplane-mode enable
adb logcat -c
python3 scripts/android-smoke.py
if adb logcat -d | grep -A 3 "FATAL EXCEPTION" | grep -q malistudio.orcanizer; then echo "The app crashed"; exit 1; fi
