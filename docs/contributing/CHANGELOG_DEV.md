# Technical changelog

## 2026-12-17 — Rooming and directory — Address review findings

- Keep clipboard feedback associated with its recipient list. Match transport totals to the exported labels and detected columns, and remove duplicate third-day markers with surrounding spaces.
- Test status: Regression tests cover an in-flight copy after a filter change, reordered columns, equivalent transport labels and padded ski markers.

## 2026-12-17 — Traveler room plan — Confirm room changes

- Confirm a free-place claim or a swap proposal in a dialog before submitting it. Keep the plan open on cancellation.
- Test status: Web tests cover keyboard dismissal, focus restoration, confirmation and the resulting requests.

## 2026-12-16 — Dependencies — Refresh development types and accessibility tests

- Update the Node and React type declarations and axe-core within their current minor versions.
- Test status: `pnpm check` passed. The full dependency audit reported no advisories.

## 2026-12-16 — Dependencies — Upgrade Vite to 8.3.7

- Update Vite and regenerate the lockfile to remediate GHSA-p4f5-76q4-ffq7 across the workspace, including the optional Vitest peer reached through Better Auth.
- Test status: `pnpm check` passed. The production dependency audit reported no advisories.

## 2026-12-16 — Rooming — Complete agency workbook summaries

- Export assigned departure groups with agency labels and summarize transport across all beds, configured rooms by type, and ski participation including the third day.
- Test status: API suite passed. Verified the original 47-room workbook using synthetic occupants in the final room, and checked that the exported workbook can be read back for placements.

## 2026-12-16 — Organizer directory — Filter ski options and copy recipients

- Filter skiers by third-day inclusion and copy the filtered roster's email addresses in semicolon-separated form.
- Test status: web suite passed, including combined filters and clipboard success and failure.

## 2026-12-10 — Rooming — Explain rejected agency exports

- Read the selected workbook into memory before uploading. Display separate file-read, network and validation errors. Log the export validation status and code without workbook or participant data.
- Test status: `pnpm check` passed. The original agency template exported with a synthetic 47-room inventory. UI tests verify the uploaded file uses the read bytes and cover unreadable files, network errors, a missing worksheet and an upload-size rejection.

## 2026-12-10 — Imports — Preserve existing validated registrations

- Update payment status and amounts on matched references, preserve traveler information, and show ignored activity differences alongside the changes awaiting confirmation.
- Test status: `pnpm check` passed. Tests cover organizer edits, payment diffs, repeated snapshots, cancellations, detailed orders imported first, and the review display.

## 2026-12-10 — Transport — Exercise private ticket handover

- Exercise storage retry, group publication, private document delivery and the copied sign-in link using synthetic participants and storage.
- Test status: focused API integration tests and pnpm check run locally. Mobile and organizer acceptance are pending on Preview.

## 2026-12-10 — Delivery — Reject stale production migrations

- Check the tested main commit immediately before the production database migration and again before publishing.
- Test status: isolated local Git remote and workflow step ordering verified with Node tests. GitHub CI and release validation pending.

## 2026-12-10 — CI — Publish dependency audit summaries

- Report registry findings by severity, package and GHSA on pull requests and weekly. Report registry failures separately.
- Test status: healthy, high-severity and unavailable output fixtures verified with Node tests. GitHub CI scheduling pending.

## 2026-12-10 — API — Update Hono and its local Node adapter

- Update Hono and the Node adapter independently and retain the existing request limit and response contracts.
- Test status: focused API tests and pnpm check run locally, including HTTP requests through a loopback Node server.

## 2026-12-10 — Authentication — Patch Better Auth

- Update Better Auth within its current minor release. Verify that outstanding links and existing sessions retain their behavior.
- Test status: cross-version SQLite fixture, focused authentication and ticket suites, and pnpm check run locally. Preview acceptance pending.

## 2026-12-10 — API — Recheck manager rights in write transactions

- Recheck authorizations during role and email updates, participant and companion creation, trip rename, import preview and commit, room management, transport and staff profile updates. Preserve the existing early checks and distinguish database failures from email conflicts.
- Test status: focused authorization, auth and retention tests and pnpm check run locally.

## 2026-12-10 — Imports — Bound multipart requests and workbook inflation

- Limit workbook requests before form parsing and stream ZIP entries against a shared output budget before loading ExcelJS. Reuse the same reader for legacy, Advango and agency workbooks.
- Test status: focused import, export, rooming and budget suites and pnpm check run locally. Agency review and a routine Advango import remain pending on Preview.

## 2026-12-10 — Authentication — Attribute participant assistance

- Record copied links and staff email changes, distinguish issuance from redemption, and preserve the operator context when the issuer is already authenticated at redemption. Bound assistance and staff email changes to accounts with a single trip.
- Test status: isolated API, authentication and retention suites and pnpm check run locally. Compatibility and organizer validation on Preview are pending.

## 2026-12-10 — Transport — Validate individual ticket file signatures

- Match the file signature to the declared PDF, JPEG or PNG media type before storing individual tickets.
- Test status: API, image and ticket fixtures and pnpm check run locally. Mobile Preview confirmation pending.

## 2026-12-10 — Web — Add anti-framing and observe CSP

- Send anti-framing on HTML routes and add a report-only content policy for Preview validation.
- Test status: Vercel route matching and pnpm check run locally. Served headers and content-policy verification pending on Preview.

## 2026-12-10 — Operations — Require explicit provisioning and production configuration

- Keep historical migration records and existing managers while preventing pending bootstrap SQL from seeding an account. Reject sample credentials and require the cron secret on the Vercel production API profile.
- Test status: isolated fresh and previously migrated databases, all environment profiles, and pnpm check run locally. Provider recovery and credential isolation attestations pending.

## 2026-12-10 — Privacy — Clarify provider and rooming information

- Update the French and English privacy notice to describe the agency workbook and retention of copies. Distinguish the configured functions region from the provider storage settings.
- Test status: privacy page assertions, translation validation and pnpm check run locally. Account-specific contracts and copy-retention terms remain to be confirmed.

## 2026-12-10 — Transport — Bring PDF import onto the current dev schema

- Port the organizer PDF analysis and review workflow to the current branch and regenerate the additive migration after the existing transport, logos and trip changes.
- Test status: focused PDF, ticket and organizer tests and pnpm check run locally. Agency fixture and organizer Preview validation pending.

## 2026-12-10 — API — Update the Vercel Functions integration

- Update the direct Functions package to remove one affected Zod path through its older OIDC dependency tree. No forced transitive resolution is used.
- Test status: dependency audit comparison, frozen install and pnpm check run locally. The remaining production advisories require separate qualification.

## 2026-12-10 — Dependencies — Pin compatible transitive fixes

- Select patched cross-spawn and ws releases within the dependency ranges declared by Execa and the libSQL WebSocket adapter.
- Test status: frozen install, dependency audit comparison and pnpm check run locally.

## 2026-12-10 — Retention — Measure private deletion queue age

- Record enqueue timestamps for new private deletions without inventing timestamps for existing rows. Expose a path-free SQL summary in the operations guide.
- Test status: retention, ticket and logo retry fixtures and pnpm check run locally. Provider recovery testing remains pending.

## 2026-12-10 — Dependencies — Patch Vercel CLI configuration and ExcelJS ZIP reader

- Select the Vercel CLI configuration build containing fixed Zod for the OIDC versions used by Traveler and patch the ZIP reader under ExcelJS while retaining worksheet validation and waiting for workbook metadata in streaming mode.
- Test status: frozen install, dependency audits, synthetic CLI configuration and ExcelJS streaming checks, and pnpm check run locally.

