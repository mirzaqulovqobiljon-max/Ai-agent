#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
test -n "$SDK"
BT="$SDK/build-tools/35.0.0"
JAR="$SDK/platforms/android-35/android.jar"
mkdir -p build/classes build/dex build/assets dist
python3 prepare_assets.py ../telegram-bot/web build/assets
python3 check_assets.py build/assets/lessons.html build/check.mjs
node --check build/check.mjs
npx --yes esbuild@0.25.12 build/check.mjs --target=chrome55 --format=iife --outfile=build/compat.js
python3 bundle_compat.py build/assets/lessons.html build/compat.js
node --check build/compat.js
"$BT/aapt2" compile --dir res -o build/resources.zip
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml --min-sdk-version 23 --target-sdk-version 34 -A build/assets -o build/base.apk build/resources.zip
javac -encoding UTF-8 -source 8 -target 8 -classpath "$JAR" -d build/classes src/uz/ustozai/teacher/MainActivity.java
jar cf build/classes.jar -C build/classes .
"$BT/d8" --min-api 23 --lib "$JAR" --output build/dex build/classes.jar
cp build/base.apk build/unsigned.apk
(cd build/dex && zip -q ../unsigned.apk classes.dex)
"$BT/zipalign" -f 4 build/unsigned.apk build/aligned.apk
# Debug-only key; never commit or upload the private key.
keytool -genkeypair -keystore build/test.jks -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=USTOZ AI,C=UZ" >/dev/null 2>&1
"$BT/apksigner" sign --ks build/test.jks --ks-pass pass:android --key-pass pass:android --out dist/USTOZ-AI-1.1.1.apk build/aligned.apk
"$BT/apksigner" verify --verbose dist/USTOZ-AI-1.1.1.apk
"$BT/aapt2" dump badging dist/USTOZ-AI-1.1.1.apk
(cd dist && sha256sum USTOZ-AI-1.1.1.apk > SHA256SUMS.txt)
