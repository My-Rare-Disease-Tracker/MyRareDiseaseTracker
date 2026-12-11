# My Rare Disease Tracker

My Rare Disease Tracker (formerly Fabry Tracker) helps people living with a rare condition keep their lab results,
treatments and symptoms in one place, see how they change over time, and bring that picture to every visit with their care team.

Developed by Eric Wallace, MD, and Andrew Wallace.

## What's in this repository

| File | What it is |
| --- | --- |
| `index.html` | The whole app in one file. This is what GitHub Pages serves. |
| `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png` | Let patients install the app on their phone's home screen. |
| `docs/terms-of-use.md` | The terms of use as a document, for legal review. |
| `terms.html` | The terms of use as a web page, for the Terms and Conditions URL on fhir.epic.com. Rebuilt with every build. |
| `sw.js` | Offline support: keeps a copy of the app on the phone. Rebuilt with every build. |
| `src/App.jsx` | The app's source code. |
| `src/main.jsx`, `src/storage.js` | Starts the app and saves data in the browser. |
| `build.mjs` | Rebuilds `index.html` from the source. |

## Publish it with GitHub Pages

1. Create a new repository on github.com, for example `fabry-tracker`.
2. Choose **Add file → Upload files**, drag in every file and folder from this package, and choose **Commit changes**.
3. Open **Settings → Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**, the branch to
   **main**, and the folder to **/ (root)**. Choose **Save**.
4. After a minute or two the page shows your link, for example `https://your-username.github.io/fabry-tracker/`.

Upload `index.html`, `sw.js`, `manifest.webmanifest` and the four icon images together: the app runs from `index.html`
alone, but installing to the home screen and working offline need the other three. The remaining files let you or a
developer change the app later.

To share a link that opens in European units for new patients, add `?region=eu`, for example
`https://your-username.github.io/fabry-tracker/?region=eu`.

## After publishing, check the live sections

The Learn tab loads trials straight from ClinicalTrials.gov and articles from PubMed. Open the Learn tab on the
published site and confirm both lists appear. If either one shows "couldn't be loaded right now", the links under
it still take patients to the full list on ClinicalTrials.gov or PubMed, and everything else in the app works normally.

## Where patient data is kept

Everything a patient enters is saved only in their own browser on their own device. Nothing is sent to you, to
GitHub or to anyone else. The Learn tab sends only the chosen topic when it searches.

- Clearing the browser's data erases the record, so patients should use **Profile → Export backup** now and then.
- A different browser or device starts empty. Patients can move their record with **Export backup** and **Restore from a backup**.
- The page includes a content security policy that only allows it to contact ClinicalTrials.gov, PubMed and
  Google Fonts.

## 19 more kidney conditions, beta only (December 2026, iPhone build 47, Android versionCode 336)

- Added to the beta build only, each marked "Not released: beta testing only", the same way IgA nephropathy is
  (inside the `BETA` lists in `src/conditions.js`, with `released: false`). None of it is in the released app:
  IgG4-related disease, Dent disease, ADPKD, ARPKD, C3 glomerulonephritis (C3 glomerulopathy), C1q nephropathy,
  fibrillary glomerulonephritis, atypical hemolytic uremic syndrome (aHUS), cystinuria, nephrogenic diabetes insipidus,
  ADTKD-MUC1, ADTKD-REN, membranoproliferative glomerulonephritis (MPGN), branchio-oto-renal syndrome,
  Townes-Brocks syndrome, nail-patella syndrome, Lowe syndrome, MYH9-related disease and Barakat (HDR) syndrome.
- The released ADTKD condition is unchanged. ADTKD-MUC1 and ADTKD-REN are separate beta entries with their own
  tracking (REN adds hemoglobin, potassium, sodium, uric acid, fludrocortisone and anemia medicine).
- New beta-only tests: complement C3 and C4, IgG4, LDH, haptoglobin, total kidney volume, urine cystine, urine pH and
  urine osmolality (with value checks in `src/valueChecks.js`). New beta-only event: bleeding episode. New beta-only
  treatments: inebilizumab, tolvaptan, pegcetacoplan, eculizumab, tiopronin, penicillamine, indomethacin,
  fludrocortisone, eltrombopag, rituximab, azathioprine, tacrolimus or cyclosporine, anemia medicine, calcium supplement.
- A profile box can now be plain text (`kind: "text"`, used by aHUS for "Gene variant or antibody found"). Short
  names that begin with a lower-case letter then a capital (aHUS) keep their spelling at the start of a sentence.
- Nothing saved changes: every field is new and optional. 262 new strings in all 15 languages. Rebuilt beta, iPhone
  and Android files.

## "Start dates only" under Graph options (December 2026, iPhone build 46, Android versionCode 335)

- "Treatment dates shown on this graph" has a third choice: "Show start dates only (dose changes are not shown)".
  It marks only the day each treatment started: no dose changes and no stop dates. Saved for that graph as
  `chartMeds[chartId].startOnly` (a new optional field). "Reset graph to default" and "Show all treatments" turn it off.
- 2 new strings in all 15 languages. Rebuilt beta, iPhone and Android files.

## Treatment labels above the graph (December 2026, iPhone build 45, Android versionCode 334)

- Treatment names on a graph used to be written over the results, and could run into each other. They now sit in a
  band of their own above the graph (`layoutMarks` in `src/App.jsx`), each on its own row where needed, and each
  treatment's vertical line runs up out of the graph to meet its label. Nothing is written over the results.
- The card grows by one row (13 points) for each row of labels, up to 6 rows. In the wide view, which has a fixed
  height, the graph gives up the room instead. Labels past the last row show only their line (as before); "Graph
  options" can hide treatments.
- A label sits to the right of its line, or to the left when there is no room to the right on any row.
- Line graphs and bar graphs (events) both use it. No new wording.

## How often a medicine is taken, and the total dose for the day (December 2026, iPhone build 44, Android versionCode 333)