## 2026-12-10 — CI — Check high-severity production advisories in pull requests

- Fail the dedicated production dependency check for high or critical advisories and report registry failures separately. The complete audit remains informational.
- Test status: high, low and registry availability fixtures exercised. Branch protection activation remains subject to dependency remediation and release approval.

## 2026-12-03 — Transport — Simplify schedule entry and itinerary display

- Collapse meeting and segment editors into summary cards. Keep React Aria's localized, minute-granularity DatePicker with whole-value copy and paste. Initialize the arrival calendar from the departure date and display local times with day offsets in the traveler itinerary.
- Test status: `pnpm check` passed. Tests cover paste, arrival-date validation, segment order and multi-day itineraries. Chromium verified keyboard opening, calendar placement and itinerary reflow at 1280 px and 320 px with simulated data.

## 2026-12-02 — Organizer — Compose instructions in a visual editor

- Replace the Markdown field and separate preview with a rich-text editor. Apply emphasis, lists and web links directly in the draft and retain the existing Markdown format when publishing.
- Test status: `pnpm check` passed. The UI test covers creating a hyperlink, rejecting non-HTTP(S) URLs, and ensuring that inserting a link does not publish the message. Chromium verified formatting, link editing and removal, publication, and layout at 390 px.

## 2026-12-02 — Organizer — Preview Markdown trip instructions

- Preview the formatting and importance level while typing, using the same rendering as the traveler view. Support emphasis, lists and absolute HTTP(S) links. Render existing messages as plain text and ignore raw HTML in Markdown.
- Test status: `pnpm check` passed. Tests cover live preview, format persistence, link filtering and unchanged rendering for previous messages.

## 2026-12-02 — Organizer — Drag to reorder published instructions

- Add React Aria drag-and-drop with a visible insertion marker and preserve the move buttons. Use the existing publishing flow to store the order.
- Test status: Chromium verified moving a message across two positions and loading the new order after reloading the page.

## 2026-12-02 — Organizer — Align the trip settings form

- Align the trip name and end date fields and give the save action its own row. Stack the fields on narrow screens.
- Test status: Chromium verified the field and button alignment at 1280 px and 390 px.

## 2026-12-02 — Organizer — Constrain the mobile tab strip

- Keep the organizer grid and its horizontal tab scroller within the page width.
- Test status: all seven tabs fit a 320 px viewport in Chromium. Physical iPhone Safari verification is pending.

## 2026-12-02 — Organizer — Add the trip dashboard

- Open the organizer workspace on a dashboard with total membership, package, transport groups and third ski day counts.
- Test status: `pnpm check` passed. Tests cover unset packages, unassigned transport and dashboard navigation.

## 2026-12-02 — Trips — Handle third ski day requests

- Allow managers to set the deadline and eligible ski participants to request day three. Managers and companions can approve or decline; approval updates the traveler option used by the dashboard and rooming export.
- Test status: `pnpm check` passed under Node 26.13.0 with 137 tests. Chromium verified setting a deadline, submitting and approving a request, and the updated traveler view and dashboard count.

## 2026-12-02 — Trips — Publish organizer instructions

- Add trip-scoped plain-text messages with an importance marker, immediate publishing, manual order, and removal. Guard changes against stale versions and display published messages near the top of the traveler workspace.
- Test status: `pnpm check` passed on Node 26.13.0. Chromium verified publication, reordering, removal, and the traveler layout at desktop and mobile widths on the local simulator.

## 2026-12-02 — Organizer — Filter travelers by missing sex and sign-in status

- Add filters for missing sex and for members who have or have not signed in. Combine them with existing filters and search.
- Test status: `pnpm check` passed on Node 26.13.0. The directory test covers both sign-in states, filter combinations, and prefilled sex.

## 2026-12-02 — Rooming — Show capacity after proposed placements

- Show projected occupancy beside proposed assignments and count free places overall and in rooms that remain completely empty.
- Test status: `pnpm check` passed on Node 26.13.0. API and UI tests cover filling an existing room and counting empty-room capacity.

## 2026-11-28 — Trips — Add an optional private logo

- Trip managers can manage a logo independently for each trip. Members see it on the trip selection card and in the traveler and organizer workspaces. Replacement, removal and trip retention use the private storage deletion queue.
- Test status: `pnpm check` passed under Node 26.13.0 with 131 tests. Coverage includes branding on all three surfaces, decode and input limits, trip permissions, storage cleanup after replacement and removal, and retention retries.

## 2026-11-28 — Web — Use a white light theme canvas

- Use white as the light background and strengthen card elevation. Darken subtle light-theme text to preserve contrast on muted surfaces.
- Test status: `pnpm check` passed. Chromium verified the computed white canvas and card elevation on desktop, and the dark canvas and logo settings reflow at 390 px.

## 2026-11-24 — Rooming — Let travelers take an available place

- Assigned and unassigned travelers can claim an unlocked vacancy from the personal room plan. The server applies a confirmed non-mixed move immediately and requests all destination occupants' approval for mixed or uncertain composition.
- Test status: `pnpm check` passed on Node 26.13.0 with 125 tests. Coverage includes keyboard activation, immediate and pending moves, stale legacy approvals and loss of trip membership during approval.

## 2026-11-24 — Web — Give each page a descriptive title and show the Traveler favicon

- Apply localized titles through one route component. Include the trip name for traveler and organizer pages. Serve the existing Mountain Snow brand mark as an SVG favicon.
- Test status: `pnpm check` passed on Node 26.13.0 with 125 tests. Route tests verify titles on navigation and the production build includes the favicon.

## 2026-11-22 — Privacy — Put organizer contact first

- Details/impact: direct travelers to the trip organizer for privacy requests in French and English. State the right to lodge a complaint in plain text and remove the direct link to the complaint form.
- Test status: 36 web tests passed under Node 26, including the public notice check. The translation catalog and web type checks passed.

## 2026-11-22 — Participant imports — Preserve gender when Matricule has no marker

- Details/impact: preserve a booking's stored gender through validated-roster previews and commits when no gender marker is supplied. Restore the last booking value as a prefill when a cancelled membership is recreated.
- Test status: an integration test covers blank values, explicit corrections, confirmed profiles and reinstated memberships.

## 2026-11-22 — Privacy — Add a public legal and privacy notice

- Details/impact: add a bilingual notice to the shared footer with data use, access, host details, 90-day trip retention and contact instructions for erasure requests. Keep it accessible without a session.
- Test status: the web suite covers keyboard navigation, heading focus and the notice content. The production web build and a narrow browser viewport were verified locally.

## 2026-11-22 — Privacy — Erase expired trip data

- Details/impact: use the daily production job to delete expired trips, their personal data and accounts whose last trip was purged. Keep failed private ticket deletions queued. Require a valid end date when saving trip settings.
- Test status: in-memory integration tests cover the 90-day boundary, other trip data, cancelled bookings, authentication records and a Blob deletion retry with and without foreign key enforcement.

## 2026-11-22 — Retention — Remove expired sessions and import previews

- Details/impact: prune expired sessions and import previews in the daily retention job, independently of trip eligibility. Document read-only counts for technical records eligible for cleanup.
- Test status: an in-memory integration test covers expiration at the cutoff, preservation of active records and a run without an expired trip.

## 2026-11-22 — Transport — Add group train ticket inventory

