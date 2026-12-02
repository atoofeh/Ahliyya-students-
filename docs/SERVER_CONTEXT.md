# Server context

## November 8, 2026 (Asia/Amman) · Feker 1.0.6 privacy policy

- The production policy now serves the same bilingual HTML at `/privacy/`, `/privacy/index.html`, `/privacy-policy/`, and `/privacy-policy.html`. Direct HTTPS requests returned 200 for each route. The response SHA-256 was `a67e7877b40847fd94821ce628ed3f1a80bebc0d306898f42569086a00a73fa6`.
- The policy identifies the Play title `Feker/ فكر`, developer account `VortexMind`, app developer Mustafa ALRefaee, and package `com.alahliyya.lms`. It retains the current data handling and deletion disclosures. The public support page returned HTTP 200 and explains how to request deletion after signing in.
- The Android release keeps version name `1.0.6` and uses version code `8`. The verifier confirmed the same upload signer as code 7, matching policy copies, and direct links to `/privacy/index.html` in the app and its support pages. The rest of the bundle matched the original 1.0.6 payload.
- Play Console accepted the Production rollout and the change to the declared URL `https://students-alahliyaa.com/privacy/` for review.

## November 8, 2026 (Asia/Amman) · Feker 1.0.6 edited build

- The provided 6,940,120-byte bundle had version code 8 and SHA-256 `0143ec316c8bdfaa54fd508cc0ab650cf2df71fa2bd4596e369d41eacbcda4b8`.
- Google Play was already serving 1.0.6 with code 8. The edited bundle was rebuilt as code 9 with the same upload certificate. All 638 non-manifest payload files matched byte for byte, and the only manifest change was the version code. The rebuilt bundle SHA-256 was `603b27a002a359959b4bc8875e0a5538295ae47c602356c2af56a728e340eae5`.

## November 11, 2026, 19:55 (Asia/Amman) · Expanded production root filesystem

- On the Contabo VPS, `/dev/sda` reports 1,000 GiB. The root partition `/dev/sda1` was contiguous with 800 GiB of newly available space. A GPT metadata backup was saved at `/root/gpt-pre-root-expand-20261111.bin` before the table change.
- Relocated the GPT backup table to the end of the enlarged disk, expanded partition 1 with `growpart`, and grew the mounted ext4 filesystem online with `resize2fs`. No reboot or service restart was needed.
- Verification: `lsblk` reports `/dev/sda1` at 999 GiB; `df -hT /` and `df -hT /var/lib/lms/storage` report 968 GiB total, 44 GiB used, and 925 GiB available. `sgdisk -v /dev/sda` reports no GPT structural problems (it emits sector-alignment cautions for partitions 1 and 16; root is directly mounted ext4). `lms-api`, `mongod`, and `nginx` all report active.
- The LMS storage path and media were not moved; application configuration and media keys were not changed.

## November 19, 2026, 01:22–01:24 (Asia/Amman) · Playback and teacher workflow release

- Deployed the production website from release commit `6dde1f21a61068382e45b450edc319c64a4917e5`, together with the selected video/announcement API modules and announcement model. The server is not a Git checkout; this was a targeted file/artifact deployment.
- Verification: all 263 server regressions and 39 client checks passed locally; both packages linted cleanly. After deployment, 22 isolated synthetic encrypted-stream tests passed against the installed API source. These checks use temporary storage and mocked stream models, not production accounts or media.
- The `author_1_requestId_1` partial unique announcement index was verified in production. `lms-api`, `mongod`, and `nginx` report active; the production health endpoint returned `ok`. Only `lms-api` was restarted.
- Public verification matched SHA-256 hashes for the HTML entry and all 70 built assets. The entry SHA-256 is `97e09e3367c93a4d81fb0713c9b0f4e6b4e4272eafcf196b2b2d0d64b2fa0c43`. Desktop/mobile login rendering, privacy/support routes, authentication rejection, and retention of the previous player asset were checked successfully.
- Rollback files and the deployment/verification logs are retained under `/root/lms-releases/20261119-feker-1.0.8/`. Old hashed website assets were preserved for already-open clients. Production storage, media keys, account bindings and enrollments were not modified by this release.
- Android 1.0.8 (code 11) APK/AAB were built with the existing upload signer and passed signature/version and secret checks; see `docs/releases/1.0.8.md` for hashes. iOS source and embedded web assets were prepared as 1.0.8 (build 12); macOS signing, physical-device validation and store submission remain separate steps. Installed Apple apps do not receive the player-code change from the website deployment.

