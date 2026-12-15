# Builds the Android APK. The final image only holds the file and copies it
# into the volume mounted on /apk.

# The Android build tools only exist for x86-64.
FROM --platform=linux/amd64 eclipse-temurin:17-jdk-noble AS build

# Same Flutter as .github/workflows/mobile.yml; the Android versions are the
# ones this Flutter asks for.
ARG FLUTTER_VERSION=3.47.4
ARG FLUTTER_SHA256=5b45f0ceda99b9bebdc873e7e69f6450aeb4c30f454b505e2e62fc9255a907d3
ARG CMDLINE_TOOLS=17093898
ARG CMDLINE_TOOLS_SHA1=004febf4fc1c08a429c3a8bb9811ce5b48c69652
ENV ANDROID_HOME=/opt/android-sdk \
    PATH=/opt/flutter/bin:/opt/android-sdk/cmdline-tools/latest/bin:$PATH

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl git unzip xz-utils \
    && rm -rf /var/lib/apt/lists/*

RUN curl -fsSL -o /tmp/tools.zip "https://dl.google.com/android/repository/commandlinetools-linux-${CMDLINE_TOOLS}_latest.zip" \
    && echo "$CMDLINE_TOOLS_SHA1  /tmp/tools.zip" | sha1sum -c - \
    && mkdir -p "$ANDROID_HOME/cmdline-tools" \
    && unzip -q /tmp/tools.zip -d "$ANDROID_HOME/cmdline-tools" \
    && mv "$ANDROID_HOME/cmdline-tools/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest" \
    && rm /tmp/tools.zip \
    && yes | sdkmanager --licenses > /dev/null \
    && sdkmanager "platform-tools" "platforms;android-35" "platforms;android-36" "build-tools;36.0.0" "ndk;28.2.13676358" > /dev/null

RUN curl -fsSL -o /tmp/flutter.tar.xz "https://storage.googleapis.com/flutter_infra_release/releases/stable/linux/flutter_linux_${FLUTTER_VERSION}-stable.tar.xz" \
    && echo "$FLUTTER_SHA256  /tmp/flutter.tar.xz" | sha256sum -c - \
    && tar -xJf /tmp/flutter.tar.xz -C /opt \
    && rm /tmp/flutter.tar.xz \
    && git config --global --add safe.directory /opt/flutter \
    && flutter config --no-analytics > /dev/null \
    && flutter precache --android

# Android's standard debug key, created once here: while this layer is cached,
# a new APK installs over the previous one.
RUN mkdir -p /root/.android \
    && keytool -genkeypair -keystore /root/.android/debug.keystore -storepass android -keypass android \
        -alias androiddebugkey -dname "CN=Android Debug,O=Android,C=US" -keyalg RSA -keysize 2048 -validity 10000

WORKDIR /app
COPY pubspec.yaml pubspec.lock ./
RUN flutter pub get --enforce-lockfile
COPY . .

ARG MOBILE_BUILD_MODE=debug
ARG MOBILE_USE_SERVER=true
RUN --mount=type=cache,target=/root/.gradle \
    case "$MOBILE_BUILD_MODE" in debug|release) ;; *) echo "MOBILE_BUILD_MODE must be debug or release" >&2; exit 1 ;; esac \
    && flutter build apk "--$MOBILE_BUILD_MODE" "--dart-define=AREA_SERVER=$MOBILE_USE_SERVER" \
    && cp "build/app/outputs/flutter-apk/app-$MOBILE_BUILD_MODE.apk" /area.apk

FROM busybox:1.37
COPY --from=build /area.apk /area.apk
# Copied under another name first, so nobody downloads half a file.
CMD ["sh", "-c", "cp /area.apk /apk/.area.apk && mv /apk/.area.apk /apk/area.apk && ls -lh /apk/area.apk"]
