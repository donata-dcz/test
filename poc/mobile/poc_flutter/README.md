# Flutter PoC

Milestone 1 (Plan) demo: a list of four hard-coded workflows, each with a switch to enable or disable it. No server is required.

## Prerequisites

- Flutter SDK installed (`flutter --version` must respond)
- Android SDK / Android Studio for the Android target
- An emulator or a phone with USB debugging enabled (or Chrome to test on the web)

Check your setup:
```bash
flutter doctor
```

## Run

```bash
cd poc/flutter
flutter pub get
flutter devices          # list available targets
flutter run              # pick a target from the list
flutter run -d chrome    # or run directly in the browser
```

## Build the APK

```bash
flutter build apk
```

Output: `build/app/outputs/flutter-apk/app-release.apk`

## Project creation (for the record)

```bash
flutter create poc_flutter
```

Then replace `lib/main.dart` with the demo version.

## Common issues

| Issue | Fix |
|---|---|
| Flutter cannot find Android | Run `flutter doctor` and follow its instructions |
| Errors about `http` or `shared_preferences` | These dependencies are no longer used: `flutter pub remove http shared_preferences` |