- Details/impact: store private group PDFs and seat inventory per train leg. Preview and publish seats in room order. Reassign a cancelled traveler's seat to an eligible occupant of the same room and transport group. Include group PDFs in the existing trip purge.
- Test status: allocation and API integration tests verify room order, passage of the seat to a compatible replacement, restricted downloads, and retention. A web test verifies reviewing and publishing the allocation.

## 2026-11-22 — Transport — Add bus and shuttle transfers

- Details/impact: add bus and shuttle modes to outbound and return group segments. Store optional practical instructions for each segment and display them in the traveler itinerary.
- Test status: API integration covers migration, persistence and ordering alongside a train segment. The web suite covers the new labels and instructions in the trip view.

## 2026-11-22 — Transport — Reorder itinerary legs

- Details/impact: reorder steps within the same direction from the group editor, including putting a newly added transfer before an existing train or flight.
- Test status: a web test moves a return shuttle before an existing flight and checks the saved sequence.

## 2026-11-22 — Transport — Harden train-ticket publication and cleanup

- Details/impact: keep a changed draft after an earlier upload succeeds, reject a publication preview when the shortage changes, and recreate cleanup intents for late unpublished blobs.
- Test status: regression tests cover those cases and verify that retention preserves the ticket metadata of a different trip.

## 2026-11-20 — Release review — Harden sign-in, tickets, and room changes

- Details/impact: separate sign-in quotas from Better Auth pruning and check the network quota before the email cooldown. Verify magic links and create sessions atomically. Revoke old links when changing an email. Track ticket uploads before storage, recheck trip roles and memberships before publication, and retry abandoned uploads through the retention queue.
- Details/impact: preserve traveler drafts and unchanged phone numbers, invalidate exchanges when the underlying rooms change, and keep focus and status messages accessible. Pass the local demo flag through Turborepo.
- Test status: API tests cover quota order, old link revocation, session rollback, cleanup retries and eligibility changes during ticket upload. Web tests cover stale exchange selections, focus after locking and deletion during a pending request.

## 2026-11-19 — Room plan — Hide locked rooms from exchanges

- Details/impact: omit other locked rooms from the personal plan. While a traveler's own room is locked, keep the room card and unlock control available and hide the exchange dialog. The organizer plan retains all rooms.
- Test status: API coverage checks visibility by role and room lock state. Web coverage checks accessible dialog dismissal, hidden room occupants and reopening the plan after unlock.

## 2026-11-19 — Room plan — Refresh on demand

- Details/impact: separate cached reads for the room plan, pending requests and the staff directory. Assignments refresh the plan independently of requests and reuse the cached directory. Remove the 30-second polling interval and add a keyboard-accessible manual refresh with the time since the plan was last fetched.
- Test status: web tests cover updating a room while requests are still pending, zero periodic calls while idle, and manual refresh with a keyboard-accessible tooltip.

## 2026-11-19 — Participants — Delete travelers from a trip

- Details/impact: managers confirm permanent deletion with the traveler's current email in an accessible dialog. Remove trip data in one transaction, revoke the account on its final membership, and retry failed private ticket deletions through the retention job. Local demo accounts are now opt-in.
- Test status: the API verifies authorization, email confirmation, trip isolation, room and transport cleanup, storage retries, and session revocation. The web test covers focus, cancellation and explicit confirmation.

## 2026-11-19 — Room plan — Swap occupants of full rooms

- Details/impact: organizers can drop an assigned traveler onto an occupant of a full room or select the occupant in the assignment dialog. Both assignments update in one transaction and history records both moves. The dialog excludes the current room and truncates long selected names.
- Test status: web interaction checks cover target highlighting, both swap entry points and destination selection.


## 2026-11-19 — Room plan — Make distant assignments easier

- Details/impact: keep the unassigned drop area visible on desktop as the room grid scrolls. Open the assignment dialog from any person on the plan, with room-number search and occupancy in the destination list. The unassigned list shares the directory search field and its case- and accent-insensitive matching.
- Test status: keyboard interaction finds Léa with LEA and assigns her to room 47. Chrome verified that the source and destination are visible together after scrolling to the last room.


## 2026-11-19 — Room plan — Limit composition to organizers

- Details/impact: calculate organizer composition badges from recorded occupant values, including prefilled values. Omit room composition and occupant sex from personal room views.
- Test status: API regression covers prefilled same-sex and mixed rooms, the personal view of an organizer, and an organizer-view request from a traveler.


## 2026-11-19 — Organizer directory — Filter participants

- Details/impact: combine search with role, package, group transport and manager-only payment filters. Distinguish no transport from unconfirmed assignments.
- Test status: directory interaction test covers group selection, combined filters, search and reset. Web typecheck and translation checks pass.


## 2026-11-19 — Traveler profiles — Show and edit personal phone numbers

- Details/impact: show the optional personal phone to the traveler and organizers. Use existing validated import data as the default and preserve profile corrections and clearings across imports. Agency exports use the same effective phone.
- Test status: the API suite covers imported fallback, canceled registrations, invalid input, normalized edits, legacy writes and organizer clearing.


## 2026-11-19 — Traveler profiles — Display and edit personal phone numbers

- Details/impact: add the optional international personal phone field to traveler and organizer profiles; preserve imported legacy values when untouched and allow organizers to clear the field.
- Test status: focused web checks could not run because this shell uses Node 24 while the repository requires Node 26.

## 2026-11-19 — Agency export — Keep Excel validation ranges compact

- Details/impact: patch ExcelJS to preserve dropdown validation ranges without expanding them into individual cells. The agency workbook keeps its validation rules on export.
- Test status: 58 API tests pass under Node 26, including an export with a full-column validation. The supplied matrix and an existing export passed under a 256 MiB Node heap limit with validation ranges preserved.


## 2026-11-19 — Organizer directory — Keep copy confirmation visible

- Details/impact: show copying progress until the clipboard write completes, then keep the successful copied state for three seconds and reset it for another participant. Align the copied-link expiry message with the one-hour authentication lifetime.
- Test status: web TypeScript, translation parity and targeted Biome checks passed; real clipboard interaction remains to be checked.


## 2026-11-19 — Authentication — Confirm magic links before redemption

- Details/impact: protect links from mail scanners and previews by opening a confirmation page and consuming tokens only through a same-origin POST. Show the associated first/last names after a read-only validity check, expire links after one hour, and enforce a five-minute per-address email cooldown persisted across reloads and tabs. Exempt manager-generated copied links from the email cooldown while retaining native auth rate limits.
- Test status: API and browser-component regressions cover safe GET/HEAD, preview, confirmation, replay, expiration, origin/callback rejection and persisted cooldowns, including copying links after an email request and repeated manager copies. Native Chrome preview/reload/confirmation and production builds passed under Node 26. Provider-specific mail scanning still needs live verification.


## 2026-11-05 — Database bootstrap — Provision an empty site

- Details/impact: create a blank trip when no trip exists and provision the configured initial manager only when the user table is empty. The account is unverified and linked to one trip for passwordless login.
- Test status: checked migration behavior in SQLite memory; no application database migrated.

## 2026-11-05 — Room plan — Use prefilled genders

- Details/impact: organizers can generate assignments using the gender on file before confirmation. The plan reports missing values separately and avoids mixing incompatible room occupants.
- Test status: focused rooming tests and static checks under Node 26.

## 2026-11-05 — Imports — Apply detailed-order transport mappings

- Details/impact: propose a group per source city, let managers select a different group from the trip, and retain the selection until registration is linked to a traveler. Preserve existing transport choices.
- Test status: targeted import tests, API/web typechecks, Biome and translation parity under Node 26.

## 2026-11-05 — Organizer directory — Align payment and VIP badges

