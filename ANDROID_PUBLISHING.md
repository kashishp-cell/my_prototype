# Android app packaging

The website is wrapped as a native Android app with Capacitor. Its package ID is `com.myprototype.app`; decide whether to keep this ID before creating a Play Console listing because a published app cannot change its package ID.

## Build and test

- The **Build Android app** GitHub Actions workflow creates `app-debug.apk` for device testing and `app-release.aab` as a release bundle artifact.
- The release bundle is unsigned. It is not ready to upload to Google Play until it is signed with an upload key.
- The current Capacitor Android dependencies require compile SDK 37; the app targets API 36. SDK 37 is a preview in this build environment, so confirm a stable SDK is available before a Play release. Run `npm run android:sync`, then open the `android/` project in Android Studio.

## Google Play release requirements

1. Create a Google Play Console developer account and app listing.
2. Generate an upload key in Android Studio using **Build → Generate Signed Bundle / APK**. Keep the keystore and passwords private; never commit them.
3. Sign the release App Bundle with that key, then upload it through Play Console and opt into Play App Signing.
4. Add a public privacy policy URL, support contact, store listing, screenshots, and complete Play Console's content and data-safety forms.

The app currently stores project information only in its local app/browser storage. It has no login, cloud database, analytics or AI connection. Users should not store sensitive information. Review these disclosures before release and update them if app behavior changes.
