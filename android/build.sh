#!/bin/bash
# Сборка «Формы» без Gradle: aapt2 -> javac -> d8 -> zipalign -> apksigner
# Нужно: JDK 17, Android build-tools 35, platform android-35 (см. README, раздел «Сборка»).
set -e
A=${ANDROID_TOOLS:-/home/user/.cache/android}
BT=$A/android-15; PL=$A/android-35/android.jar
export JAVA_HOME=$(ls -d $A/jdk-17* 2>/dev/null | head -1); export PATH=$JAVA_HOME/bin:$PATH
cd "$(dirname "$0")"
rm -rf build/res build/gen build/classes build/dex build/stage build/*.apk
mkdir -p build/res build/gen build/classes build/dex build/stage
# ассеты: веб-приложение + фото упражнений (фото готовит tools/fetch_images.py в build/img/ex)
cp -r assets/www build/stage/www
if [ -d build/img/ex ]; then cp -r build/img/ex build/stage/www/ex; else echo "ВНИМАНИЕ: нет build/img/ex, запустите python3 ../tools/fetch_images.py"; fi
$BT/aapt2 compile --dir res -o build/res/res.zip
$BT/aapt2 link -I $PL --manifest AndroidManifest.xml -o build/base.apk --java build/gen -A build/stage build/res/res.zip --auto-add-overlay --min-sdk-version 26 --target-sdk-version 35 --version-code ${VERSION_CODE:-1} --version-name ${VERSION_NAME:-1.0} -0 webp
javac -encoding UTF-8 -source 11 -target 11 -nowarn -classpath $PL -d build/classes $(find src build/gen -name '*.java') 2>&1 | grep -v "bootstrap\|warning" || true
$BT/d8 --release --lib $PL --min-api 26 --output build/dex $(find build/classes -name '*.class')
cp build/base.apk build/unsigned.apk; (cd build/dex && zip -q ../unsigned.apk classes.dex)
$BT/zipalign -f -p 4 build/unsigned.apk build/aligned.apk
KS=${KEYSTORE:-./forma.keystore}
[ -f $KS ] || keytool -genkeypair -keystore $KS -storepass forma123 -keypass forma123 -alias forma -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=SetchatkaGlaza, O=SetchatkaGlaza, C=RU" >/dev/null 2>&1
$BT/apksigner sign --ks $KS --ks-pass pass:forma123 --key-pass pass:forma123 --out build/forma.apk build/aligned.apk
$BT/apksigner verify build/forma.apk && ls -la build/forma.apk
