#!/bin/sh
# Builds Multillm.apk with the Android SDK tools (no Gradle, no dependencies).
set -eu
cd "$(dirname "$0")"
BT="$ANDROID_HOME/build-tools/$(ls "$ANDROID_HOME/build-tools" | sort -V | tail -1)"
JAR="$ANDROID_HOME/platforms/android-34/android.jar"
OUT=$(mktemp -d)
"$BT/aapt2" compile --dir res -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/unsigned.apk" -I "$JAR" --manifest AndroidManifest.xml "$OUT/res.zip"
javac --release 11 -classpath "$JAR" -d "$OUT/classes" src/app/multillm/MainActivity.java
"$BT/d8" --release --min-api 24 --lib "$JAR" --output "$OUT" $(find "$OUT/classes" -name '*.class')
(cd "$OUT" && zip -qj unsigned.apk classes.dex)
"$BT/zipalign" -f 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
keytool -genkeypair -keystore "$OUT/key.jks" -storepass multillm -keypass multillm -alias m \
  -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=MultiLLM"
"$BT/apksigner" sign --ks "$OUT/key.jks" --ks-pass pass:multillm --out ../Multillm.apk "$OUT/aligned.apk"
"$BT/apksigner" verify ../Multillm.apk
