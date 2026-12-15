#!/bin/bash
set -e

echo "============================================"
echo " Building Factory Staffs Capacitor APK"
echo "============================================"

cd "$(dirname "$0")/client"

echo "[1/4] Building web assets with VITE_APP_FLAVOR=driver..."
VITE_APP_FLAVOR=driver npm run build

echo "[2/4] Syncing Capacitor Android project..."
npx cap sync android
if [ -f "scripts/clean-android-assets.js" ]; then
  node scripts/clean-android-assets.js
fi

echo "[3/4] Building Factory Staffs Release APK via Gradle..."
cd android
chmod +x ./gradlew
./gradlew assembleDriverRelease

APK_SRC="app/build/outputs/apk/driver/release/app-driver-release.apk"
if [ ! -f "$APK_SRC" ]; then
  APK_SRC="app/build/outputs/apk/driver/release/app-driver-release-unsigned.apk"
fi

echo "[4/4] Copying APK to project root as peopledesk_factory_staffs.apk..."
cp "$APK_SRC" "../../peopledesk_factory_staffs.apk"

echo "============================================"
echo " Done! APK saved to: peopledesk_factory_staffs.apk"
echo "============================================"