## November 19, 2026, 09:52–09:54 (Asia/Amman) · Responsive administration and video controls

- Deployed the production website and the course service API file for Feker 1.0.9. The pre-install course-service SHA-256 matched the committed baseline; the installed file matches the tested source (`5eeeb3c0d5ab7b68f913c8e592de011e28fa2734f6936aadc702f42773ac2008`). Only `lms-api` was restarted. No migration, media/key change or production account mutation was performed.
- Before publication, all 274 server tests and 50 client checks passed, and both packages linted cleanly. New checks cover literal partial/Arabic course search with authorization, optional generated/manual passwords, 13 administration views across phone/tablet/desktop widths in English/Arabic, playback speed retention and moving-watermark bounds on a 390px viewport. Browser tests use synthetic local fixtures, not production credentials or media.
- Public verification matched SHA-256 hashes for the entry HTML and all 72 built assets. Entry SHA-256: `abafcbb4ed4fda04342b6e8bb64746ca268f35a67ffb3b7ab7a7586c1ec7cf90`. Verification completed at 09:54 Asia/Amman: production health, privacy/support, protected-route rejection, old asset retention and fresh desktop/mobile login rendering passed. `lms-api`, `mongod` and `nginx` report active.
- Protected rollback files and install logs are under `/root/lms-releases/20261119-feker-1.0.9/`. Website assets from earlier releases were retained for existing browser tabs.
- Android 1.0.9 (code 12) APK/AAB were built, signed with the existing upload certificate, verified and scanned for server secrets. Artifact hashes are recorded in `docs/releases/1.0.9.md`. The iOS project and embedded assets were prepared as 1.0.9 (build 13); Mac signing, physical-device checks and store uploads remain outstanding. Website deployment does not update installed native web bundles.

## November 19, 2026, 10:25 (Asia/Amman) · Google Play 1.0.9 submission

- Independently verified and uploaded the provided `Feker-1.0.9.aab`, package `com.alahliyya.lms`, version code 12, 6,971,173 bytes, SHA-256 `c60accfaa337d9083ff5f8b45e888e12be01774a7e084939d627054a9c2964ee`. Embedded manifest, archive integrity, production API origin and continuity with the existing upload certificate were checked. The submitted artifact was not rebuilt.
- Play Console showed 1.0.7 available on Google Play and 178 country/region availability options before the update. Saved 1.0.9 as a full Production rollout at 100% in all targeted countries.
- Corrected Data safety answers using the current source and Google's definitions, including persisted account/device data, optional photo/video/document uploads, course messages and learning activity, and the available deletion-request instructions. Public support and privacy endpoints returned HTTPS 200 without authentication.
- At 10:25 Asia/Amman, Play Console showed both the 1.0.9 full rollout and Data safety questionnaire under Changes in review, with initial quick checks running and up to 13 minutes remaining. Managed publishing was off. This verifies submission, while approval and public availability of 1.0.9 remain pending. Proof screenshot is in the publication workspace at `outputs/Feker-1.0.9-review.jpg`.
- The handoff's physical Android device validation remains unverified. Play emitted two nonblocking warnings for absent deobfuscation data and native debug symbols.

## November 19, 2026, 15:39 (Asia/Amman) · Windows device-recognition compatibility

