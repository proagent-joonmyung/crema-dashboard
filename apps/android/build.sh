#!/bin/bash
set -eu
cd "$(dirname "$0")"
export JAVA_HOME=${JAVA_HOME:-$(/usr/libexec/java_home -v 17)}
export PATH="$JAVA_HOME/bin:$PATH"
sdk=${ANDROID_HOME:-$HOME/Library/Android/sdk}
tools="$sdk/build-tools/36.0.0"
jar="$sdk/platforms/android-36/android.jar"
out="$PWD/../worker/public"
mkdir -p "$out"
umask 077
keys="$HOME/.config/crema-dashboard"
mkdir -p "$keys"
if [[ ! -e "$keys/release.p12" && ! -e "$keys/password" ]]; then
 openssl rand -hex 32 > "$keys/password"
 keytool -genkeypair -keystore "$keys/release.p12" -storepass:file "$keys/password" -alias carta -keyalg RSA -keysize 3072 -validity 12000 -dname CN=CremaDashboard
fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
build(){
 local dir="$tmp/$1"
 mkdir -p "$dir/classes"
 cp "$2" "$dir/AndroidManifest.xml"
 javac -encoding UTF-8 -source 8 -target 8 -classpath "$jar" -d "$dir/classes" "$3"
 "$tools/d8" --min-api 14 --lib "$jar" --output "$dir" "$dir"/classes/app/crema/*/*.class
 "$tools/aapt" package -f -M "$dir/AndroidManifest.xml" -I "$jar" -F "$dir/base.apk"
 if [[ "$1" == Carta ]]; then
   mkdir "$dir/assets"
   node sample.mjs > "$dir/assets/sample.json"
   (cd "$dir" && zip -q base.apk assets/sample.json)
 fi
 zip -qj "$dir/base.apk" "$dir/classes.dex"
 "$tools/apksigner" sign --ks "$keys/release.p12" --ks-pass "file:$keys/password" --out "$dir/$1.apk" "$dir/base.apk"
 "$tools/apksigner" verify --min-sdk-version 14 --verbose "$dir/$1.apk"
 cp "$dir/$1.apk" "$out/$1.apk"
}
build Carta AndroidManifest.xml Desk.java
build Probe Probe.xml Probe.java
code=$(sed -n 's/.*versionCode="\([0-9]*\)".*/\1/p' AndroidManifest.xml)
version=$(sed -n 's/.*versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml)
sha=$(shasum -a 256 "$out/Carta.apk" | cut -d' ' -f1)
probe=$(shasum -a 256 "$out/Probe.apk" | cut -d' ' -f1)
notes="오프라인 예시 화면 추가 · 서울/고양 예보, Google Calendar, 야간 절전과 업데이트 확인"
cat > "$out/release.json" <<JSON
{"code":$code,"version":"$version","sha256":"$sha","notes":"$notes"}
JSON
cat > "$out/download.html" <<HTML
<!doctype html><html lang="ko"><meta charset="utf-8"><title>Crema Dashboard</title>
<style>body{font:24px sans-serif;margin:5%;word-wrap:break-word}a{color:black;font-size:32px}code{font-size:17px}</style>
<h1>Crema Dashboard $version</h1><p>$notes</p>
<p><a href="/Probe.apk">1. HTTPS 진단 APK</a></p><code>SHA-256 $probe</code>
<p><a href="/Carta.apk">2. 대시보드 APK</a></p><code>SHA-256 $sha</code>
<p>기존 Carta Desk는 그대로 두세요. 진단 앱에서 이 서버 주소로 연결을 먼저 확인하세요.</p></html>
HTML
