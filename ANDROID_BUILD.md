# Range Ops Android APK

Range Ops is packaged as a native Android app with Capacitor. The existing HTML, CSS, JavaScript, course data, drill references, and PDF resource are bundled locally in the APK. The app ID is `com.quietsignal.rangeops`.

## Build

The **Build Range Ops Android APK** workflow runs automatically for pull requests into `main`, or manually from the GitHub Actions tab using **Run workflow**.

When the workflow completes, open its run, scroll to **Artifacts**, and download `range-ops-android`. Install `Range-Ops-debug.apk` on your Android phone. Android may ask you to allow installation from the browser or file manager you used to open the APK.

## Keep future APKs installable as updates

Android only allows an APK to update an installed app when both builds use the same signing key. The first build creates a personal debug key and includes `range-ops-debug.keystore` in the workflow artifact.

After downloading the first artifact:

1. Keep `range-ops-debug.keystore` somewhere safe. Do not delete it.
2. In PowerShell, from the folder containing that file, run:
   `[Convert]::ToBase64String([IO.File]::ReadAllBytes("range-ops-debug.keystore")) | Set-Clipboard`
3. In the GitHub repository, open **Settings → Secrets and variables → Actions → New repository secret**.
4. Name the secret `RANGE_OPS_DEBUG_KEYSTORE` and paste the clipboard contents as its value.

Subsequent workflow runs will use that same key, allowing newer APKs to install over the previous Range Ops installation. If the key is lost or changed, Android will require the existing app to be uninstalled before installing a differently signed build.

This is a personal debug build, not a Google Play release build. Keep the keystore private even though it is only used for personal installation.