- Read-only inspection of the retained production website backups confirmed that the build preceding the 1.0.8 deployment lacked `__fekerDesktop` support but used `lms_device_id`; the following build contains both. An older EXE profile could therefore change from its registered UUID to the machine-derived ID when it loaded the desktop-aware website.
- Deployed the website and a focused seven-file authentication/model patch. The server accepts a compatibility upgrade only after password/account validation, exact proof of the current legacy credential, and historical EXE session evidence for that same user and binding. The compare-and-set updates the existing single-device record and writes `DEVICE_IDENTITY_MIGRATED`. No bulk reset or manual account mutation was performed by the deployment.
- Repository validation: 284 server and 59 client checks passed; both lints were clean. Ten additional isolated API checks passed against the exact production overlay, including wrong/missing credentials, account state, refresh recovery, revoked bindings, competing target IDs and preservation of the live native-client restriction. These checks use temporary synthetic accounts and storage.
- The deployed authentication baseline predates unrelated native multi-device/session-policy changes present in Git. Its SHA-256 values were checked before installation. The focused overlay preserves that verified live policy and adds Windows naming, session platform metadata and the guarded compatibility logic only. Do not assume a broad copy of the repository authentication modules is equivalent to this production patch.
- Production health and `lms-api`, `mongod`, `nginx` were healthy after restarting only `lms-api`. Public verification at 15:39 Asia/Amman matched the HTML and all 72 built assets (73 files), checked privacy/support and protected routes, retained old assets, and rendered fresh desktop/mobile login pages. Entry SHA-256: `3ccd0503f39a8cc197c9a79e1c4f9b1fc6f91659f6c177c6455a37ff9abe0180`.
- Baseline/installed source hashes, prior website and API backups, and deployment logs are retained under `/root/lms-releases/20261119-windows-identity/`. The existing EXE loads the website and needs no installer rebuild. Media, keys, enrollments and unrelated platform policy were preserved. See `docs/releases/windows-device-recognition.md` for the recovery conditions and limits.

## November 20, 2026, 17:14 (Asia/Amman) · Completed enrollment course access fix

- Production inspection confirmed students `duaaomar` (General Physiology, completed at 2026-11-20T12:07:00Z, progress 80%) and `randaljobori` (Engineering Workshop, completed at 2026-11-19T15:05:03Z, progress 100%) had their enrollment status set to `completed` upon meeting course completion thresholds. Because `requireCourseAccess` and downstream media/file services checked strictly for `status: 'active'`, both students were refused with HTTP 403 `NOT_ENROLLED` when opening course materials, despite remaining visible on the course roster and their dashboard `myEnrollments`.
- Deployed a focused 9-file backend patch covering `middleware/courseAccess.js`, `modules/courses/courses.service.js`, `modules/videos/videos.service.js`, `modules/files/files.routes.js`, `modules/bookmarks/bookmarks.routes.js`, `modules/qa/qa.routes.js`, `modules/enrollments/enrollments.service.js`, `modules/quizzes/quizzes.service.js`, and `jobs/index.js` to authorize `status: { $in: ['active', 'completed'] }`.
- Verification: all 9 files matched expected pre-install SHA-256 baselines on `/opt/lms/`. Deployment script syntax-checked patch files, backed up originals, installed files with `lms:lms` ownership, and restarted `lms-api`. `systemctl is-active lms-api mongod nginx` and health checks returned 200 OK.
- Direct live API check confirmed `duaaomar` in General Physiology and `randaljobori` in Engineering Workshop are both authorized successfully with `completed` enrollments attached. Real video stream tokens were issued successfully (`duaaomar`, view limit 4, TTL 300s). Rollback archives and install records are retained under `/root/lms-releases/20261120-completed-enrollments/`. No client or mobile rebuild was required.

## November 20, 2026, 22:01 (Asia/Amman) · Video player buffering overlay fix deployment

