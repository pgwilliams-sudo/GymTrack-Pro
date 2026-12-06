# Training Partners setup (GymTrack Pro 3.2)

The existing local log remains usable offline. The Partners tab requires an internet connection and a dedicated Supabase project. This is explicit snapshot sharing, not cloud backup or multi-device editing. Each athlete logs on their own phone, uses their own account, publishes their own results, and refreshes to see their partner's latest publication. Authentication is held in memory; reloading the app requires sign-in again. Body metrics are opt-in each time. Notes, heart rate, and injury fields are never included in the projection; avoid personal details in session names.

## Provision
1. Create a dedicated Supabase project, preferably in a suitable UK/EU region.
2. Run supabase/partners.sql in its SQL editor. This creates two tables, grants and RLS policies. The project must not host unrelated users or datasets.
3. In Authentication > Users create the two accounts using individual emails and passwords. Disable public and anonymous signups. Do not put passwords in GitHub or messages. Each athlete should control their own password; use the dashboard's account recovery mechanisms if necessary.
4. Copy the two Auth user UUIDs and insert only those two membership rows as illustrated at the end of the SQL file. All allowlisted members can read the shared results; do not add further members without everyone's agreement.
5. Set the project's HTTPS URL and sb_publishable_ key in cloud-config.js. Never use a secret or service_role key. This config is intentionally public; access is restricted by server-side policies, not by obscuring the URL or key.
6. Test before merging the draft PR and publishing the existing site.

## Acceptance tests (not yet executed against a live project)
- Signed out and unapproved accounts cannot read or write results using the API.
- Both approved users can view both published snapshots; neither can insert, update or delete a snapshot for the other, including through direct API calls.
- Each athlete publishes from their own phone; verify completed strength and conditioning results, all station splits, wall ball rate, optional body measurements. Verify private notes, HR and injury scores are absent.
- Uncheck body metrics and publish again; verify partner can no longer retrieve those metrics from the current database row. Unpublish and verify the row is gone. Previously viewed or saved copies cannot be recalled.
- Check offline use, old strength history, cycle completion, timer, backups, reload persistence and both phone layouts.
- The current snapshot replaces the previous one; avoid publishing from multiple devices or restoring an older backup over newer data. Removing local data does not remove cloud publication; unpublish before resetting or handing off a device.
- The app's local logs are separate by device, not by account on a shared device. The first publication binds the device to that user. Use different devices; do not share a browser profile.

The app does not upload any Apple Health export. The repository contains only source code, no athlete records.
