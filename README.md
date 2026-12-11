# Range Ops

A mobile-first field reference and training utility app. Range Ops works without accounts, a cloud database, or analytics. User-created qualifications are stored locally on the device and can be transferred between devices with portable `.fieldops` files.

## Qualifications

- The app starts with an empty qualification library. No qualification courses are bundled in the application.
- Create, edit, and delete qualifications on the device.
- Add, edit, and delete as many stages as needed within each qualification.
- Each stage has its own description and optional general-purpose countdown preset.
- Export one qualification or the entire library as a `.fieldops` file.
- Import one or more `.fieldops` files. Imports are added to the existing library; they do not replace existing qualifications.
- The import process validates qualification and stage data before saving.

Qualification data is stored in browser/device local storage under `rangeOpsQualificationsV1`. It is not automatically synced between devices. Export qualifications before clearing app data or moving to another device.

The `.fieldops` file is JSON with a versioned wrapper. Individual exports use `type: "qualification"`; library exports use `type: "qualification-library"`. The data includes qualification names, summaries, standards, stage names, stage descriptions, and optional stage countdown durations.

## Local preview

From this folder run `python -m http.server 8000`, then open `http://localhost:8000`.

## Deploy

Publish the folder contents to a static HTTPS host. HTTPS is required for service workers and installability.

## Install on Android

Open the HTTPS site in Chrome, open the browser menu, and select **Install app** or **Add to Home screen**.

## Android package

The Capacitor Android wrapper uses the same web application source. Run `npm run android:sync` to build the web assets and sync them into the Android project.