- Addressed a client-side player issue where the buffering overlay ("جارٍ تحميل الفيديو..." / `waiting` state) remained visible over uninterrupted, smooth video playback on iPad/Safari (WebKit).
- Root cause: WebKit routinely emits `stalled` socket events when the forward download buffer pauses, which previously set `waiting = true` without an accompanying playback resume event to clear it; additionally, spurious `waiting` events during active playback (`readyState >= 3`) and missing clears in `timeupdate` / `completeRestore` left the overlay stuck.
- Fix in `client/src/components/VideoPlayer.jsx`:
  - Removed `setWaiting(true)` from `onStalled` (download socket pause != playback starvation).
  - Guarded `onWaiting` to ignore spurious events when future playable data is already buffered (`readyState >= 3`).
  - Added self-healing in `onTimeUpdate` to clear `waiting` when playback time advances (`advanced > 0 || readyState >= 3`) and reset `restoring.current`.
  - Cleared `waiting` on `video.play()` resolution, `onCanPlayThrough`, `onProgress`, and user pause.
- Verification:
  - Local tests: 41 browser tests (including 5 new regression tests for socket stalls, readyState checks, and transient waiting dismissal) + 23 unit tests passed cleanly (64/64 passed); ESLint passed with 0 errors and 0 warnings.
  - Production build: `vite build` completed in 1.86s.
  - Production VPS deployment: Assets deployed under `/opt/lms/client/dist` via atomic `index.html` swap (`rsync -a --exclude=index.html` preserving existing hashed assets). Installed entry SHA-256: `6a0761c35a3af772c9d86ded51a620f9c266f0b473b5676fe3a9319c14c6ff29`.
  - Services `lms-api`, `mongod`, `nginx` verified active; health check returned 200 OK; public HTTPS `https://students-alahliyaa.com/` returned 200 OK.
  - Rollback archive retained under `/root/lms-releases/20261120-video-player-buffering/`. No server code or mobile rebuild required.

## November 20, 2026, 23:53 (Asia/Amman) · Nginx SPA entry cache-control header update

- Inspection of Windows desktop app (FekerDesktop Electron) traffic confirmed the desktop app loads `https://students-alahliyaa.com/` directly, but Chromium's HTTP disk cache preserved older `index.html` builds across app launches due to absent `Cache-Control` headers on SPA entry routes.
- Updated `/etc/nginx/sites-available/lms` to explicitly set `Cache-Control: "no-cache, no-store, must-revalidate"`, `Pragma: "no-cache"`, and `Expires: "0"` for `location = /index.html` and `location /`, while preserving `max-age=31536000, immutable` for hashed assets under `/assets/` and `/fonts/`.
- Verified `nginx -t` passed and reloaded `nginx`. Live HTTPS headers confirmed `Cache-Control: no-cache, no-store, must-revalidate` is returned on both `/` and `/index.html`. Backup saved at `/etc/nginx/sites-available/lms.bak`.

## November 23, 2026, 11:51 (Asia/Amman) · Feker 1.0.10 Android release build

- Built Android release package `com.alahliyya.lms` as version `1.0.10`, version code `13`, incorporating the player buffering state machine fix and live HTTPS API target (`https://students-alahliyaa.com/api/v1`).
- Signed APK: `Feker-1.0.10.apk` (7,318,580 bytes, SHA-256 `84fff77dec673899a0dbf76dfe2ed044e318582830acf9d61a38dbabdacc1688`).
- Google Play bundle: `Feker-1.0.10.aab` (6,971,387 bytes, SHA-256 `507ffede6b2e8056e13f399e7f89303e76d12df4badb7bd53bc9e37463f3bf45`).
- Verification:
  - Signature verified with `apksigner` against official upload certificate `09340f795faa304bb7503055ba9ec8356814986df3ef9ca07f21ccab72ecdf71`.
  - Secret scan (`node scripts/scan-apk-secrets.mjs`) verified zero server secrets in the APK.
  - Manifest badging verified `versionCode='13'` and `versionName='1.0.10'`. Release documentation recorded in `docs/releases/1.0.10.md`.

## November 29, 2026, 22:09 (Asia/Amman) · WebKit deferred-seek position restoration fix

