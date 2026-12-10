# Android client: Flutter and Dart

## Decision

Use **Flutter with Dart** for the Android application. The mobile app is a client of the AREA API, not a second place to build workflows. Its planned responsibilities are sign-in, listing workflows, enabling or disabling them, and reviewing activity.

Flutter was selected because it provides a consistent widget system and a direct Android application toolchain. The existing Flutter interface experiment helped the team explore the UI, but the production app lives in `mobile/`; the `poc/` directory remains an isolated experiment.

## Why Flutter and Dart

| What AREA needs | How Flutter answers it | Basis |
|---|---|---|
| A client for sign-in, listing, enabling/disabling and history | Standard screens built from one consistent widget system | Implemented in `mobile/` for sign-in and server address |
| A configurable server address, validated | URL parsing and validation in Dart; invalid addresses rejected | Implemented, with client tests |
| Tokens in secure storage, not ordinary preferences | `flutter_secure_storage` for the session, `shared_preferences` only for the non-sensitive URL | Implemented |
| Session survives an app restart, changing server clears it | Storage abstractions covered by client tests | Implemented, mocked tests only |
| UI testable without a web view | `flutter test` widget tests run without a device | Framework capability, in use |
| WCAG AA on mobile | Flutter exposes a semantics tree for screen readers and ships accessibility checks for tests (tap-target size, labels, contrast); a TalkBack audit is still needed | Framework capability; audit to do |
| English and French | Flutter's localisation support, to be applied across the main flow | Framework capability; to do |
| An installable APK produced by the stack | `flutter build apk` runs in a container; a debug APK already builds locally; the release build inside Docker Compose is still to be verified | Partly verified |
| iOS as a bonus side quest | The same code base can target iOS later | Framework capability |

## Why not the others

| Option | What it offers | Why we did not choose it for AREA | What would make us reconsider |
|---|---|---|---|
| React Native + TypeScript | Reuse of TypeScript knowledge and ecosystem from the web client | The mobile app shares no code with the web client: the builder is web-only and both clients use the server through OpenAPI, so the shared-language advantage is small. Native integration and rendering conventions differ from the browser, and no production mobile prototype was built to verify the advantage | A prototype showing it is clearly faster for the team than Flutter on the same screen |
| Kotlin + Jetpack Compose | Native Android language and UI framework with direct platform integration | Android-only, and a separate language and toolchain for the team; our mobile scope is a thin client, so the extra platform access does not pay for itself | A Flutter plugin blocks a requirement (for example secure storage or accessibility) and only native code can solve it |

The choice favours the dedicated mobile UI toolchain over sharing a language
with the web application. No React Native or Compose prototype was built, so
this preference is a judgement based on our scope and the team, not a
measured comparison.

## Accepted trade-offs

| Cost we accept | How we handle it |
|---|---|
| Dart and Flutter tooling next to the web stack | Documented in the repository; installed in the build container |
| Platform plugins need review (secure storage, networking) | Dependencies are few and reviewed; dependency scanning in CI |
| No second mobile technology was prototyped | Stated above; the decision is revisited if a blocking problem appears |
| Android only for now | iOS is a bonus; Flutter keeps the option open |

## Dependencies and platform permissions

The initial implementation uses:

- `http` for the login request;
- `shared_preferences` for the non-sensitive server URL;
- `flutter_secure_storage` for the authenticated session.

Android requires network access. The debug manifest allows cleartext requests for local development; release configuration must not enable cleartext traffic. Only permissions needed by the current mobile feature should be requested.

## Verification

The client should test URL validation, invalid credentials, network and server
errors, the outgoing login request, secure-session restoration after restart,
and session clearing after changing the server. `flutter analyze`,
`flutter test`, and an Android build are baseline checks. A successful mock
test verifies client behavior only; login against the real server must be
rehearsed against the server's actual endpoint.
