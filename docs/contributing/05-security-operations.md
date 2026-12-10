# Security and operations

This repository is public. Commit only synthetic examples. Never commit participant spreadsheets, names/emails tied to bookings, tickets, database dumps, session data, magic links, credentials, private logs, or browser state. Keep those outside the checkout; ignored directories are an extra guard, not a privacy boundary. Inspect staged diffs before publishing. Report a leak without reposting its contents; revoke exposed credentials and handle history cleanup explicitly.

Authentication is closed membership: no public signup, server-side membership and role authorization, indistinguishable public acknowledgements for known/unknown emails, database-backed rate limiting and secure session cookies. The login endpoint acknowledges before checking membership and processes the authentication request in a background task, so account lookup time does not affect the public response. The form persists a five-minute per-address cooldown across reloads and browser tabs; the server enforces one request per normalized email every five minutes using a SHA-256 email key, plus Better Auth's five-per-minute client-IP limit. Manager-generated copied links send no email and use the native Better Auth rate limit independently of the per-address email cooldown. The endpoint only sends a link to an existing trip member; an imported address is not yet verified. Magic links expire after one hour. GET/HEAD opens a confirmation page without redeeming the token, and a read-only preview exposes only first and last names for an unexpired token. The confirmation form submits a same-origin POST before Better Auth atomically consumes the token and creates a session. Expired links never trigger another email automatically. Better Auth marks the address verified only after its single-use link is redeemed. Use the operator commands to create the first trip and provision every manager on a new installation; use the same commands for additional managers. Existing provisioned managers are preserved. Clients cannot assign themselves privileges. Keep the auth secret and Brevo credentials in environment variables and never log sign-in links or tokens.

Uploads require bounded sizes, type/content validation, generated storage keys and private storage. Download authorization checks the requesting user's trip and permissions. Never place tickets in frontend public assets, Git, logs or an unauthenticated public bucket.

Trip logos use the same private storage, upload intent and durable deletion queue as tickets. Only trip managers can replace or remove a logo, and only trip members can fetch it through the app. Accept PNG, JPEG and WebP uploads up to 2 MiB and 16 million pixels. Decode and normalize them to a static WebP up to 512 pixels on the longest side, with metadata removed. Successful replacements stop serving the old revision immediately and attempt to delete its storage object. The retention job retries storage failures and deletes the current logo when it purges the trip.

Train imports retain one private source PDF per segment and content hash. Each PDF is limited to 4 MiB and 200 pages. Staff review and explicitly publish allocations. Traveler downloads verify current group and seat membership and serve assigned pages. The collective import displays coverage to travelers and leaves the source available to staff. The manual collective PDF workflow remains available. The trip purge also covers imported source PDFs and their review metadata.

## Trip data retention

Set the actual end date in **Journey and options** before enrolling travelers. The daily production job at `/api/cron/purge-expired-trips` requires `CRON_SECRET`. At the first run at least 90 days after that date (UTC), it deletes the trip, including cancelled bookings, emergency contacts, transport, rooms, requests and history. Global accounts and credentials survive only while associated with another trip. If the last trip for a manager is removed, provision their access to the next trip using the operator commands. Files in private Vercel Blob are removed through the existing durable queue and retried after failures. Cron returns counts only, with a 503 when Blob deletions need retry.

Before the first production rollout, use a read-only database query to review the trip IDs and dates that the first job will purge. Fill in or correct missing and invalid end dates using the actual end date. Validate the run on a test database with synthetic data. After rollout, check daily job outcomes and investigate failures without logging personal fields or file paths.

```sql
SELECT id, ends_on
FROM trips
WHERE ends_on <= date('now', '-90 days')
  AND date(ends_on, '+0 days') = ends_on;
```

The job covers Traveler's active database and private ticket storage. Set retention separately for provider logs, backups and exported spreadsheets. Run the purge on a restored backup before making the restored database available to the app so expired data is not put back into service. Coordinate deletion of copies shared with the travel agency separately.

The same job removes expired sessions, sign-in verifications, import previews and sign-in counters even when no trip is due for deletion. It removes Better Auth rate-limit entries after 24 hours of inactivity. Check eligible rows with this read-only query:

```sql
WITH cutoff(now_ms) AS (SELECT unixepoch() * 1000)
SELECT 'session' AS table_name, count(*) AS eligible
FROM "session", cutoff WHERE "expiresAt" <= now_ms
UNION ALL
SELECT 'verification', count(*)
FROM "verification", cutoff WHERE "expiresAt" <= now_ms
UNION ALL
SELECT 'trip_import_previews', count(*)
FROM trip_import_previews, cutoff WHERE expires_at <= now_ms
UNION ALL
SELECT 'sign_in_rate_limits', count(*)
FROM sign_in_rate_limits, cutoff WHERE expires_at <= now_ms
UNION ALL
SELECT 'rateLimit', count(*)
FROM "rateLimit", cutoff WHERE "lastRequest" <= now_ms - 86400000;
```