- Details/impact: use one pill style for VIP and payment badges, with stronger contrast for unpaid balances.
- Test status: targeted Biome and web typecheck under Node 26.

## 2026-11-05 — Imports — Read detailed product and option rows separately

- Details/impact: resolve the formula from the product row, preserve independent Monday pass data, and remove agency rooming from the organizer's import selector.
- Test status: both original workbooks passed preview and commit twice through the import endpoints against an isolated in-memory database.

## 2026-11-05 — Imports — Expand workbook reviews

- Details/impact: show booking field changes before and after import, highlight roster cancellations, separate seat changes from name-matching blockers, and show validation errors in the review dialog.
- Test status: four source import tests, API/web typechecks, Biome and translation parity passed under Node 26. No browser verification.

## 2026-11-05 — Organizer directory — Ignore accents in search

- Details/impact: normalize search text and participant fields for case- and accent-insensitive matching, so `lea` finds `Léa`.
- Test status: web typecheck and targeted Biome check passed under Node 26; no test suite run.

## 2026-11-05 — Organizer interface — Show and edit VIP status

- Details/impact: show a VIP badge in the shared participant directory and let organizers change the VIP flag in the participant profile dialog. Move import analysis into a dismissible modal that opens after preview and can be reopened.
- Test status: API/web typechecks, Biome and translation parity passed under Node 26; no test suite run.

## 2026-11-05 — Staff/VIP import — Skip individual rows

- Details/impact: let organizers exclude selected workbook rows before commit; update participant and transport preview counts, and apply exclusions in the API while ignoring mappings for excluded rows.
- Test status: API/web typechecks, Biome and translation parity passed under Node 26; no test suite run.

## 2026-11-05 — Staff/VIP import — Assign grouped transport

- Details/impact: preview source cities against configured groups, create reusable draft groups for unknown cities, require a choice for ambiguous matches, and persist group assignments and no-transport choices atomically with staff/VIP updates. Preserve the traveler’s login account when mapping a changed source email.
- Test status: focused API import tests, API/web typechecks, translation parity and Biome passed under Node 26; HTTP preview and idempotent commit returned 200 with 9 grouped assignments and 1 no-transport participant.

## 2026-11-03 — CI tests — Align test setup with runtime contracts

- Details/impact: share source aliases with Vitest, supply React Query and ResizeObserver test setup, align web integration mocks/assertions with the current grouped-transport and session flows, inject the Brevo adapter in auth tests, and confirm rooming fixture genders before asserting mixed-room consent.
- Test status: all 18 web tests and 48 API source tests pass; Biome and translation checks pass. Local Node is 24, so API distribution/build and the repository's Node 26 checks remain for GitHub CI.

## 2026-11-03 — Drizzle metadata — Apply Biome formatting

- Details/impact: format the generated snapshot and migration journal to satisfy the repository-wide Biome check.
- Test status: targeted Biome formatting and check passed under the available Node 24 runtime; CI rerun pending. No tests run.

## 2026-11-03 — Route transitions — Preserve pages during navigation

- Details/impact: keep the matched React Router outlet stable while `AnimatePresence` waits for the outgoing page, preventing the trips list from being replaced inside a hidden exiting route. Hold protected routes until session lookup completes and use a centered, reduced-motion-aware loading indicator.
- Test status: browser navigation and refresh verified for trips, trip details and organizer routes; Biome passed. Typecheck could not start because this shell uses Node 24 while the project requires Node 26. Automated tests were not run.

## 2026-11-02 — Organizer workspace — Keep tab content anchored to the top

- Details/impact: align the animated organizer route container to the top of the shared main region so changing tabs with different content heights no longer shifts the workspace vertically. Other routes retain their existing alignment.
- Test status: targeted Biome and web typecheck passed under the available Node 24 shell; no tests run.

## 2026-11-02 — UI tokens and translations — Normalize quiet actions and remove unused keys

- Details/impact: make the shared `quiet` button appearance neutral, reserve `quietDanger` for destructive actions, and replace all `quietNeutral` usages. Remove 138 unreferenced translation entries from both catalogs; add catalog parity and typed i18next keys so invalid/missing keys are caught during typecheck. Fix the missing trip-options label and map payment/import/room error values to valid translation keys.
- Test status: full Biome check, web/API typechecks and translation key scan passed; no test suite run.

## 2026-11-02 — Room plan — Move staff controls into organizer workspace

- Details/impact: move the complete staff rooming view into an animated “Room plan” tab in the organizer workspace and keep the participant trip page limited to traveler-facing room details and requests. Remove manual room creation and its API operations; room instances are generated from the configured inventory and use their generated numeric identifiers.
- Test status: targeted Biome and web/API TypeScript checks passed under Node 24. No tests run.

## 2026-11-02 — Room inventory — Complete translations and neutral action styles

- Details/impact: add the missing French and English room-capacity label and use neutral quiet button styling for inventory add/remove controls and room-plan cancellation. Room inventory access remains limited to accompanying staff and managers; traveler requests are rejected by the API.
- Test status: targeted Biome and web/API TypeScript checks passed under Node 24. No tests run.

## 2026-11-02 — Group transport — Complete French and English translations

- Details/impact: add the missing French and English labels and messages for transport groups, itinerary segments, traveler assignment, and carpool preferences; add localized singular/plural labels for travelers, passengers and segments.
- Test status: Biome on the repository, web TypeScript checks and `git diff --check` passed under Node 26. All 72 transport translation keys are present in both languages; automated tests were not run.

## 2026-11-02 — Group transport and rooming lifecycle — Implement

- Details/impact: add trip-scoped shared transport groups with ordered outbound/return segments, staff assignment, traveler itineraries and driver/passenger carpool choices. Replace the fixed room inventory with configurable per-trip capacity counts; add review-before-apply room generation, direct organizer moves, traveler room requests with withdrawal, rejection, seven-day expiry and composition-based approvals; preserve locked and assigned rooms. Add production ticket cleanup 90 days after trip end, guarded by `CRON_SECRET` and scheduled daily. Request states remain in-app only.
- Test status: Biome, API/web TypeScript, API/web production builds and `git diff --check` passed under Node 26. Biome excludes externally sourced agent skills/configuration and the long-form product spec. No tests were run.

## 2026-11-02 — Product specification — Close rooming request and ticket lifecycle decisions

- Details/impact: pending room requests can be withdrawn or rejected, expire after seven days, and keep their history; in-app status is the only notification. The generator fills only unassigned travelers, while assigned/locked rooms remain untouched. Ticket files and metadata expire 90 days after the trip end date.
- Test status: documentation update only.

## 2026-11-02 — Profile — Lock confirmed gender for travelers

- Details/impact: travelers can confirm an imported or entered `H`/`F` value once, then cannot change it through their profile. API updates enforce the lock transactionally; organizers can correct the value, which refreshes the assigned room's composition policy and version. Room generation still leaves unconfirmed travelers unassigned.
- Test status: Biome and API/web typechecks pass. Tests not run.

## 2026-11-02 — Product specification — Specify grouped transport and room planner

- Details/impact: specify organizer-managed group itineraries with city-based import assignment and draft groups, driver/passenger declarations, anonymous app-numbered rooms, gender-aware room generation, H/F/M badges, organizer overrides, full-room locks and mixed-room approval by every occupant. Keep in-app explanations neutral and mark gender-confirmation timing, request withdrawal/expiry and notifications open.
- Test status: documentation review only; implementation is intentionally pending the open product decisions.

## 2026-11-02 — Source imports — Batch database writes