- Production investigation of student `ramaali` (`6af9cdf447a4d67ede3d9e2c`) showed two factors behind videos resetting to `0:00` during playback:
  1. Device records showed `ramaali` (along with 59 active `ios` devices and 30 `android` devices) is still running `appVersion: "1.0.0"` (`capacitor://localhost/`, zero `index.html` / `/assets/*.js` fetches in Nginx), which still contains the pre-Nov-19 stream renewal reset bug every 4 minutes.
  2. In the updated `client/src/components/VideoPlayer.jsx`, `onLoadedMetadata` called `completeRestore(video)` synchronously at `readyState === 1`, and `onTimeUpdate` cleared `restoring.current` whenever `!video.paused && video.readyState >= 2`. On WebKit/iOS Safari, assigning `currentTime` at `HAVE_METADATA` (`readyState === 1`) before the first frame/seekable range settles can leave `currentTime === 0` with `seeking === false`, causing `completeRestore` to overwrite `playback.current.position` with `0` and resume from `0:00`.
- Fix in `client/src/components/VideoPlayer.jsx`:
  - Added `restoreTarget(video)` and `restoreAttempts` ref; guarded `completeRestore(video)` and `onTimeUpdate` so `restoring.current` is never cleared and `playback.current.position` is never overwritten with `0` while `target > 1.5` and `Math.abs(video.currentTime - target) > 1.5`.
  - Waits for `readyState >= 2` (`onLoadedData` / `onCanPlay`) to re-apply the seek if WebKit ignored the `loadedmetadata` seek.
- Verification:
  - Client ESLint passed cleanly (0 errors/warnings); all 20 tests in `client/tests/video-player.browser.test.mjs` passed, including a new regression test simulating WebKit ignoring `currentTime` at `HAVE_METADATA`.
  - Production build (`vite build`) completed in 2.81s; synced iOS assets (`npx cap sync ios`); deployed `/opt/lms/client/dist` atomically under `/root/lms-releases/20261129-webkit-restore-seek/` (entry SHA-256 `fa00ffc52b553c3170fba5332f72258fb42ec499ba4b7b0bac4b983b81c3939e`).
  - `lms-api`, `mongod`, `nginx` active; health check and public HTTPS `https://students-alahliyaa.com/` returned 200 OK. Installed native `1.0.0` apps still require an app update to receive website/player changes.

## November 30, 2026, 22:14–22:15 (Asia/Amman) · Refresh appVersion tracking & old Android session logout

- Production inspection showed that `AuthService.refresh()` did not read `x-app-version` or `x-client-platform`, leaving `Device.appVersion` frozen at an older login version (`1.0.0` or `1.0.9`) whenever users updated Android or reloaded Web / `FekerDesktop` (`1.0.10`) using an existing refresh session. Separately, live Nginx `OPTIONS` preflight traffic confirmed installed App Store iOS apps (`1.0.9` / `1.0.0`) still run local bundled assets from `capacitor://localhost`, since `ios.server.url` was added after the Nov 19 iOS `1.0.9` build.
- Updated `server/src/modules/auth/auth.controller.js` (`refresh`) and `AuthService.refresh()` (`server/src/modules/auth/auth.service.js`) to pass `x-client-platform` and `x-app-version` through to the pinned active `Device` record (`lastSeenAt`, `lastIp`, `appVersion`, `platform` when present) and `session.platform` on token refresh, preserving production's existing login/single-session policy. Added regression test coverage in `server/tests/auth.test.js`.
- Local verification: `server` ESLint passed (0 errors/warnings); all 60 tests across `server/tests/auth.test.js`, `devices.test.js`, `desktop-identity.test.js`, and `security-center.test.js` passed cleanly. (In an earlier full run, 6 chunk-link tests in `uploads.test.js` / `video-upload-resume.test.js` failed with Windows sandbox `EPERM` on `fs.link()` in temp storage; 281 passed.)
- Production deployment: Pre-install SHA-256 matched the Nov 19 baseline (`50d20208...` for `auth.controller.js`, `b18bf697...` for `auth.service.js`). Backups and hashes are saved under `/root/lms-releases/20261130-refresh-app-version/`. Installed `auth.controller.js` (`74f9cc58...`) and `auth.service.js` (`16b7701b...`), syntax-checked with `node -c`, and restarted `lms-api`.
- Ended 24 active `Session` records bound to `android` devices with `appVersion !== '1.0.10'` (`endReason: 'policy_relogin'`, preserving `Device` bindings) and wrote `SESSION_TERMINATED` audit entry `6b0dcb357abe6b9b81f57d17`, leaving 16 active `android@1.0.10` sessions untouched.
- Post-deploy verification: `systemctl is-active lms-api mongod nginx` all returned `active`, `https://students-alahliyaa.com/api/health` returned HTTP 200 (`{"status":"ok","version":"v1","env":"production"}`), and `POST /api/v1/auth/refresh` returned expected HTTP 401 `NO_REFRESH`.

