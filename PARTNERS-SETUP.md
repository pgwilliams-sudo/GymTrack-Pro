# GymTrack Pro 3.3 — Google Sheets and Google sign-in

No Supabase account, extra password, public API key or separate OAuth client is required. The shared app runs as an Apps Script HTML-service web app, executing as the signed-in user. The existing GitHub version remains a local log.

## 1. Create the Apps Script project
- Open https://script.google.com/home/projects/create while signed into the owner Google account.
- Name it GymTrack Pro.
- Paste the contents of apps-script/Code.gs into Code.gs.
- Add an HTML file called Index and paste the complete root index.html into it. Do not use an iframe of the GitHub Pages site.
- Under Project Settings > Script properties, add ATHLETE_1_EMAIL and ATHLETE_2_EMAIL with the two Google account email addresses. Optionally add ATHLETE_1_NAME and ATHLETE_2_NAME. Do not commit email addresses to the public repo.

## 2. Create the database
- In the editor, select setupGymTrack_ and Run. Approve the requested Google permissions.
- Open the spreadsheet URL printed in the execution log. The setup function creates separate Athlete 1 and Athlete 2 sheets and records the spreadsheet ID in script properties. Re-running it will not replace existing tabs.
- Share the spreadsheet directly with athlete 2 as Editor. Keep General access Restricted. Both users require edit permission because the app executes as the accessing user.
- Important: either spreadsheet editor can directly inspect or edit both shared tabs. App controls restrict changes to the signed-in athlete's tab, but they are not a security boundary against a person with direct spreadsheet edit access. Only share with a trusted training partner. Private notes, heart rate and injury fields remain local, and body metrics are opt-in. Avoid private details in shared session names.

## 3. Deploy
- Deploy > New deployment > Web app.
- Execute as: User accessing the web app. Do not choose Me.
- Who has access: Anyone with a Google account (or the equivalent signed-in access option). The server separately checks the two approved email addresses on every call; blank/unapproved email is rejected.
- Share the resulting /exec URL with the other athlete. Each uses their own Google sign-in and may need to grant permissions on first use. If Google's authorization settings block external accounts, resolve the OAuth consent configuration before sharing.
- The old GitHub URL does not become the shared app automatically. Do not change the production URL until both users have tested the new one.

## 4. Migrate and use
- Export a JSON backup in the original app before switching. Save it outside the browser.
- Open the new URL on your own phone and import the backup. The new origin cannot automatically read the old site's storage.
- In Partners, confirm your Google account and choose whether to include body measurements and enable automatic sync, then tap Sync my results once.
- After successful initial sync, changes are scheduled for upload when the app is connected and open. Automatic sync is opt-in; a failure pauses auto sync and shows a retry status. Refresh to see your partner's latest saved results. It is not live background sync or a full cloud backup.
- Keep using one logging device/browser profile per athlete. Do not share devices or import another athlete's backup. A revision check prevents accidental automatic replacement after another device publishes.
- To remove body measurements, uncheck body sharing and sync again. Remove my shared results clears the shared snapshot and disables sync. Previously viewed or copied data cannot be recalled.
- The Apps Script-hosted version does not install the original service worker and may require internet to load. Browser local storage (especially on iPhone inside the hosted iframe) must be tested. The original local PWA remains the offline fallback; use JSON backups, not concurrent editing across both URLs.

## Required checks before production
- Test both Google accounts and a third unauthorized account. Verify server-side rejection even on direct callable functions.
- Test import/export, local persistence, edits, repeated station splits, completed strength sets, and weight/body fat privacy.
- Verify that only the signed-in athlete's tab is updated and that automatic sync works after the initial explicit sync and after reload.
- Verify stale revision errors, failed sync, removing shared results, and re-enabling sync.
- Check both iPhones and ensure no existing strength data is lost.

The repository contains source code only, no actual athlete records or email addresses. A live Apps Script deployment and end-to-end device testing have not yet been performed.