- Details/impact: replace per-row writes with bounded SQLite upsert batches for the validated roster, detailed-order, staff and agency rooming imports; group registration cancellations and room cleanup queries. Forty rows per statement keeps the widest insert below SQLite's conservative bind-variable limit while preserving existing manual fields, traveler confirmations and role rules.
- Test status: targeted Biome, API typecheck and `git diff --check` passed under Node 24.22.1 with pnpm's engine-strict check disabled; the repository requires Node 26. Tests were not run.

## 2026-11-02 — Product specification — Align manager access actions

- Details/impact: document the agreed manager workflow: assign roles from participant profiles and generate/copy a one-time login link for support without sending an email.
- Test status: documentation consistency review only.

## 2026-11-02 — Imports — Make preview commits atomic

- Details/impact: claim the preview, verify its baseline and apply imported rows in a single database transaction. Concurrent commits now observe either the state before the import or its complete result; failed/stale commits roll back the preview claim.
- Test status: targeted Biome and API typecheck passed. Typecheck ran under Node 24.22.1 with pnpm's engine-strict check disabled because Node 26 is not installed in this shell; the repository requires Node 26. Tests were not run.

## 2026-11-01 — Frontend data and routing boundaries — Centralize TanStack Query by domain

- Details/impact: move every browser request, TanStack Query hook, query key and cache effect into `apps/web/src/api` domain modules. Add `@traveler/*` aliases for source folders, move route declarations and components under `src/routes`, and render nested routes through a persistent React Router layout and animated `<Outlet>`. Replace the broad organizer workflow hook with panel-owned import and trip-settings state so `StaffTools` no longer forwards import callbacks or values it does not use. Rename type modules to the `.types.ts` convention.
- Test status: Biome, web/API TypeScript checks, web/API production builds and `git diff --check` passed. Automated tests were not run. Builds ran under Node 24.22.1 with pnpm's engine-strict check disabled because Node 26 is not installed in this environment; the repository requires Node 26.

## 2026-11-01 — Application refactor — Complete feature and service boundaries

- Details/impact: split oversized web components into focused feature components and shared UI variants; keep feature server state in TanStack Query hooks with dedicated keys, direct cache updates for known profile/preference/trip-name results, and narrowly scoped invalidations for participant edits/imports and rooming changes. Move workbook import preview/commit, agency rooming export, rooming reads/exports/assignments, traveler profile/details updates and initial room assignment workflows behind services and datamodel repositories; keep endpoint handlers focused on authorization, payload validation and HTTP responses.
- Test status: Biome, web/API TypeScript checks, API and web production builds, and `git diff --check` passed. Automated tests were not run. Builds ran under Node 24.22.1 with pnpm's engine-strict check disabled because Node 26 is not installed in this environment; the repository requires Node 26.

## 2026-11-01 — Unsplash photo credits — Overlay attribution

- Details/impact: place photographer credits in small, legible overlays on the sign-in and trip hero photos so attribution no longer adds vertical space to the page.
- Test status: Biome, web/API TypeScript checks and `git diff --check` passed. Automated tests were not run.

## 2026-11-01 — Organizer roles — Translate French labels

- Details/impact: translate traveler, companion and manager role labels in the French catalog so directory entries, role selectors and import assignment lists display French labels.
- Test status: Biome and `git diff --check` passed.

## 2026-11-01 — Keyboard focus — Match outlines to the green theme

- Details/impact: use the theme accent green for keyboard focus outlines in light and dark mode, reduce the outline from 3px to 2px, and keep forced-colors mode on the system highlight color.
- Test status: Biome and `git diff --check` passed.

## 2026-11-01 — Organizer journey fields — Add date and time pickers

- Details/impact: add an accessible React Aria calendar popover with month navigation to date-time fields, and a keyboard-accessible time list in 15-minute increments with the currently selected custom minute retained. Keep the segmented date/time inputs available for direct keyboard entry, and localize picker controls in French and English.
- Test status: Biome, web/API TypeScript checks, Vite production build and `git diff --check` passed. Automated tests were not run. Vite reports the existing large-chunk advisory.

## 2026-11-01 — Organizer access — Generate sign-in links without email

- Details/impact: show the manager action in every environment; generate a Better Auth magic link and return it directly for clipboard use without invoking Brevo, while retaining the 10-minute single-use token, manager authorization and request cooldown. Normal sign-in requests still use email delivery; local copy requests no longer print their link to the API terminal. Declare `@internationalized/date` as a direct web dependency so React Aria date/time fields resolve after install.
- Test status: Biome, web/API TypeScript checks, Vite production build, API bundling and `git diff --check` passed. Automated tests were not run. Vite still reports the existing large-chunk advisory.

## 2026-11-01 — Organizer traveler details — Use accessible date and time fields

- Details/impact: replace native date/time inputs with React Aria DatePicker and TimeField controls; remove per-journey timezone editing and clear legacy timezone values on save while retaining the current individual journey fields ahead of the planned group-departure redesign. The local copy-link action continues to use the simulator mailer, which prints the generated link to the API terminal instead of sending email.
- Test status: Biome, web/API TypeScript checks, Vite production build and `git diff --check` passed. Automated tests were not run. Vite still reports the existing large-chunk advisory.

## 2026-11-01 — Organizer workspace — Add manual users and trip settings

- Details/impact: organize manager tools into animated users, imports/exports, and trip/options tabs; remove the separate companion-nomination form and create users as travelers before assigning roles from their profile; make detailed order imports explicit alongside recurring confirmed-roster updates; use accessible drop zones for participant workbooks and agency rooming templates; hide journey fields for users without booked transport.
- Test status: Biome, web/API TypeScript checks, Vite production build and `git diff --check` passed. Automated tests were not run. Vite still reports the existing large-chunk advisory.

## 2026-11-01 — Organizer workspace — Reorganize user management

- Details/impact: separate the organizer workspace into participant management and import/export tabs; replace the separate emergency-contact and access lists with one searchable user directory whose dialog edits profile, contact, role, email, transport and trip options. Expose registration payment details only to managers, keep role/email changes manager-only, allow organizers to copy a local debug sign-in link, and retain the existing emailed-link endpoint for configured deployments.
- Test status: Biome and API/web TypeScript checks passed. Automated tests were not run.

## 2026-11-01 — Traveler profile — Refine dialog and phone input

- Details/impact: animate profile dialog entry and exit; keep its header and action bar fixed while the inset form content scrolls; apply the themed scrollbar across the site, remove browser scrollbar arrow buttons, and inset the track from rounded corners; scope standard scrollbar styling to browsers without WebKit scrollbar pseudo-elements so Chromium can apply the arrow-removal rules; constrain language options within the viewport; render Select lists with one shared surface, separated options, and distinct selected/focused states; style the dialog close action with a neutral token; replace the duplicate gender tooltip with a concise helper description; add an accessible country picker with React flag components from `country-flag-icons`, country calling codes and French `+33 (0)` display without truncation; align the country selector and number input to avoid a hover seam; format and validate international phone numbers in the browser and normalize valid numbers to E.164 on the server.
- Test status: Biome, web/API TypeScript checks, Vite production build and `git diff --check` passed. Automated tests were not run. Vite still reports the existing large-chunk advisory.

## 2026-11-01 — Web theme — Refactor

- Details/impact: centralize semantic light/dark color, typography, radius and elevation tokens in `apps/web/src/theme/tokens.css`, expose them as Tailwind utilities, and migrate shared UI and feature styles to those names. Normalize page rhythm and form/card spacing around layout gaps, use Grid and Flex by layout purpose, and document the styling convention. CSS `light-dark()` keeps system colors and explicit theme preferences on the same token definitions.
- Test status: Biome passed for the web source and contributor docs, and `git diff --check` passed. The production build was blocked because this shell resolves Node 24.22.1 while the repository requires Node 26; automated tests were not run.