## December 1, 2026, 19:57–20:00 (Asia/Amman) · Lesson attachment integrity & empty-lesson fallback

- Investigation of student `emansaad` failing to view `kidney summary PDF` (`6b0d4da1e30c93a47fcb4d3c`) in `general physiology` (`6afadc1a47a4d67ede3e7ac0`) confirmed the lesson was created with `type: "pdf"` and `fileAsset: null`, while `Kidney_Urine_Summary.pdf` (`6b0d4d58e30c93a47fcb4b3a`, `685,915` bytes, `%PDF-1.4`) had been uploaded 72 seconds earlier without being attached. Linked `6b0d4d58e30c93a47fcb4b3a` to `6b0d4da1e30c93a47fcb4d3c` in MongoDB (`matchedCount: 1`, `modifiedCount: 1`).
- Backend (`server/src/modules/courses/courses.service.js`): added `#validateLessonPayload` on `createLesson` and `updateLesson` to reject publishing (`isPublished !== false`) non-text lessons without their required resource (`LESSON_MISSING_ATTACHMENT`) and reject cross-course or deleted resource references (`INVALID_LESSON_RESOURCE`), while still allowing drafts (`isPublished: false`) to be saved before attaching.
- Frontend (`client/src/pages/teacher/tabs/CurriculumTab.jsx`, `client/src/pages/student/CoursePlayer.jsx`, `client/src/i18n/en.js`, `ar.js`): refreshed course resource lists when opening the lesson modal, added `Missing content` badges and a publish guard in `CurriculumTab`, and added a localized empty-content fallback (`cur.previewEmpty`) in `CoursePlayer` so students never see an unexplained blank area.
- Local verification: `server` ESLint passed; 68/68 tests passed across `lesson-attachments.test.js`, `free-lessons.test.js`, `completed-enrollment.test.js`, `idor.test.js`, `smoke.test.js`, and `auth.test.js`; `client` ESLint passed, `vite build` succeeded in 4.03s, and 17/17 client checks (`test:auth`, `test:passwords`, `test:identity`) passed.
- Production deployment: Pre-install SHA-256 matched baseline (`1bdf06d1...` for `courses.service.js`, `fa00ffc5...` for `client/dist/index.html`). Backups and hashes are under `/root/lms-releases/20261201-lesson-attachments/`. Installed `courses.service.js` (`b9b70b51...`) and atomic `client/dist` (`0b3e60b3...`, retaining previous `/assets/` bundles), restarted `lms-api`, and verified `systemctl is-active lms-api mongod nginx` (`active`), `https://students-alahliyaa.com/api/health` (HTTP 200), and `https://students-alahliyaa.com/` (HTTP 200).

## December 1, 2026, 21:32 (Asia/Amman) · Expired students retained on roster with strikethrough and headcount summary

- Backend (`server/src/modules/enrollments/enrollments.service.js`):
  - Updated `EnrollmentService.listStudents` to keep `'expired'` enrollments (`status: { $in: ['active', 'completed', 'expired'] }`) alongside active and completed students, and added a `summary: { total, active, expired }` aggregate across the course roster while preserving strict `WITHOUT_PAYMENT` filtering whenever `canSeePayments` is false.
  - Updated `EnrollmentService.removeStudent` so `'expired'` enrollments can also be removed cleanly (with `enrollmentCount: { $gt: 0 }`), and updated `EnrollmentService.expireStudentAccess` to restore `'completed'` (when `completedAt` is set) or `'active'` if an expiration date is cleared or extended into the future.