Use separate development, preview and production resources and credentials. The current feature-preview workflow has no database credentials; provision an isolated preview database before enabling them rather than sharing `traveler-dev` or production with arbitrary feature code. The explicit migration steps receive the matching Turso credentials from GitHub environment secrets in `development` and `production`. Vercel runtime credentials are configured separately. Production verifies the tested main commit before migration and again before publishing; the deployed application must tolerate any migration completed while main advances. The `dev` workflow uses `workflow_run` to execute the trusted workflow definition from the default branch. Those workflow changes take effect for `dev` after they reach the default branch; until then its existing default-branch workflow handles deployments. Redact secrets, ticket contents and authentication links from logs. Define retention, backup and restoration checks before real traveler data is stored. An Excel rooming export does not replace a database backup. Do not silently fall back to a fake successful external response.

Dependency versions and lockfile are reviewed together. The workspace permits the specific esbuild version's required installation script only. CI jobs that execute unreviewed pull-request code receive no deployment secrets. Do not use `pull_request_target` to run a PR checkout with elevated credentials.

The Dependency audit workflow reads the lockfile on pull requests and every Monday. It publishes registry advisories and their severity without blocking merges. An unavailable or incomplete registry response produces a warning and an explicit unavailable summary. Only successful push runs of CI can trigger deployment.

## Participant assistance and revocation

Verify the requester’s identity before correcting their address or handing over a copied sign-in link. For diagnosis, open the link while signed in as the issuing manager in a browser profile reserved for support, then close that support session. The audit record connects issuance with redemption and the resulting session. It records when the issuer already had an authenticated session on the browser used for redemption. Redemption without that authenticated context does not identify who opened the link. Assistance and staff email correction are limited to accounts associated with a single trip. Normal sign-in remains available for accounts that belong to multiple trips.

Only authorized database operators can inspect the assistance records. Inspect trip, issuer, target, type and issuance or redemption timestamps. Omit session and verification identifiers from exports, and keep personal information and credential material out of application logs. Trip and account deletion revoke related assistance credentials and erase their audit records.

For an access incident, use a protected database maintenance operation. To revoke one account’s access, delete its sessions and invalidate the unexpired magic-link verification rows for its normalized address in the same transaction. For a global incident, confirm the maintenance scope with the release owner and remove all sessions and all magic-link verifications for the affected environment in a single transaction. Confirm that outstanding links and sessions are rejected before resuming invitations. Rotate the auth secret through the environment provider if it may have been exposed. Keep the existing 30-day policy in ordinary operation.

## Browser response headers

Vercel sends X-Frame-Options: DENY on the HTML application routes. The Content-Security-Policy-Report-Only header lets the release owner observe violations in browser developer tools on Preview. Verify the sign-in routes, scripts, styles, private trip logos and mobile downloads before enabling enforcement in a follow-up deployment. The sign-in and trip-home illustrations load directly from images.unsplash.com; both pages link to the original photo and credit its author. Those image requests go to Unsplash and the illustrations carry no trip or account identifiers. The report-only policy allows this image host and Blob-backed previews.

Production API configuration on Vercel requires CRON_SECRET. The Preview, development and injected-test profiles can run without a scheduled-job secret. Validate each environment by its status, without exporting credentials. Check that the Vercel runtime uses the configured Node major, CI builds use the pinned Node version, and Preview cannot access production databases or private files.

For recovery, record the oldest available Turso restore point and the time of the last successful scheduled purge in the operations record. Inspect the cron status and aggregate pending-deletion count after any 503, and verify that the next run removes queued objects. Legacy queue rows scheduled for immediate retry do not contain their original enqueue time. Restore only to an isolated database and storage configuration. Reapply the expiry rules before allowing traffic and confirm the agency can reissue a lost ticket. Record the observed recovery time, the restored snapshot time and the result without exporting personal data.

### Private deletion queue age

Inspect the following aggregate after the daily retention run or after a storage failure. It reports no object paths. A missing enqueue timestamp means the row predates timestamp recording or was inserted by an older application. The timestamp is retained through retries, so a failed run does not reset the backlog age.

```sql
SELECT count(*) AS pending,
       count(*) FILTER (WHERE queued_at IS NULL) AS unknown_queue_age,
       (unixepoch() * 1000 - min(queued_at)) / 1000 AS oldest_known_age_seconds
FROM pending_ticket_blob_deletions;
```