Use one entry per coherent technical change: date, module, action, details/impact, and actual test status. Exclude documentation-only, context-only and comment-only updates.

## 2026-11-01 — Traveler profile — Expand layout and allow blank dietary fields

- Details/impact: use more of the viewport for the profile modal while insetting its scroll region, make dietary requirements and allergens optional in both the form and API validation, and clarify that these fields can be left blank. The profile update endpoint is present in the current API source; the local listener on port 3001 returned 404 for that route, indicating it is serving an older or different API build.
- Test status: Biome, web/API typechecks and Vite production build passed under Node 24 with pnpm's engine guard disabled. Automated tests were not run. Node 26 is required; rerun the pipeline there before merge. Vite reports the existing large-chunk advisory.

## 2026-11-01 — Profile modal — Inset the scrollbar

- Details/impact: keep the rounded dialog as the outer frame and move the scrolling content into an inset region so the scrollbar clears the modal corners.
- Test status: Biome, web typecheck and Vite production build passed under Node 24 with pnpm's engine guard disabled. Automated tests were not run. Node 26 is required; rerun the pipeline there before merge. Vite reports the existing large-chunk advisory.

## 2026-11-01 — React Aria controls — Correct selector sizing and legend spacing

- Details/impact: keep the dietary section's original divider and add only right padding to its legend; use the actual expanded state of Select trigger buttons for shared chevron rotation; align the gender option popover to its trigger and explicitly fill the profile form column.
- Test status: Biome, web typecheck and Vite production build passed under Node 24 with pnpm's engine guard disabled. Automated tests were not run. Node 26 is required; rerun the pipeline there before merge. Vite reports the existing large-chunk advisory.

## 2026-11-01 — Profile controls — Refine selection, menus and exit behavior

- Details/impact: keep the selected appearance indicator visible whenever the account menu opens, align the language option popover with its trigger, rotate shared React Aria Select chevrons while open, allow users to leave an incomplete profile and return through browser history, style the profile dialog scrollbar, and use React Aria `Text` for associated dialog and select descriptions.
- Test status: Biome, web typecheck and Vite production build passed under Node 24 with pnpm's engine guard disabled. Automated tests were not run. Node 26 is required; rerun the pipeline there before merge. Vite reports the existing large-chunk advisory.

## 2026-11-01 — Web interface — Refine profile, language and appearance controls

- Details/impact: use English `lowerCamelCase` translation keys with matching French/English catalogs, move the language React Aria Select into the account menu, animate the theme ToggleButtonGroup selection indicator, and show traveler information behind a required first-visit profile modal with structured dietary/emergency-contact sections and room-planning guidance.
- Test status: Biome, web typecheck and Vite production build passed under Node 24 with pnpm's engine guard disabled. Automated tests were not run. Node 26 is required; rerun the pipeline there before merge. Vite reports the existing large-chunk advisory.

## 2026-11-01 — Web interface — Add French and English localization

- Details/impact: add a centralized i18next/react-i18next catalog for all traveler, sign-in, profile, rooming and organizer interface copy. Default to French, allow switching to English, persist the selection locally, update the document language, and format dates and amounts with the selected locale.
- Test status: Web TypeScript check, Biome and Vite production build passed under Node 24 with pnpm's engine guard disabled. Automated tests were not run; the build reports its existing large-chunk advisory.

## 2026-11-01 — Participant imports — Refactor

- Details/impact: add reference-keyed validated-roster snapshots with payment derivation from amounts due/paid, detailed-order enrichment, reviewed companion/VIP account linking and explicit manager assignment, profile completion, manager-only payment visibility, and agency-template rooming export plus seat-only return import. Show per-reference import changes, retain registration history and staff-entered data, and cancel missing validated registrations without deleting accounts.
- Test status: Biome, API/web TypeScript checks and API/web production builds passed under Node 24 with pnpm's engine guard disabled. Drizzle generated migration 0006 and snapshot; a follow-up schema generation reported no schema changes. Automated tests were not run. Re-run the full pipeline under the required Node 26 runtime before merge.

## 2026-11-01 — Local demo — Add sample participants

- Details/impact: seed one manager, two companions and ten fictional travelers idempotently on every local simulator startup, including existing local databases; print all demo sign-in emails in the API terminal.
- Test status: API TypeScript check and Biome passed under Node 24 with the pnpm engine guard disabled. Automated tests were not run.

## 2026-11-01 — Traveler profile — Handle missing profile response

- Details/impact: render profile onboarding with empty defaults when an API response has no profile object, avoiding a crash for accounts without a stored profile or when the API payload predates the profile fields.
- Test status: Web TypeScript check and Biome passed under Node 24 with the pnpm engine guard disabled. Automated tests were not run.

## 2026-10-31 — Local development — Simulate application services

- Details/impact: make `pnpm dev` use a local SQLite-compatible libSQL database, checked-in migrations, fictional manager/trip and local ticket files; print magic links in the API terminal and keep the simulator isolated from Turso, Brevo and Vercel Blob. Add path-safe local ticket storage and update the setup guide.
- Test status: Biome, TypeScript API build/typecheck, web typecheck, and Vite production build passed under Node 24. Local database readiness returned `ready`, and the API accepted a demo sign-in request with HTTP 200. Automated tests were not run; Node 26 is required by the project but unavailable in this host.

## 2026-10-31 — Web shell — Refine profile, theme and wide layouts

- Details/impact: replace the separate account page and prominent dark-mode switch with an accessible React Aria profile popover containing account details, system/light/dark preference controls and sign-out. Default to the system theme, keep long email addresses on one truncated line, center the main content and widen page/navigation containers for large screens.
- Test status: Biome, TypeScript web check, and Vite production build passed under Node 24. Automated tests were not run; manual keyboard/screen-reader and mobile checks remain to be done by the owner.

## 2026-10-31 — Import and environment review — Fix

- Details/impact: separate migration statements for Drizzle, validate trimmed authentication secrets and Brevo keys, enforce API auth-origin checks, and batch participant import reads/writes while preserving ticket and staff details plus optimistic room-composition checks.
- Test status: Biome, API typecheck, API Vitest (48 tests), API distribution test and API build passed under Node 24. The workspace requires Node 26, so the Node 26 pipeline remains the final environment-parity check.

## 2026-10-31 — Review follow-ups — Fix

- Details/impact: improve route focus and profile update ordering, expose missing file selections and rooming network failures, format travel dates independent of browser timezone, bound offset validation, traverse sparse import workbooks efficiently, normalize imported email matching, reject concurrent rooming changes with a composition-version check, pass authentication throttling to managers, and namespace preview tickets by branch.
- Test status: Biome, API Vitest (43 tests), web Vitest (19 tests), both workspace typechecks, API build and Vite build passed under Node 24. `pnpm check` cannot run normally in this host because the project requires Node 26; package checks were run directly or with pnpm's engine guard disabled. Re-run the full pipeline under Node 26 before merge.

## 2026-10-31 — Identity and ticket storage — Normalize

- Details/impact: normalize email addresses to lowercase across authentication, manager/companion provisioning and participant imports, and match existing accounts case-insensitively. Keep preview ticket prefixes stable per branch across deployments so redeployments preserve access to uploaded tickets.
- Test status: Biome and API suite passed under Node 24 (45 Vitest tests plus distribution test). API build passed as part of the suite. The host warns because project policy requires Node 26; full workspace validation still needs Node 26.