- **"How often? (optional)"** is a new choice under every dose box on the Treatments tab: when a treatment is added,
  when its dose is changed, and when either is corrected. The choices (`FREQS` in `src/dose.js`) run from once a day
  to 6 times a day, plus every other day, once a week, every 2 weeks, once a month and as needed.
- It is saved next to the dose text: `startFreq` on the treatment and `freq` on each dose change (new optional
  fields; nothing saved before is changed).
- **A change in how often is a dose change.** In "Log a dose change", "How often" starts at what it is now; choosing
  another and leaving the dose box empty saves a dose change with the same dose.
- **Graphs show the total for the whole day** (`dayDose` in `src/dose.js`): 100 mg twice a day shows as
  "200 mg/day", and after a change to 3 times a day, "300 mg/day". This is used for the treatment marks, the box shown
  when a point is tapped, the treatment list above the charts and the spoken summaries. A note under the charts and
  under "How often?" explains it.
- Doses typed before this ("10 mg daily", "3.125 mg twice daily", "500 mg every 6 hours") are read the same way, so
  they show as "10 mg/day", "6.25 mg/day" and "2000 mg/day". When there is no clear daily total (weekly or as-needed
  medicines, infusions, more than one amount, or no unit like mg), the dose is shown as typed.
- The Treatments list and the spreadsheet export keep the dose as entered, with how often after it.
- Tests: `node test/dose.test.mjs`. 26 new strings in all 15 languages. Rebuilt beta, iPhone and Android files.

## Blood pressure medicine classes under Treatments (December 2026, iPhone build 43, Android versionCode 332)

- **Every condition** now offers a "Blood pressure medicines" group under Treatments (`BP_MEDS` in
  `src/conditions.js`): ACE inhibitor, angiotensin receptor blocker, calcium channel blocker, beta blocker, alpha-1
  blocker, diuretic, mineralocorticoid blocker, central alpha-2 agonist and vasodilator.
- Choosing a class shows a "Which one? (optional)" list of examples (`examples` on the medicine), with "Other (type
  the name)". The one picked is saved as the treatment's name (`customName`), the same way a statin's is, and shows
  as "Beta blocker: Metoprolol" in the list and "Metoprolol" on the graph.
- All of them are marked on the Blood pressure graph. ACE inhibitors and ARBs are also still marked on eGFR, UACR and
  UPCR. Diuretics and mineralocorticoid blockers keep the ids they had as IgA nephropathy medicines.
- **SGLT2 inhibitors (dapagliflozin, empagliflozin) are no longer marked on the Blood pressure graph**, only on eGFR,
  UACR and UPCR. Saved treatments are not changed; only where they are drawn.
- 16 new strings in all 15 languages. Rebuilt beta, iPhone and Android files.

## Diastolic blood pressure on the Blood pressure graph (December 2026, iPhone build 42, Android versionCode 331)

- **Every condition** now has both blood pressure numbers in Vitals: the top number (systolic, `sbp`) and the bottom
  number (diastolic, `dbp`). Both are separate fields under Add, as before for the trackers that already had `dbp`.
  Apple Health brings in the bottom number for every condition now too.
- **One Blood pressure graph** on Trends draws both numbers (`BloodPressureChart`): the top number as a dark line with
  solid dots, the bottom number in the condition's accent color with open dots, so the two can be told apart without
  color. The latest reading shows as 120/80. Dashed lines at 90 and 130 (top) and 80 (bottom).
- **Graph options** has "Show the bottom number (diastolic)". Unticking it is saved in the record as
  `chartMeds.sbp.noDbp` (a new optional field; nothing saved is changed or removed). Reset graph to default turns it
  back on.
- The graph's table (View table or add results) lists both numbers for each date; either can be left empty.
- Treatments linked to either number are marked on the one graph. There is no separate Diastolic graph any more; its
  results are all on the Blood pressure graph.
- 11 new strings in all 15 languages. Rebuilt beta, iPhone and Android files.

## Tour, PDF export, AI questions and Reviewed items (December 2026, iPhone build 14, Android versionCode 330)