- Frontend (`client/src/pages/teacher/tabs/StudentsTab.jsx`, `client/src/i18n/en.js`, `ar.js`):
  - Added localized roster summary counts (`stu.rosterCounts`: `{total} total · {active} active · {expired} expired`), `stu.expired`, and `stu.expiredOn` keys.
  - Styled expired student names (`status === 'expired'` or past-due `expiresAt`) with `line-through` while leaving the recorded `amountPaid` un-struck next to the student for admins/owner.
- Local verification: `server` ESLint passed (0 errors); 36/36 backend tests passed across `payments.test.js`, `completed-enrollment.test.js`, `coteaching.test.js`, `jobs.test.js`, and `rbac.test.js` (including 2 new regression tests in `payments.test.js` verifying expired roster retention, `summary` counts, teacher money exclusion, reactivation, and removal); `client` ESLint passed (0 errors) and `vite build` succeeded in 3.72s.
- Production deployment: Pre-install SHA-256 of `/opt/lms/server/src/modules/enrollments/enrollments.service.js` matched baseline (`1bc063d10c6828349077f7cf13e12c7a9b31494cf6fa150b13f9d8399de92d90`). Backup archive saved under `/root/lms-releases/20261201-expired-students-roster/`. Installed `enrollments.service.js` (`c712a82d6bb29fc8867579ab06ae560acb8375d8501b0570b2cb3409ae075c31`), atomically swapped `/opt/lms/client/dist`, and restarted `lms-api` (listening on port `5000`).
- Post-deploy verification (`2026-12-01 21:32 +03`): `systemctl is-active lms-api mongod nginx` returned `active`, `https://students-alahliyaa.com/api/health` returned HTTP 200 (`{"status":"ok","version":"v1","timestamp":"2026-12-01T18:32:00.986Z","env":"production"}`), and `https://students-alahliyaa.com/` returned HTTP 200.

## December 1, 2026, 22:33 (Asia/Amman) · Separate enrollment record per term/code redemption after expiry

- Schema & migration (`server/src/models/Enrollment.js`, `server/src/migrations/008-enrollment-multi-term.js`):
  - Replaced the blanket unique `{ student: 1, course: 1 }` index with a lookup index `{ student: 1, course: 1, createdAt: -1 }` (`student_1_course_1_createdAt_-1`) and a partial unique index `uniq_live_enrollment_per_student_course` covering `status: { $in: ['active', 'completed'] }`, allowing students to hold historical `'expired'`/`'removed'` records (e.g., an expired midterm package) alongside a new live enrollment for the same course.
- Backend & Frontend (`server/src/modules/enrollments/enrollments.service.js`, `enrollments.controller.js`, `client/src/pages/teacher/tabs/StudentsTab.jsx`):
  - Updated `EnrollmentService.#enroll` to sweep any past-due live enrollment for `(studentId, course._id)` to `'expired'`, reject duplicate live enrollments (`ALREADY_ENROLLED`), and always create a new `Enrollment` record on re-enrollment instead of overwriting expired rows.
  - Added `#findRosterEnrollment` with optional `?enrollmentId=` query scoping across `recordPayment`, `removeStudent`, and `expireStudentAccess`, guarded un-expiry against conflicting active enrollments (`ALREADY_ENROLLED`), updated `StudentsTab.jsx` to pass `enrollmentId: e._id` on row actions, and scoped `toggleFavorite` / `recomputeProgress` to live enrollments (`status: { $in: ['active', 'completed'] }`).