## 2026-10-31 — Environment configuration — Centralized validation

- Details/impact: use T3 Env and Zod to validate API and database profiles, aggregate missing and invalid settings without printing values, and report local Blob setup as an optional capability warning. Add `pnpm env:check` for local and deployment diagnosis.
- Test status: `pnpm lint`, `pnpm typecheck` and the API suite (36 Vitest tests plus distribution test) passed. Running the CLI directly was blocked in this host by `tsx` calling `os.userInfo()` and receiving `uv_os_get_passwd: ENOMEM`; validation profiles are covered by unit tests.

## 2026-10-31 — Node runtime — Upgrade

- Details/impact: set the local and CI runtime to Node 26.13.0 LTS and declare `26.x` in both the monorepo and Vercel app manifests; GitHub Actions `setup-node` downloads the version when it is absent from the runner cache.
- Test status: Node 26.13.0 verified locally; `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, and `pnpm build` passed under Node 26. Vitest was not run.

## 2026-10-31 — Web UI styles — Refactor

- Details/impact: replace the loose `ui-classes.ts` string collection with small per-component files in `components/ui`, using a React Aria button wrapper and typed Tailwind Variants recipes; centralize CSS reduced-motion behavior in one `prefers-reduced-motion` media query.
- Test status: `pnpm lint`, `pnpm typecheck`, and `pnpm build` passed; automated tests were not run.

## 2026-10-31 — Dependencies — Update

- Details/impact: update Biome `2.6.3` → `2.6.4`, Vercel Blob `2.5.0` → `2.8.2`, Lucide React `1.64.0` → `1.66.0`, Motion `14.8.0` → `14.9.0`, Tailwind Variants `4.0.0` → `4.0.1`, and `@types/node` `24.19.2` → `26.6.6`. Add exact-version age-gate exceptions for the two just-published frontend packages; all their other versions and all other packages remain subject to the 24-hour delay.
- Test status: with the updated versions and Node 26, frozen install, lint, typecheck, and build passed. Vitest was not run.

## 2026-10-31 — Ticket storage — Isolate environment paths

- Details/impact: keep one private Vercel Blob store and prefix ticket paths by environment; preview paths also include the URL-encoded deployment branch, and local paths use `local/`.
- Test status: `pnpm lint`, `pnpm typecheck`, and `pnpm build` passed; automated tests were not run.

## 2026-10-31 — Trip operations — Add

- Details/impact: add trip-scoped travel details, role-authorized traveler management, idempotent XLSX import that preserves staff-entered data, private ticket upload/download, room creation and assignment, consent-based versioned room changes, private rooming export and React Aria controls in the trip dashboard. Vercel Blob uses the connected store's OIDC credentials; local development uses a static token.
- Test status: `pnpm check` passed (Biome, both workspace typechecks, 23 API tests plus the Node distribution test, 13 web tests, and both production builds). Live Vercel Blob upload/download and mobile device review remain unverified.

## 2026-10-31 — Brevo email configuration — Fix

- Details/impact: fail authentication initialization when the default sender lacks `BREVO_API_KEY` or `BREVO_SENDER_EMAIL`, retain injected senders for tests, and document both required variables. Add an integration-level test for the default Brevo SDK payload.
- Test status: `pnpm --filter @traveler/api exec vitest run src/auth.test.ts` and `pnpm check` passed; live Brevo delivery remains unverified.

## 2026-10-31 — Staff travel details — Add

- Details/impact: let companions and managers edit a participant's activity, ski-day option and both transport legs, including dates, timezone, meeting and departure times, locations, references and seats. Choosing no booked transport clears journey fields; switching to a booked mode clears carpool preferences.
- Test status: `pnpm check` passed (Biome, both workspace typechecks, 25 API tests plus the Node distribution test, 14 web tests, and both production builds); PR CI run 62 passed.

## 2026-10-31 — Room exchanges — Add

- Details/impact: allow a traveler with an assigned room to propose a reciprocal exchange by entering the other participant's email. Resolve the other participant only within the same trip, require consent from both travelers and everyone in a room that becomes mixed, then apply the exchange atomically. Other travelers' room rosters remain private.
- Test status: `pnpm check` passed (Biome, both workspace typechecks, 25 API tests plus the Node distribution test, 14 web tests, and both production builds); PR CI for this commit is pending.

## 2026-10-31 — Brevo email delivery — Replace SMTP with API

- Details/impact: send login links through Brevo's official Node.js SDK over HTTPS; replace SMTP credentials with an API key and verified sender email; remove Nodemailer; bound retries and timeout; classify API authorization failures and report HTTP statuses without exposing recipients or login URLs.
- Test status: `pnpm lint`, `pnpm typecheck`, and `pnpm build` passed; `git diff --check` passed. Live email delivery has not yet been verified.

## 2026-10-31 — Authentication — Keep preview login on its branch alias

- Details/impact: generate magic links from Vercel's stable branch URL and return to the exact requesting origin so session cookies remain on the preview alias; log only the error class when background delivery fails.
- Test status: `pnpm --filter @traveler/api test -- auth.test.ts` passed, including a regression test for branch alias and callback origins.

## 2026-10-31 — Web shell — Redesign accessible sign-in and account views

- Details/impact: rebuild the sign-in and member views with React Aria forms, theme control and tabs; persist the light/dark preference and add responsive travel-themed styling.
- Test status: `pnpm --filter @traveler/web test -- App.test.tsx`, `pnpm typecheck`, and `pnpm lint` passed. Local visual review confirmed the live theme switch; the local API server could not start in this host because Node returned `uv_os_get_passwd`/`ENOMEM`.

## 2026-10-31 — GitHub deployment environments — Rename

- Details/impact: use `development` and `preview` as the GitHub deployment environment names while retaining `production`; keep deployment URLs attached to the completed deploy jobs so GitHub's Deployments interface links to Vercel.
- Test status: workflow YAML and documentation reviewed; CI validation and successful remote deployments are pending.

## 2026-10-31 — Database migrations — Fix

- Details/impact: pass the matching Turso credentials to GitHub migration jobs from environment-scoped GitHub secrets. Vercel `Secret` variables cannot be retrieved by `vercel env run`; Vercel still supplies them to application deployments.
- Test status: confirmed the failure cause in production workflow logs; `git diff --check` and PR CI are pending.

## 2026-10-31 — Database deployments — Add

- Details/impact: make GitHub Actions the only deployment trigger. After successful `main` CI, deploy that exact commit to Vercel Production; keep the checked `dev` deployment and manual feature previews, and publish their URLs to GitHub deployment environments. Disable Vercel automatic Git deployments. Vercel continues to build and apply pending Drizzle migrations before publishing production and `dev`; feature previews without database credentials skip migration. Document migration history, serialization and backward-compatible schema requirements.
- Test status: implementation pending PR CI and Vercel Preview validation; no production deployment or database migration was run during this change.

## 2026-10-31 — Authentication and traveler shell — Fix

- Details/impact: schedule magic-link email delivery with Vercel `waitUntil` so SMTP latency does not delay public acknowledgements; report delivery failures privately without logging addresses or links. Remove the fixed 500 ms response delay, add a 30-second client cooldown and a persistent per-email server cooldown, and retain the broader IP limit for abuse protection. Revalidate sessions on focus/visibility, allow long trip names to wrap, and verify a consumed magic link cannot create another session.
- Test status: `pnpm check` passed (Biome with the pre-existing `GITHUB_REPOSITORY_ID` warning, both typechecks, 15 API tests, 8 web tests, native Node distribution test and both production builds).

## 2026-10-30 — Invite-only authentication — Add

- Details/impact: add Better Auth magic-link login for pre-provisioned trip members, ten-minute single-use hashed tokens, database-backed rate limits, 30-day sessions, trip-scoped membership roles, `/api/me`, a traveler landing view, and an accessible React Aria login form. Add an explicit local first-manager provisioning command and checked-in migrations; startup and CI do not migrate the database.
- Test status: `pnpm check` passed (Biome, both strict typechecks, 13 API tests, 6 web tests, native Node distribution test and both production builds); Biome retains the pre-existing `GITHUB_REPOSITORY_ID` warning. CI and CodeRabbit review are pending.

## 2026-10-30 — Trip creation CLI — Fix

- Details/impact: ignore the leading `--` separator forwarded by pnpm so it is not included in the saved trip name; cover separated and unseparated arguments with unit tests.
- Test status: `pnpm check` passed (Biome with one pre-existing `GITHUB_REPOSITORY_ID` warning, both typechecks, 14 automated tests, and both production builds).

## 2026-10-27 — Trip persistence — Add

- Details/impact: add a minimal Drizzle `trips` table, checked-in SQL migration, and explicit commands to apply migrations and create/list trips. Startup and CI/CD do not mutate database schema.
- Test status: migration generation/metadata normalization, API typecheck/build, `pnpm lint` and `git diff --check` passed. The first PR CI run failed because Drizzle metadata lacked final newlines; `db:generate` now formats that output. Automated tests and full `pnpm check` were not run locally; CI must rerun on the latest commit.

## 2026-10-27 — CodeRabbit — Configure

- Details/impact: include `dev` as an automatic review target so feature pull requests follow the project's review workflow.
- Test status: configuration reviewed against CodeRabbit's documented `reviews.auto_review.base_branches` setting; no automated tests run.

## 2026-10-27 — API database readiness — Add

- Details/impact: add a lazy Turso/libSQL client, a no-store `/api/ready` probe with generic failure responses, local development environment loading, and Paris-region Vercel Functions for the EU database.
- Test status: `pnpm check` passed: Biome, both workspace typechecks, twelve automated tests and both production builds. Biome reports one pre-existing warning for `GITHUB_REPOSITORY_ID` in the GitHub deployment script. No live Turso connection was made.

## 2026-10-27 — API module imports — Fix

- Details/impact: keep relative TypeScript imports extensionless and bundle the API runtime entry point into Node-compatible ESM for distribution.
- Test status: `pnpm check` passed: Biome, both workspace typechecks, twelve automated tests and both production builds. The native Node distribution test confirms the bundled runtime resolves its dependencies without relative source imports. Biome reports the existing `GITHUB_REPOSITORY_ID` warning.

## 2026-10-26 — Deployments — Fix

- Details/impact: target the `dev` branch deployment to Vercel's standard Preview environment on Hobby, since custom environments are unavailable; select the branch-specific `git-dev` alias instead of assuming the first returned alias is the dev URL.
- Test status: local checks were not run; GitHub Actions CI passed for the deployment script at `534bb86` and the complete PR at `2f1ca9d` (run `40416304000`). The merged commit also passed `dev` CI (run `40416939753`) and its Vercel Preview deployment (run `40416997590`).

## 2026-10-26 — Deployments — Add

- Details/impact: disable automatic Vercel Git deployments; deploy the `dev` Git reference after successful CI and offer manual, tested previews for `codex/*` and `feature/*` references through the Vercel Git deployment API. Keep privileged jobs on `main` workflow code and retain manual staged production.
- Test status: `node --check` and `git diff --check` passed. The first PR CI run found Biome formatting issues; they are corrected and CI is being rerun. Local `pnpm check` could not finish because package downloads from the npm registry were denied with `EACCES`. Vercel alias and GitHub environment settings require remote verification after the branch and credentials are configured.

## 2026-10-26 — Foundation — Add

- Details/impact: pnpm/Turborepo workspaces with cache invalidation for shared TypeScript/runtime configuration, strict TypeScript, Biome, React/Vite/Tailwind welcome shell with React Aria keyboard theme toggle, Hono liveness/404 endpoints, Vercel function entry point, Vitest tests and CI/manual deployment preparation.
- Test status: Biome check, strict type checks (both workspaces), six Vitest tests (three UI and three API) and both build tasks passed locally with Node 24/pnpm 11.25.0, including a final run without cached results. Contributor/AI documentation links checked. Desktop Chrome rendering and keyboard theme control verified; the local Vite proxy returned 200 for `/api/health` and 404 for an unknown API path. GitHub CI passed. iPhone and remote Vercel deployment verification remain outstanding; no production release was claimed.

## 2026-10-26 — API deployment — Fix

- Details/impact: emit JavaScript/declarations for the API workspace, export the compiled entry point, cache/restore build outputs and build before dependent web tasks. Isolate function TypeScript ambient types from Vite, and add a native Node import/response regression test. This addresses the remote function's missing `@traveler/api/src/app.ts` runtime module and frontend ambient type diagnostics; frontend build success did not guarantee API invocation.
- Test status: Biome, strict frontend/function/API typechecks, six Vitest tests plus the native Node distribution test, and both build tasks pass locally. Remote deployment must be invoked again before claiming the incident resolved.

## 2026-10-26 — Theme controls — Fix

- Details/impact: increase the light-theme control boundary contrast and allow the header to wrap at narrow widths/large text, addressing reviewed accessibility issues.
- Test status: calculated border/surface contrast is 3.81:1 in light mode and 4.67:1 in dark mode; local checks pass. Desktop Chrome confirmed skip-link focus transfer and normal 320px reflow. 200% text and actual iPhone behavior remain unverified.

## 2026-10-26 — API tests — Fix

- Details/impact: the standalone API test command now builds the distribution before testing it, so it does not depend on a previous Turbo build or read stale output.
- Test status: `pnpm --filter @traveler/api test` and the full `pnpm check` passed.
## 2026-10-31 — Deployment migrations — Change

- Run Drizzle migrations as explicit GitHub Actions steps using scoped Vercel environment variables before `dev` and production deployments; keep the Vercel build script focused on building the app.
- Test status: pending workflow and repository checks.

## 2026-10-31 — Deployment stages — Change

- Separate quality checks, migration and deployment into dependent jobs for `dev`; keep Production migration/deploy steps in one protected job so one approval gates both, and reject stale or non-push production CI runs.
- Test status: pending workflow checks.

## 2026-10-31 — Authentication response privacy — Fix

- Process magic-link requests in the background after a generic acknowledgement, derive cooldowns from an absolute deadline, and clear stale profiles after a 403 response.
- Test status: `pnpm check` passed; the existing Biome warning for `GITHUB_REPOSITORY_ID` remains.

## 2026-10-31 — Routed traveler interface and participant access — Change

- Add React Router pages with Motion transitions, feature-based UI modules, Lucide React icons, attributed Unsplash photography, self-hosted Inter Variable via Fontsource and responsive reduced-motion styling. Add manager-only participant access status and email login-link actions, with persisted login timestamps and trip-scoped authorization. Resolve Better Auth URLs against its explicit host allowlist so links created from previews return to the same preview; backfill existing login timestamps from stored sessions.
- Test status: `pnpm check` passed: Biome, workspace TypeScript checks, 42 Vitest tests plus API distribution test, and production builds. Vite splits route features into lazy-loaded chunks; no oversized entry-chunk warning remains.