- **Tour:** four new steps on the Data tab: importing a PDF lab report, Epic MyChart (left out where the Data tab
  doesn't offer Epic, with European units), Apple Health vital signs and Apple Health Records (both iPhone app only).
- **Charts PDF in the phone apps:** saved and opened straight away, with a Share button.
  - iPhone: `FileExportPlugin` in `SceneDelegate.swift` saves it in the app's Documents folder, which the Files app shows
    as On My iPhone > My RDT (`UIFileSharingEnabled` and `LSSupportsOpeningDocumentsInPlace` in `Info.plist`), then
    opens Apple's preview (QuickLook). If the plugin isn't there, the old share sheet is used.
  - Android: `Exporter.saveAndOpenBase64` in `MainActivity` saves it in Downloads and opens the phone's PDF viewer
    (or the share list if there is none).
  - The Data tab then says where the file is and how to find it later, with an Open the PDF button.
- **Analyze with AI questions:** "How am I doing?" removed; "What questions should I ask my doctor at my next visit?";
  "Can you explain my kidney function in plain and simple language?" only for conditions with a Kidney chart group
  (not Gaucher, Pompe or MPS).
- **Reviewed trials and articles stay reviewed:**
  - iPhone: iOS writes the page's storage to disk a moment after a save, so closing the app right after a change could
    bring back the older record; the app's permanent copy (Capacitor Preferences) was then overwritten with it. Every
    save now carries a time stamp in both copies (`__rdt_t__:<key>`), and the newer copy wins when the app opens.
  - Reviewed articles: `reviewed.pubIds` (new, additive) keeps every reviewed PubMed number; `reviewed.pubs` still keeps
    the titles of the newest 300 for "Show reviewed articles". Before, an article dropped out after 300 and came back.

## Importing records (beta, December 2026)

The first setup now has a second step, **Add your records**, and the same page opens any time from **Import records**
on the Add tab and in Profile. Results can come from three places, and all of them end at one review page:

- **PDF lab reports, read on the phone.** The patient chooses one or more PDF files. The app opens them in its own
  memory with pdf.js (Mozilla, Apache 2.0, kept in `src/vendor/pdfjs` and built into `index.html`, which is why that file
  grew by about 1.8 MB). Nothing is uploaded. `src/pdfText.js` reads each page's text; `src/labText.js` finds the tests
  this person's condition charts by name ("Creatinine 1.18 mg/dL"), converts units with the same rules as the health
  record connection (`src/labRules.js`), and takes the date from the result's line or the nearest "Collected" date. It
  also reads tables with dates across the top or down the side. It leaves out look-alikes (urine creatinine, eGFR,
  ratios, vitamin D 1,25) and results with no number ("<6").
- **Epic MyChart** and **Apple Health**, as before, except that what they find is no longer saved directly.
- **Medicines are never imported.** After a first import the app asks the patient to add them on the Treatments tab.

**The review page** (`ImportReview` in `src/App.jsx`, rules in `src/importPlan.js`):

- Nothing is saved until the patient chooses **Add results**. Each result shows where it came from (health system,
  Apple Health, or file name and page), and that source is saved with it (`from` and `src` on the entry).
- Left out without asking: results the record already has (same health record id, or same test, date and value), and
  the same result found twice in one import. When two sources have it, the health record's copy is kept.
- **Please check these:** a result within two days and about 3% of one typed by hand (1.2 typed, 1.18 reported) gets
  three choices: Use the new one, Keep mine, Keep both. Results where the unit or date had to be assumed, or the number
  is outside the usual span, are listed one by one with the line they were read from; unusual numbers start unticked.
- Choosing a PDF again says "You already imported this file" (the app keeps a short fingerprint of the file, not its
  name or contents, in `importedFiles`).
- **Automatic updates** (iPhone app) no longer add results by themselves. New ones wait behind a notice on Trends
  ("New results from your health record"); ones the record already has are skipped silently.

**What this version can't do yet:**

- **Scanned pages** (pictures of paper, faxes) have no text to read. They are counted and reported per file. Reading
  them needs the phone's own text recognition (Apple Vision, Google ML Kit), which is native code for each app.
- Lab results from **Apple Health Records**, and opening a PDF from the phone's Share menu, also need native code.
- **Android** picks one PDF at a time (the app's file picker hands back a single file).
- On the **website** only, signing in to MyChart reloads the page, so PDF results not yet added are lost. In the phone
  apps the sign-in opens over the page and nothing is lost.
- PDFs in right-to-left languages, and Chinese or Japanese PDFs that rely on fonts not stored in the file, may not read.

Tests: `node test/labText.test.mjs` and `node test/importPlan.test.mjs`. The new text is in all 15 languages.

## Health Records lab results (iPhone app, December 2026, not yet built in Xcode)

Where Apple offers Health Records, **Connect Health Records** (on the import page, in Profile and in Settings) reads the
lab results and vital signs a hospital has sent to the iPhone's Health app. It is asked for separately from the Apple
Health measurements, and what it finds goes to the same review page as every other import.

- `HealthDataPlugin` in `SceneDelegate.swift` has three new calls: `recordsAvailable`, `recordsConnect`, `recordsRead`.
  Each record is passed to the page as the hospital wrote it (FHIR), and the page picks out tests with the same rules
  as the MyChart connection (`mapObservations`, `mapVitals`). A result MyChart already brought in has the same id, so
  it is not added twice.
- `App.entitlements` asks for `health-records`; `Info.plist` and every language's `InfoPlist.strings` have
  `NSHealthClinicalHealthRecordsShareUsageDescription`. The button is hidden where Health Records isn't available.
- The Swift was written without a compiler. Build it in Xcode and try it (the Simulator's Health app has sample
  accounts). The iPhone and watch build number is 8.
- For App Review: say in the review notes and the privacy policy that the app reads Health Records (read only, kept on
  the phone, never used for advertising).

The iPhone folders (`ios-app/www`, `ios-app/ios/App/App/public`) and `android-src.zip` now hold this build of the page,
including record importing. The website's own `index.html` is unchanged.

## Folded empty charts and export choices (beta, December 2026)

- **Charts with no results are one line** on Trends (the chart's name, "No results yet"), so a new record isn't a long
  page of empty boxes. Tapping the line opens the chart; "Hide until it has results" folds it again. A chart opens by
  itself as soon as it has a result. Which empty charts were opened is kept with the other display choices on the
  phone (`openEmpty`, beside `collapsed`). Folded charts are left out of the charts PDF.
- **Spreadsheet exports ask what to include** (both the care-team CSV and the AI CSV): Everything; Only what is new
  since my last export; A date range. The box shows how many items the choice holds before anything is downloaded.
  - "New since my last export" keeps items dated since that export, and also items added since then with an older
    date (an old result typed or imported afterward). The time an item was added is read from its id (`madeAt`).
    Each kind of spreadsheet remembers its own last export (`fabry-tracker-last-export`: times only).
  - With a period, treatments being taken at any time in it are still listed, and the file says it is only part of
    the record.
  - **The backup (JSON) always holds the whole record.** A partial backup would lose the rest when restored.

## Apple Watch app (3.29)

- **What it does:** the Quick Log on the wrist (the 1-to-10 scores and one-tap events of the disease chosen in the
  profile), plus "Say a lab result" and "Say a medicine change" by voice. The phone sends the watch its buttons, already
  translated, so the watch always matches the profile's disease and language.
- **How data moves:** directly from the watch to the iPhone over Apple's WatchConnectivity (`transferUserInfo`), never
  through a server. On the phone, `WatchLink` in `SceneDelegate.swift` keeps arrivals in `watch-pending.json` in the app's
  own storage until the app is opened and unlocked; then `src/App.jsx` adds taps to the record (toast with Undo) and
  deletes them from that file. The watch keeps only its button setup; what was logged is held in memory only.
- **Voice entries are always checked before saving.** `src/voice.js` reads the words ("creatinine 1.4", "started Lyrica
  75 mg twice a day", "Fabrazyme dose now 1.2 mg/kg", "stopped gabapentin") and the "From your Apple Watch" dialog shows
  what it understood, with a date for each, before anything goes into the record. Anything not understood is shown too.
  Units said aloud are converted ("124 micromoles per liter"); if none is heard, the patient's usual unit is shown and
  flagged.
- **Watch app source:** `ios-app/ios/App/watch-app-source/` (three SwiftUI files). The watch target is added once in Xcode;
  see the README in that folder.

## Keeping patients' data through app updates (3.29)

An update replaces the app's code, never the saved record. The record lives in the phone's storage for this app
(keys starting `fabry-tracker-`), which updates don't touch. Tested: records made by 3.24, 3.27 and 3.28 open unchanged
in 3.29. Rules that keep it that way:

- **Never change** the iPhone bundle ID or Android application ID (`com.myrarediseasetracker.app`), the storage key
  names, or the website's address. Each of these is where the data is found.
- **Android signing:** an update only installs over a copy signed with the same key. Test .apk files (test key) and
  Google Play installs (Play key) can't update each other: a tester moving to the Play version must export a backup
  first, uninstall, install, then restore.
- **Only add fields** to the record; never rename or remove one without code that converts old records on load
  (`readPersonRecord` fills in anything missing).
- **Safety net:** if something is saved but can't be opened, the app keeps a copy (`fabry-tracker-rescue-<date>-<key>`),
  shows "Your saved record couldn't be opened", and doesn't save over the original unless the patient chooses to start
  again. On iPhone the app also waits for its permanent copy (Capacitor Preferences) to be put back before it starts.
- Deleting the app deletes its data (on Android, backups are off by design). The in-app backup file is the way to move
  to a new phone.

## Accessibility and Face ID in the apps (3.28)

- **Face ID / fingerprint in the phone apps.** The iPhone app keeps a random secret in the Keychain, in an item that
  only opens after Face ID or Touch ID (BiometricVault plugin in `ios-app/ios/App/App/SceneDelegate.swift`;
  NSFaceIDUsageDescription in Info.plist). The Android app keeps it locked by an Android Keystore key that needs a strong
  fingerprint or face check (BioBridge in MainActivity, USE_BIOMETRIC permission). That secret locks a copy of the record
  key, exactly like the website's passkey version, and never leaves the phone. `src/native.js` and `src/vault.js` choose
  the phone's own check inside the apps and passkeys on the website.
- **Spoken chart summaries.** Every chart is read by VoiceOver and TalkBack as a short summary (number of results and
  dates, latest value, change since the first result, highest and lowest, reference lines and medicine changes). A
  Summary button under each chart shows it and can read it aloud with the phone's own voice.
- **Easier to see (Settings).** Text size (Standard, Large, Largest; charts too) and High contrast (darker text,
  stronger lines, thicker chart lines, clear focus outlines). Kept on the device only.
- **Apple Health (iPhone app only, read only).** Settings and Profile offer "Connect Apple Health" next to the health
  record connection. Only when the patient chooses it, the app reads blood pressure, resting heart rate, weight and
  height (one average per day, last 2 years) and adds the days that don't already have that result. HealthDataPlugin
  in SceneDelegate.swift; HealthKit entitlement in `ios-app/ios/App/App/App.entitlements`; NSHealthShareUsageDescription
  in Info.plist. Nothing is written to Apple Health and nothing leaves the phone.
- **Other:** buttons are at least 44 points tall; logging confirmations are announced to screen readers, stay up for
  8 seconds and give a short buzz on Android; the Android app follows the phone's font size; the journal mentions
  speaking entries with the keyboard microphone.

## New logo (3.27)

- The zebra ribbon logo replaces the blue ribbon: on the welcome screen (src/App.jsx LOGO_FULL, background made
  transparent), in the top bar (LOGO_EMBLEM), as the browser tab icon (build.mjs) and as the home-screen icons
  (icon-*.png, apple-touch-icon.png, icons/). logo.png is the original artwork.

## Information buttons (3.27)

- Every lab, scan and score, in every condition, has an "i" button on its Trends chart and next to its box on the Add page.
  It opens a bubble that says what the test is, where to find the value (for example, the echocardiogram report for
  septum thickness, the pulmonary function test report for FVC, the abdominal CT report for abdominal imaging), and
  whether higher or lower is generally better.
- The 6-minute walk and 10-stair climb bubbles explain step by step how to do and time the test.
- The wording lives in src/labInfo.js; a condition can override it (for example, phosphate in XLH).
- The tour has two new steps: the "i" buttons and Thoughts, Journal, Imagination.
- All new text is translated into the 7 other languages.

## New name and logo (3.26)

The app is now **My Rare Disease Tracker**, in every language. The sign-in, setup and launch screens use the logo's
ribbon and colors (blue to teal on near-black), dark mode uses the logo's navy-black, and the phone icons are made from
the logo. Each condition's pages keep their own color. Saved records are untouched: the storage names didn't change.

## Clinical trial alerts (new in 3.25)

Each person can add a country (and, if they like, a city and state or their phone's location) under **Profile →
Clinical trial alerts**, or on the first setup screen. Every two weeks, the next time the app is opened, it downloads the
list of trials that are enrolling for that person's condition from ClinicalTrials.gov. Only the condition is sent. The
phone itself keeps the trials with a site in the person's country, finds the closest site, and shows new trials in a
banner on Trends and in **Learn → Trials enrolling near you**, with the trial's name, its ClinicalTrials.gov link and the
site's (or study's) contact. Alerts can be silenced in Profile or on the Learn tab. No country means no alerts. The
country, city and location are saved in the encrypted record, are included in backups, and are left out of copies shared
with family.

"Use my phone's location" needs the phone's permission (added with build 55): `NSLocationWhenInUseUsageDescription` in
the iPhone app's Info.plist (translated in each `InfoPlist.strings`), and `ACCESS_COARSE_LOCATION` plus
`onGeolocationPermissionsShowPrompt` in the Android app's MainActivity. The phone asks the person when they tap the
button. The location is rounded to about a kilometre, used only on the phone, and never sent anywhere.

The web app can only check while it's open. A future App Store version could check in the background.

## Thoughts, Journal, Imagination (new in 3.25)

A journal tab (between Learn and Profile), also opened from the launch screen and from a button under the quick log.
Each entry is saved with its date and time and can hold text and up to six pictures (shrunk on the phone to save
space). The first time it opens it explains what it's for. Entries live in the person's encrypted record, are included in
backups and are left out of copies shared with family. Phones keep about 5 MB per site, so the app stops adding pictures
before the record gets too large.

The new screens are in English only for now: their text isn't in `lang/*.json` yet.

## Changing the app

The developers, app name and version are in the `APP_INFO` block near the top of `src/App.jsx`. After
editing any file in `src/`, rebuild `index.html`:

```bash
npm install
npm run build
```

Then upload the new `index.html`.

## On a phone

Fabry Tracker is laid out as a phone app: a bottom tab bar within thumb reach, a top bar that stays in place, and
room for notches and home indicators. Patients can install it from **Settings → Add to your home screen**:

- **Android (Chrome):** an **Install Fabry Tracker** button appears in Settings.
- **iPhone (Safari):** Share → **Add to Home Screen**. On iPhone, the installed app keeps its own copy of the record,
  separate from Safari, so patients should export a backup in Safari first and restore it in the installed app.
  Installing is worth it: Safari can clear data from websites that haven't been opened for a while, but it doesn't
  do that to installed apps.

After the first visit the app opens without an internet connection. Only the Learn tab's live lists need one.

## Connecting a patient's Epic MyChart

Patients open **Settings → Connect your health record** (also on the Profile tab). A walkthrough explains what
connecting means, lets them choose their health system, tells them what to expect on the MyChart page, then signs
them in. After MyChart, they come back to a review screen and choose whether to add what was found.

How it works (SMART on FHIR, standalone patient launch):

- Sign-in uses PKCE and a random state check. The patient signs in on their health system's own page.
- The app asks for read-only access to the patient's details and lab results, downloads them straight to the phone,
  and never saves the access token. Each connection ends when the patient finishes.
- Labs are matched by LOINC code (lyso-Gb3 and Gb3 by name) and converted to the app's units. Results that aren't
  final or use unknown units are left out. Connecting again never adds the same result twice.
- Imported results are marked "From your health record" in the results list and the CSV export.
- It's offered in the United States only. The Europe setting hides it.

**To switch it on:** put the client ID from fhir.epic.com in `EPIC.clientId` near the connection code in `App.jsx`,
rebuild, and upload `index.html` and `sw.js`. Until then patients can read the steps, but the sign-in button explains
that the connection isn't switched on yet. For testing without rebuilding, a developer can set the browser's
localStorage key `fabry-tracker-dev-client-id` to the client ID.

**Health systems:** the picker lists `HEALTH_SYSTEMS` in `App.jsx`. It starts with Epic's test system. Add production
systems from Epic's published list of patient-access FHIR endpoints; the build automatically allows the page to
contact each one.

**Register with Epic using the app's exact address** (for example `https://yourname.github.io/fabry-tracker/`) as
both the redirect URI and the endpoint URI.

## Account, login, recovery code and Face ID (versions 3.4 to 3.6)

- Each phone has one account, kept only on that phone. The first time, the order is: create a username and password,
  save the recovery code, accept the terms of use, create the profile, then the tour. After that, users just log in.
- The health records (`fabry-tracker-v1`, `fabry-tracker-people`, `fabry-tracker-person-*`) are encrypted with AES-GCM
  using a random record key. That key is stored twice, each copy locked with a key made (PBKDF2-SHA256, 310,000 rounds)
  from the password or from the recovery code. Neither the password nor the code is stored. Settings such as appearance
  and region stay unencrypted. The code is in `src/vault.js` and `src/storage.js`.
- **I forgot my password:** the user enters their recovery code and chooses a new password; the record is unchanged.
  The code is shown once at sign-up with **Email it to myself** (opens the user's own email app with the code filled
  in; nothing goes through a server) and **Copy code**. Settings has **New recovery code** (needs the password; the old
  code stops working). If both are lost, **Erase and start over** is the last resort; a backup file can then be restored.
- Accounts made by version 3.4 are upgraded at their next login and shown their first recovery code.
- **Face ID / fingerprint (3.6):** Settings → **Turn on Face ID** (Android: "fingerprint or face unlock"). It makes a
  passkey on the phone (WebAuthn) and uses its PRF extension: after Face ID, the phone returns a secret that locks a third
  copy of the record key, so the record stays encrypted and nothing is sent anywhere. The login screen then shows
  **Log in with Face ID**; the password always works too. Needs iOS 18 or newer on iPhone, or a recent Chrome on
  Android. Phones that can't do it aren't offered it, or are told so. Changing the password doesn't turn it off.
- The app asks for the password every time it opens and locks itself after 10 minutes in the background
  (`AUTO_LOCK_MINUTES`). Five wrong passwords or recovery codes in a row mean a 30-second wait. Settings has
  **Log out**, **Change password** and **New recovery code**.
- Terms of use version 6 explains the account, password, recovery code and Face ID.

## Security additions (version 3.7)

- **Password rules** (`src/passwords.js`): at least 8 characters; refuses numbers only (like dates), simple patterns,
  the username, and common passwords or guessable words with numbers added (including "Fabry2026" and the condition
  names). A strength meter shows under every new password: account, change password, reset, backups and shared copies.
- **Locked backups:** Export backup asks for a backup password by default (AES-GCM, the same format as locked shared
  copies). Unlocking is optional, with a warning. Spreadsheets (CSV) can't be locked, so a warning comes first. Profile
  shows the last backup date (`fabry-tracker-last-backup`, dates only).
- **Backup reminder:** a "Keep your record safe" card on Trends once a record has 5 or more items and no backup in 60
  days; "Not now" puts it off for 30 days. On iPhone (not installed) it also suggests adding the app to the home screen.
- **Keep the data:** after login the app asks the browser to store the record persistently (`navigator.storage.persist`).
- **security.txt:** `build.mjs` writes `.well-known/security.txt` with the Contact us address and a one-year expiry.
  Rebuild at least once a year so it doesn't expire.
- **Dependencies:** `package-lock.json` pins the exact versions. Turn on Dependabot alerts in the repository's
  Settings, under Advanced Security, so GitHub warns about known problems in React, esbuild or Tailwind.

The Profile tab's family testing list is replaced by a short explanation of how the condition is inherited.

## Security review (version 3.24)

A review of the 3.23 beta (static reading of the code and live attack tests, `test_pentest.py`) found no way to read a
patient's record from outside the device. These hardening fixes were made:
- The app refuses to show inside another site's frame (clickjacking), since GitHub Pages can't send a
  `X-Frame-Options` header.
- CSV export neutralizes text that a spreadsheet would run as a formula (cells starting with `=`, `+`, `@`, a tab or a
  return; negative numbers are left alone).
- Backup and shared files: ids must be plain letters and digits, text fields are capped, files over 25 MB or with more
  than 20,000 results are refused, so a damaged or hostile file can't fill the phone's storage.
- A damaged language file (non-strings in the array) no longer breaks the page; such items are ignored.
- Recovery codes draw each character evenly (rejection sampling), removing a slight bias.

Already in place and verified: AES-GCM with a random record key wrapped by PBKDF2-SHA256 (310,000 rounds) from the
password and from the recovery code; nothing health-related in clear storage; CSP with script hashes only; no external
scripts; `no-referrer`; `noopener` on every outbound link; PKCE and `state` on the MyChart sign-in, with the token
never following a link to another server; weakened key-derivation settings in storage simply fail to open the record.
Known limits: the login try limit is on the device only (the real protection is the key derivation); the app locks
after 10 minutes in the background, not while it stays on screen.

## Fabry additions (versions 3.3 and 3.5)

- **Antibodies (3.9):** under "Fabry specific", an anti-drug antibody (ADA) titer chart and a neutralizing antibodies
  Yes/No chart. Titers are typed like 1/100 (1:100 or 100 also work), saved as the number after "1/", and charted on a
  log scale. Fabry therapies (enzyme replacement) are marked on both charts.
- **Palpitations (3.5):** a button in the daily quick log (one entry per day), charted as "Days with palpitations"
  under Heart.
- **Swelling (edema):** Mild / Moderate / Severe buttons in the quick log, one entry per day (a new tap replaces
  today's), with a "Swelling (edema) days" chart by month.
- **Linzess (linaclotide)** under "Stomach and bowel" treatments, marked on the stomach episode chart.
- **Heart:** Cardiac MRI T1 mapping (native T1, ms) and late gadolinium enhancement (Yes/No by scan date, shown as
  dots on a No/Yes axis). Fabry therapies are marked on both.

## App reviews

**Settings → Rate the app** (and **Rate the app** at the bottom of Learn) lets people give 1 to 5 stars and an optional
comment. Reviews are anonymous; only the stars, the comment and the app version are sent.

They go to a Google Form owned by rarediseasetracker@gmail.com, which collects them in a Google Sheet with a summary
(average stars, a bar chart and every comment). To connect it, put the form's ID and the three question numbers in
`APP_INFO.reviews` in `src/App.jsx`, taken from the form's pre-filled link:
`https://docs.google.com/forms/d/e/<formId>/viewform?usp=pp_url&entry.<rating>=5&entry.<comment>=x&entry.<version>=x`.
Until then, **Send review** opens an email to customerservice@myrarediseasetracker.com with the review filled in.

The app asks "Tell us what you think of the My Rare Disease Tracker." a week after first use, then every 6 weeks
(after a review or "Not now"), never during the terms, setup, tour or Epic sign-in. "Don't ask again" stops it.
The timings are `REVIEW_FIRST_DAYS` and `REVIEW_EVERY_DAYS` in `src/App.jsx`.

## Correcting and deleting (version 3.2)

- Every trend chart has **View table**: a list of date and value, newest first. The pencil corrects a value (or its
  date) and the trash can deletes it. Deleting asks "Are you sure you would like to delete this result?"; **No** goes back
  to the table. Deleting one value leaves the other results from that visit alone, and a new date moves only that value.
- The eGFR table lists creatinine (and height), so correcting the creatinine recalculates eGFR.
- Treatments and dose changes have **Edit**. Every delete in the app asks first and can be undone for a few seconds.
- **Remove sample data** (on Trends while the sample shows, and in Profile) removes only the sample and puts back the
  record from before it was loaded, plus anything entered while it was showing.
- A new profile starts empty (3.20): no results, treatments or symptoms. **Load sample data** adds sample results and
  treatments; **Remove sample data** removes all of them, including sample data saved by older versions.

## Alport hearing (versions 3.9 and 3.10)

A "Hearing (audiology)" group for Alport syndrome, focused on high frequencies, where Alport hearing loss usually
starts. The Add tab has a left/right grid for 4000 and 8000 Hz in dB HL (fields `hlL4000`, `hlL8000`, `hlR4000`,
`hlR8000`). Three charts, drawn like an audiogram with 0 dB at the top and a dashed line at 25 dB: the high-frequency
average (mean of 4000 and 8000 Hz) for each ear, and one chart per ear for 4000 and 8000 Hz. Left ear is blue and right
ear red, as on audiograms. One "Hearing tests" table corrects or deletes a whole test. The CSV includes each frequency
and the average.

Pain and fatigue (the quick-log scores and the "How you feel" chart) are left out for Alport syndrome and ADTKD (3.10).
A condition with nothing to quick-log has no quick log box, and the tour skips that step.

## Pompe additions (version 3.11)

- **Quick log:** shortness of breath from 1 to 10 (`scores` in the condition, saved as `sob`) and a daily morning
  headache Yes/No (event group `headache`, one answer per day).
- **Pompe specific:** anti-rhGAA antibody titer, typed like 1/100 and charted on a log scale.
- **Breathing:** FEV1 (% predicted), shortness of breath and morning headaches added next to FVC.
- **Heart (cardiac):** septum thickness (IVS) and LV mass index.
- Pompe enzyme replacement is marked on the antibody, breathing and heart charts; breathing support (like BiPAP) on the
  breathing charts.

## Alport and Gaucher additions (version 3.12)

- **Alport, Learn:** About Alport syndrome explains the X-linked, autosomal recessive and autosomal dominant forms.
- **Alport, Profile:** the inheritance card asks which type the diagnosis is before showing any inheritance pattern
  (`askTypeForInheritance`); the choice is saved as the profile's type and can be changed. The gene line matches the
  type (`geneByMode`).
- **Gaucher specific:** TRAP, ACE and CCL18 added next to lyso-Gb1 and chitotriosidase.
- **Hematology** (was "Blood counts"): PT, PTT and INR added to hemoglobin and platelets.
- **Bones:** DEXA lowest T-score (line at −2.5) and lowest Z-score (line at −2.0); negative values are allowed
  (metric `min`).

## Alström additions (version 3.13)

- **Liver:** AST and GGT next to ALT. **Heart:** LVEDD (mm) and LV mass index next to ejection fraction.
- **Hearing (audiology):** the same 4000 and 8000 Hz hearing section as Alport.
- **Breathing:** FVC and FEV1. **Thyroid:** TSH, free T4 and free T3 (free T3 in pg/mL, pmol/L in Europe).
- **Blood sugar and weight:** height and BMI. BMI is calculated from each weight with the height from the same date
  or the closest earlier one (`bmiPoints`); its table corrects the weight and height.

## Cystinosis additions (version 3.14)

- **Quick log:** light sensitivity (photophobia) Yes/No, one answer per day; tooth pain and bleeding gums, each once
  per day (event group option `perTypeDaily`).
- **Liver:** ALT, AST, GGT and alkaline phosphatase.
- **Vision:** ophthalmology appointment Yes/No (`eyeVisit`) with free-text recommendations (`eyeNotes`, metric kind
  `text`, up to 2000 characters), shown as a list of visits; plus the photophobia chart. Eye drops are marked on it.
- **Mouth and teeth:** monthly chart of tooth pain and bleeding gums.

## Primary hyperoxaluria additions (version 3.15)

- **Oxalate:** 24-hour urine volume (mL/day).
- **Kidney stones:** a procedures log (PCNL, ureteroscopy, shock wave lithotripsy, stent, nephrostomy, surgery, other),
  with the side and free-text notes (metric kinds `choice` and `text`), shown under the stone chart.
- Fix: restoring a backup or opening a shared copy now keeps free-text and choice fields (such as eye visit
  recommendations); 3.14 dropped them on import.

## Conditions (version 3)

Each profile tracks one condition, chosen on the first setup page (or when adding a family member) and changeable in
Profile. The condition decides the chart groups, the Add tab, the treatments list, the quick-log event buttons, the
Learn tab (about, trials, research, support organizations), the family testing notes, the sample data and the page color.

| Condition | Page color | Inheritance notes |
| --- | --- | --- |
| Fabry disease | Teal | X-linked |
| Cystinosis | Green (Cystinosis Research Network ribbon) | Autosomal recessive |
| X-linked hypophosphatemia (XLH) | Amber | X-linked |
| Alport syndrome | Indigo | By type: X-linked, recessive or dominant |
| Bardet-Biedl syndrome | Magenta | Autosomal recessive |
| HNF1B-related disease (MODY5, 17q12) | Olive | Autosomal dominant |
| Primary hyperoxaluria | Brown | Autosomal recessive |
| ADTKD (MUC1, UMOD, REN) | Red | Autosomal dominant |
| Alström syndrome | Orange | Autosomal recessive |
| Gaucher disease | Slate | Autosomal recessive |
| Pompe disease | Ocean blue | Autosomal recessive |
| Mucopolysaccharidosis (MPS) | Purple (MPS Awareness Day) | Recessive; MPS II X-linked recessive |

Every condition has its own color (`palette` in `src/conditions.js`, colors in `PALETTES`, each checked for readable text
in light and dark mode). The first setup page is blue and changes color as soon as a condition is picked.

Cystinosis also tracks TSH and free T4 (marked with levothyroxine), free carnitine (levocarnitine) and copper (copper tablets).

**Adding a condition:** everything about a condition lives in `src/conditions.js`. Add any new tests to
`METRICS_EXTRA` (with U.S. units, decimals and the Europe conversion), new medicines to `MEDS_EXTRA` and their chart
groups to `MED_GROUPS_EXTRA`, then add an entry to `CONDITIONS`. New tests can be mapped for Epic import in `LAB_MAP`
in `App.jsx`. The clinical content is a draft for review by the clinical team.

Records saved before version 3 have no condition and open as Fabry. Storage keys still start with `fabry-tracker-`
so existing records carry over.

## Family (version 2)

Everything stays on the phone. There are no accounts and no server.

- **Several people on one phone:** Profile → Family → **Add a family member**. Each person has a separate record
  (the first person keeps the original `fabry-tracker-v1` storage key; others use `fabry-tracker-person-<id>`).
  With two or more people, a switcher appears in the top bar. Health record imports go to whoever is open.
- **Share with a family member:** **Make a copy to share** creates a file the patient sends themselves (Share sheet,
  message, email or AirDrop). It can be locked with a password (AES-GCM, key from PBKDF2-SHA256, 310,000 rounds).
  The recipient uses **Open a shared record**. Each record has an ID, so a newer copy of a record already on the phone
  offers to update it instead of adding a duplicate. Copies don't sync by themselves.
- **Family testing:** a list of relatives grouped like a family tree, with pedigree-style symbols, test status,
  X-linked inheritance notes and a summary count. **Start a record for** turns a relative into a person on the phone,
  with sex and GLA variant filled in.
- Backups include the family list, and **Restore from a backup** also opens password-locked files.

Terms of use version 2 (September 29, 2026) adds section 4, "Sharing a copy with family", so every user is asked to
accept the terms again.

## Terms of use

The first time anyone opens the app, before setup, they must read the terms of use, tick "I have read and agree",
and tap **Agree and continue**. The app records the version and the date and time of acceptance. Existing users see
it once on their next visit. Patients can reread the terms from **Settings** or the **Learn** tab.

The terms are a **draft for legal review**. The full text is in `docs/terms-of-use.md` and lives in the `TERMS` block of
`src/App.jsx`. After any change, raise `version` so every user is asked to accept the new terms.

## App tour

An 18-step guided tour (3.18 added "Type results in any unit" on the Add page and "Choose your language and units" in Settings) runs once, the first time a patient reaches the main screen (new and existing patients alike).
It highlights the quick log, the charts, the treatment lines, the Add and Treatments tabs, then opens the Learn page
(about the condition, patient support, clinical trials, research) and the Profile page (details, adding a family
member, sharing a copy, backups and export), then Settings, and ends with an offer to explore sample data. Steps with a
`tab` open that page first; closing the tour returns to Trends. Patients can skip it at any time and replay it from **Settings → Show the tour**. The steps are
`TOUR_STEPS` in `src/App.jsx`.

## Region and units (updated in 3.16)

Settings has a **United States / Other countries** choice (saved as `us` / `eu`). The first guess comes from the
phone's language setting (U.S. and U.S. territories get U.S. units, every other country metric and SI units), or a
`?region=` link, and patients confirm it on the setup screen.

- **United States:** pounds, inches and U.S. lab units (mg/dL, mg/g, ng/mL).
- **Other countries:** kilograms, centimeters and SI lab units (µmol/L, mmol/L, mg/mmol, pmol/L).

Every result on the Add tab that has more than one common unit has a unit menu next to it, set to the region's unit.
A value typed in another unit is converted to the chart's unit when it's saved, and the box shows what it will be
saved as ("Saved as 101 mg/dL on your charts"). Results are stored in one base unit per test (height in cm, everything
else mostly U.S. units), so switching regions never changes saved data and backups work in either region.

The units are defined in `src/App.jsx`: `EU_UNITS` (other countries' defaults, with their own threshold lines),
`US_UNITS` (U.S. defaults that differ from the base unit, like inches) and `ALT_UNITS` (other units a result can be
typed in, such as µkat/L for liver enzymes, g/g for urine protein, ng/mL for troponin, or cystine instead of
half-cystine for white cell cystine). Thresholds without a set value for a unit are converted from the base unit.

## Languages (versions 3.17 and 3.18)

The app can be used in English, Spanish, French, German (3.18), Italian (3.23), Portuguese (Brazil), Simplified Chinese and Arabic. The language menu
is on the account screens (top right), at the top of the terms page before the terms (3.21), on the Create Profile page
(3.21) and in Settings. The Face ID section in Settings and the Face ID login button are translated too (3.22), and the phone's language is used the first time when it's one
of these. Arabic turns the page right to left; charts, numbers and dates inside them stay left to right.

How it works (`src/i18n.js`):
- The app is written in English. With another language on, every text on screen (and aria-labels, placeholders and
  titles) is looked up in `lang/xx.json` and swapped in place. Missing strings stay in English.
- `lang/keys.json` holds the English strings; each language file is an array of translations in the same order. The
  files load from the app's own site (CSP `connect-src 'self'`) and the service worker keeps a copy for offline use.
  Nothing goes to a translation service.
- Text with numbers, dates, people's names or condition names is matched as a template ("Pain {0}/{1} logged for
  today"). Dates are formatted for the language and, like names, marked with invisible U+2068/U+2069 characters so they
  become placeholders. Elements marked `data-no-translate` (typed notes, recovery codes, organization names) are left
  alone.
- The terms of use show a note that the English version is the official one.
- If the language files end up directly in the app's folder instead of `lang/` (easy to do with GitHub's upload page), the app finds them there too (3.19).

Adding or changing text: new English text simply shows in English until it's added to the files. To refresh them,
collect the strings (the crawl scripts used are described in the 3.17 release notes), add the new English keys to
`lang/keys.json` and their translations at the same positions in each language file. Translations were made with AI
and should be checked by native speakers, ideally with medical knowledge, before wide release.

## Appearance

The gear at the top right opens Settings, where patients choose Light, Dark or Match device. Match device follows
the phone or computer's own setting. The choice is remembered.

## Medicines recognized by name

Typing a statin or SGLT2 inhibitor by generic or brand name files it under its class, with the dose kept, wherever
it's entered: as an "Other medicine," in the dose box of any non-Fabry class, or in records saved earlier.

- **Statins:** atorvastatin (Lipitor, Atorvaliq), rosuvastatin (Crestor, Ezallor), simvastatin (Zocor, FloLipid),
  pravastatin (Pravachol), lovastatin (Mevacor, Altoprev), fluvastatin (Lescol), pitavastatin (Livalo, Zypitamag),
  and the combinations Vytorin, Caduet and Roszet. They show on the LDL graph.
- **SGLT2 inhibitors:** dapagliflozin (Farxiga) and empagliflozin (Jardiance), and the combinations Xigduo, Qtern,
  Synjardy, Glyxambi and Trijardy. They show on the eGFR, UACR and UPCR graphs.

The list is `KNOWN_DRUGS` in `src/App.jsx`. Fabry therapies and clinical trial drugs are never reclassified.

## Medical calculations

- **eGFR, 18 and older:** CKD-EPI 2021, race-free.
- **eGFR, under 18:** bedside Schwartz, 0.413 × height (cm) ÷ creatinine (mg/dL). Height is required.
- Creatinine in µmol/L is converted at 88.4 µmol/L per mg/dL.
- The yearly eGFR change is a least-squares slope, shown once there are 3 or more results spanning at least a year.

Fabry Tracker helps patients keep track of their health. It does not give medical advice and is not a substitute
for care from their medical team.