- Local verification: `server` ESLint passed; 37/37 tests passed across `payments.test.js`, `completed-enrollment.test.js`, `coteaching.test.js`, `jobs.test.js`, and `rbac.test.js` (including a new multi-term test verifying an expired `mid` student redeeming a `final` code creates a separate `active` record while keeping the crossed-out `mid` row, combined revenue, restored course access, conflict checks, and per-row `?enrollmentId=` actions); `client` ESLint passed and `vite build` succeeded in 3.24s.
- Production deployment & index sync: Pre-install SHA-256 matched baseline (`094e90f6...` for `Enrollment.js`, `c712a82d...` for `enrollments.service.js`, `894a2800...` for `enrollments.controller.js`); backups saved under `/root/lms-releases/20261201-multi-term-reenroll/`. Installed updated server files (`c7920986...`, `b6a73210...`, `61e9bda4...`, `58210624...`), atomically swapped `/opt/lms/client/dist`, executed `008-enrollment-multi-term` (dropped `student_1_course_1`, synced `student_1_course_1_createdAt_-1` and `uniq_live_enrollment_per_student_course`), and restarted `lms-api`.
- Post-deploy verification (`2026-12-01 22:33 +03`): `systemctl is-active lms-api mongod nginx` returned `active`, Node listening on port `5000`, `https://students-alahliyaa.com/api/health` returned HTTP 200 (`{"status":"ok","version":"v1","timestamp":"2026-12-01T19:33:35.151Z","env":"production"}`), and `https://students-alahliyaa.com/` returned HTTP 200.

## December 2, 2026, 14:12 (Asia/Amman) · Video `/stream` rate-limit exemption & 30-minute stream token TTL

- Production investigation of student `ahmadmanasrah` (`6b0efed09337180e9b2a04c4`, `FekerDesktop/1.0.0`, IP `149.200.240.128`) and live Nginx `access.log` showed the VPS was healthy (`load average: 0.07`, `16 GiB` RAM free, fast-start MP4 `moov` at byte `32`), while video playback lag stemmed from two application causes:
  1. `generalLimiter` (`300 req/min` per IP) did not skip `/api/v1/videos/:id/stream`, causing HTTP `429 RATE_LIMITED` lockouts during range-request bursts (`ahmadmanasrah` hit a `429` burst at `01:50:35–01:51:25 +03`, and over `5,170` `/stream` requests across students returned `429` in `access.log`).
  2. `issueStreamToken` used a `300s` (5-minute) TTL, causing `VideoPlayer.jsx` to replace `<video src>` every 4 minutes and force a decoder reset + `moov` re-download.
- Backend (`server/src/middleware/rateLimiters.js`, `server/src/modules/videos/videos.routes.js`, `server/src/modules/videos/videos.service.js`):
  - Excluded `VIDEO_STREAM_PATH` from `generalLimiter` and mounted a dedicated `streamLimiter` (`3,000 req/min` per IP + `videoId`) on `GET /api/v1/videos/:videoId/stream`.
  - Increased `STREAM_TOKEN_TTL_SECONDS` in `issueStreamToken` from `300` to `1800` (30 minutes, so `VideoPlayer.jsx` renews every 29 minutes instead of every 4 minutes; `stream()` continues checking `session.isActive` per Range request).
- Local verification: `server` ESLint passed (`0` errors); `81/81` tests passed across `ratelimit.test.js`, `video-stream.test.js`, `video-views.test.js`, `free-lessons.test.js`, and `smoke.test.js` (including new checks for `320` stream requests not returning `429` or starving `/courses/catalog`, and `expiresInSeconds: 1800`).
- Production deployment: Pre-install SHA-256 matched baseline (`ec6ce07b...` for `rateLimiters.js`, `4ef222e4...` for `videos.routes.js`, `73f68dd1...` for `videos.service.js`); backups saved under `/root/lms-releases/20261202-video-lag-fix/`. Installed updated files (`37af0844...`, `6c38950d...`, `8aa29c22...`), syntax-checked with `node -c`, and restarted `lms-api`. No client rebuild was required.
- Post-deploy verification (`2026-12-02 14:12 +03`): `systemctl is-active lms-api mongod nginx` returned `active`, `https://students-alahliyaa.com/api/health` returned HTTP `200`, `https://students-alahliyaa.com/` returned HTTP `200`, and an unauthenticated stream probe returned expected HTTP `401`.
