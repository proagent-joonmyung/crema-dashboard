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
 javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$jar" -d "$dir/classes" "$3"
 "$tools/d8" --min-api 14 --lib "$jar" --output "$dir" "$dir"/classes/app/crema/*/*.class
 "$tools/aapt" package -f -M "$dir/AndroidManifest.xml" -I "$jar" -F "$dir/base.apk"
 zip -qj "$dir/base.apk" "$dir/classes.dex"
 "$tools/apksigner" sign --ks "$keys/release.p12" --ks-pass "file:$keys/password" --out "$dir/$1.apk" "$dir/base.apk"
 "$tools/apksigner" verify --min-sdk-version 14 --verbose "$dir/$1.apk"
 cp "$dir/$1.apk" "$out/$1.apk"
}
build Carta AndroidManifest.xml Desk.java
build Probe Probe.xml Probe.java
