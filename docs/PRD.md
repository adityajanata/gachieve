# PRD: Gachieve

Draft v0.2 · Data: Genshin Impact achievements, v1.0 through v7.1

## 1. Summary

A website where Genshin Impact players track which achievements they have earned, search the full list, and open a how-to tutorial for each one. Two features set it apart from similar sites: **a tutorial modal on every achievement card** (text or video, managed by staff) and **bulk marking by name or by name + stage, with an inquiry step before anything is saved**.

## 2. Goals and Non-Goals

**Goals**

- Fast achievement tracking that works without an account.
- Progress stored safely in the cloud for signed-in users.
- Per-achievement tutorials in Indonesian and English, managed through the Studio area.
- Bulk import of progress with a validation (inquiry) step so users see exactly what will change.

**Non-Goals (v1)**

- Automatic sync with the game account (no official API). Detection from a shared screen, which the user confirms, is not a sync (Decisions Log 78).
- Social features (comments, leaderboards).
- Public tutorial submissions from Travelers or Guests.

## 3. Roles and Permissions

| Role | Tracking | Progress storage | Browse tutorials | Write tutorials | Earns points and badges | Manage users and roles |
| --- | --- | --- | --- | --- | --- | --- |
| Guest | Yes | Browser localStorage (lost if cache is cleared) | Yes | No | No | No |
| Traveler | Yes | Cloud (MySQL) | Yes | No | No | No |
| Contributor | Yes | Cloud (MySQL) | Yes | Yes (draft and submit for review) | Yes | No |
| Administrator | Yes | Cloud (MySQL) | Yes | Yes (publish directly, approve, reject, delete) | No | Yes |

- A new Google sign-in becomes a **Traveler** by default. The first Administrator is the project owner; an Administrator promotes Travelers to Contributors (or other Administrators) from the Users page.
- Role checks always happen on the server. Hiding a button in the UI is never treated as access control.
- Only Administrators can approve, reject or publish tutorials. Contributors can only draft and submit for review.

## 4. Data Source (Single Source of Truth)

The `data/` folder holds `achievements.id.json` and `achievements.en.json`. They are the base for the whole app.

**Fields per item**: `id` (array, one id per stage), `name`, `achievementGroupId`, `achievementGroupName`, `isHidden`, `sortOrder`, `stages`, `stage1..stageN` (`title`, `description`, `progress`, `reward`), `version`, and `dupealias` (only for duplicate titles).

**Data rules**

- Both files must contain exactly the same set of ids. The achievement key is the **first stage id** (`id[0]`), because names differ between languages.
- Progress is stored per **stage id** (for example 80212, 80213, 80214).
- The JSON files are read-only for the app. They change only through a data update, never through the Studio area. Updates are pulled manually from theBowja/genshin-db with a local Node script that lives outside this project, and the resulting files are placed in \`data/\` by hand.
- A validator script checks: same ids in both files, `stages` matches the number of `stageN` keys, and no duplicate ids.
- All achievements are shown, hidden or not, since the goal is tracking what the player already earned.

**`{param0}` rendering**

Descriptions such as "Survive {param0} points of DMG..." take the number from that stage's `progress` field. Each stage therefore shows its own value (30, 150, 300). Descriptions without a placeholder are shown as they are.

**Version updates**

The data is fetched from theBowja/genshin-db. New game versions only append new ids; existing ids never change, so saved progress and tutorials stay valid. The validator runs on every data refresh.

**Display notes**

When a stage title differs from the achievement name (for example stage 3 of "Zoo Tycoon"), the stage title is shown next to that stage and is searchable; a match opens the achievement. `dupealias` is never displayed; it only helps tell duplicate-name achievements apart in the Ambiguous list of bulk mark.

## 5. Features

### 5.1 Achievement List and Cards

- Each card shows title, description, reward, release version, group, and a Hidden badge.
- Multi-stage achievements have one checkbox per stage. **Stages are dependent**: checking stage 3 also checks stages 1 and 2; unchecking stage 1 also unchecks stages 2 and 3.
- Filters: group, version, status (done, partial, not done), hidden, multi-stage, has tutorial. v1 ships a subset, with partial named On progress (Decisions Log 45).
- Summary stats: total completed, Primogems earned and remaining, percent per group.

### 5.2 Search

- Searches achievement titles, stage titles and descriptions in the active language, so a stage whose title differs from the achievement name (for example stage 3 of "Zoo Tycoon") is found too.
- Client-side fuzzy search with debounce, no page reload.

### 5.3 Language Toggle

- ID (default) and EN, top right corner, remembered in localStorage.
- Progress is language-independent because it is keyed by id.

**Interface text**

- Buttons stay in English in both languages.
- Labels, headings and hints follow the language toggle (ID or EN), from translation files in `assets/js/i18n/`.

### 5.4 Progress: Guest and Signed-in

- **Guest**: localStorage, format `{ version, updatedAt, done: { [stageId]: timestamp } }`.
- **Signed-in**: Google sign-in, progress saved to MySQL per user.
- **First sign-in merge**: local progress is merged into the cloud (union only, nothing in the cloud is removed). The user sees a summary and confirms before the merge.
- JSON export and import as a manual backup, in the Bulk Mark drawer. Import only adds progress (union, stage cascade applied, unknown ids skipped) and can be undone like a bulk action.

**Sync behavior**

- Every check or uncheck updates the screen **immediately** (optimistic) and is sent to the server right away for signed-in users. Guests write to localStorage immediately.
- If saving fails, including when offline, the screen is rolled back and a message is shown. A rollback covers the whole stage cascade (for example checking stage 3 that also checked stages 1 and 2).

### 5.5 How To Achieve Tutorials

- Each card has a "How to get" button, enabled only when a **Published** tutorial exists.
- The button opens a **modal** with a **text** tutorial (rich text and images) and/or a **video** tutorial (embedded).
- Tutorials attach to the achievement (`id[0]`). Per-stage notes are not part of version 1: the `stage_notes` column exists but stays empty (Decisions Log 46).
- Tutorials are **multi-language (ID and EN)**. Only one language is required. If the active language has no content, the modal shows a default notice that the tutorial is not yet available in that language.
- **Mobile friendly and light**: video uses a click-to-load facade (thumbnail first, iframe only after a tap) with a responsive 16:9 container; images are lazy-loaded, responsive, and capped in width; the modal is full-screen on small devices.
- Tutorials are written in a **TinyMCE** rich-text editor (see 5.7) by Contributors and Administrators.
- Every published tutorial also has its own public page per language, `/id/tutorial/{achievement id}/{slug}` and `/en/tutorial/...`, rendered on the server so search engines can index it, plus a hub page per language that lists them all (Decisions Log 68). The modal links to it with **Open Page**.

**Tutorial content rules**

- One YouTube video link per language: one for ID and one for EN. Version 1 supports **YouTube only**, through a provider allowlist that can be extended later.
- If only one video exists, it is shown in **both** languages. In the language that does not own the video, a note in the language of the page being viewed says the video is available in the other language. Example: a video only in ID shows in the EN view with an English note saying it is available in Indonesian; a video only in EN shows in the ID view with an Indonesian note saying it is available in English.
- **Submit for Review** requires at least one language that has text or a video.

### 5.6 Bulk Mark

Opened from a "Bulk Mark" button. Two input modes, both followed by a mandatory **Inquiry** step.

**Mode A: by name (plain title)**

- One title per line. Lines are validated independently of each other.
- A match marks every stage of that achievement.

**Mode B: by name + stage (JSON)**

```json
[
  { "name": "Lilin Menyala di Tengah Angin", "stage": 2 },
  { "name": "Petualang Belantara Berkilauan", "stage": 3 }
]
```

- `stage` means "mark up to this stage", consistent with dependent stages. The highest stage number in the data (3) means completed, so it is also valid for an achievement with 1 stage (Decisions Log 94).
- The format itself is validated first: JSON syntax, required keys, `stage` is an integer within the achievement's stage count, or 3 for completed. Errors point to the exact item.
- An AI answer can be pasted whole: the JSON arrays are taken out of the text around them, several arrays are joined, and a comma after the last item is accepted. JSON that is cut off or broken refuses the whole input (Decisions Log 90).
- A sample format button fills the textarea with the example above. It shows only while the textarea is empty.

**Inquiry step (no data is changed here)**

After the user submits input, the system checks it and shows a report:

| Result | Meaning |
| --- | --- |
| Found | Matches exactly one achievement (and a valid stage in Mode B) |
| Suggested | No achievement has that name, but up to 3 have a similar one; the user picks one or none |
| Not found | No achievement has that name or a similar one; each missing name is listed |
| Ambiguous | More than one achievement matches; the user picks one |
| Invalid format | Mode B only: malformed JSON or bad `stage`; shows where |
| Already done | Found, but already marked; skipped on apply |

- Matching is case-insensitive, trims spaces, and normalizes quotes. It uses the active language first, then the other language as a fallback. A name that differs only in punctuation still matches; one with a typo, or a stage title, becomes a suggestion.
- The user can fix the input and re-run the inquiry as many times as needed.
- The report can be corrected in place: a Found item can be unchecked, and the stage of every multi-stage achievement can be changed, also of one that is already done up to a lower stage (Decisions Log 92). An achievement listed twice shows once, with its highest stage.
- **Apply** only processes Found items and the choices the user made. Items the user unchecked are left out for good. Everything else is never silently dropped: it stays visible in the report, and after Apply it stays in the input. If saving fails, the input and the report stay as they were.
- The last bulk action can be undone. Undo removes only what that action added, and a stage stays when a later stage of the same achievement is still done, because stages are dependent.

**Limits and where it runs**

- The Inquiry step runs in the browser against the already loaded JSON, so it puts no load on the server. Apply sends only stage ids, and the server re-validates every id against the JSON before saving.
- Maximum items per bulk action is a config value (`bulk_max_items`, default 2000, higher than the number of achievements so "mark everything" still works), on top of the 1 MB request body cap. Above the limit the user gets a clear message and nothing is processed.

### 5.6a Achievement Detection

- Desktop Chromium browsers only, and only while an Administrator has it switched on in Settings (Decisions Log 78).
- **Auto-Detect** opens a short guide (the game must run borderless, not fullscreen); **Start Monitor** asks the browser to share the Genshin window. **Stop**, or the browser's own control, ends it.
- Each banner the game shows becomes a card with **Confirm** and **Dismiss**, in the middle of a blurred page. Cards stack, oldest in front. Nothing is marked without Confirm.
- **Detection history** keeps the last 50 detections, in the account when signed in and in the browser for a Guest, so a card dismissed by mistake can be opened again. It also lists the last 50 monitor sessions: start, end and why the monitor stopped (Decisions Log 79, 83).
- The picture is read in the browser and never sent or stored.

### 5.7 Studio and Tutorial Review Workflow

The Studio (`/studio`) is available to Contributor and Administrator, with different scopes. Pages only Administrators can open sit under an "Admin" heading in its nav.

- **Dashboard** (Administrator): signed-in user count, tutorial counts per status, achievements without a tutorial.
- **All Tutorials** (Contributor, Administrator): a WordPress-style list of every achievement id in the SSoT JSON, showing ID and EN names, tutorial status, last editor and date, with search, a status filter and an **Edit** button that opens the edit page.
- **Edit Tutorial** (Contributor, Administrator): ID and EN tabs, TinyMCE editor, video embed field, live modal preview, **Save Draft** and **Submit for Review**.
- **Approvals** (Administrator only): queue of tutorials waiting for review, side-by-side preview, **Approve** and **Reject** (with required reason). Several queued tutorials can be approved or rejected at once, up to 30 (Decisions Log 61, 75).
- **Users** (Administrator): list of signed-in users with avatar, top badge, role, join date, completed count; change roles. The writer agent Charlotte is listed too; its role is fixed and it cannot be deleted, only disabled (Decisions Log 62).
- **Analytics** (Administrator): tutorial views per language, from the tracker modal and the public page, and the on-page SEO rating of every live tutorial (Decisions Log 88).

**Status workflow**

| Status | Set by | Next step |
| --- | --- | --- |
| Draft | Contributor saves | Contributor continues, or submits for review |
| Pending Review | Contributor clicks Submit for Review | Appears on the Approvals page |
| Published | Administrator approves | Visible to everyone in the card modal |
| Rejected | Administrator rejects with a reason | Returns to All Tutorials; the Contributor sees the reason, edits the same version (it returns to Draft), and resubmits |

- A reject always requires a reason (textbox), stored with the reviewer and time, and shown to the Contributor on the Edit page.
- Every status change is recorded in a review log (who, when, from, to, reason). When a new version is approved, the previously live version becomes Replaced: kept for history, never shown.
- Administrators publish directly with no approval step: the edit page shows a Publish button instead of Submit for Review. A Contributor can Withdraw a Pending Review version back to Draft; while it is pending, the editor stays locked unless it is withdrawn. A draft belongs to its creator: other Contributors cannot take it over (Administrators can), and points go to the version's creator. The version row is created at the first Save, not when the editor opens.
- Editing a Published tutorial creates a new version (Draft, then Pending Review). The live version stays visible until the new one is approved. If the new version is rejected, the live version stays visible; the Contributor sees the reason and can revise and resubmit.

**TinyMCE editor**

- Basic formatting: bold, italic, underline, strikethrough, text color, background color, headings, lists, quotes, links, and code.
- Pasted or dragged images are uploaded automatically to `uploads/YYYY/MM/DD/` and inserted as responsive images.
- Self-hosted in \`assets/js/vendor/tinymce/\` (no CDN, no API key); the editor config lives in one shared file used by every edit page.

**Edit locking**

- Only one person can edit a tutorial at a time. Each tutorial has a lock (`is_locked`, `locked_by`, `locked_at`, `last_activity_at`). Opening Edit Tutorial acquires the lock when it is free. While it is held, anyone else sees "Being edited by (name)" and cannot open the editor.
- The lock is released (`is_locked` back to false) on Save, Submit for Review, Cancel, or timeout.
- **Inactivity timeout**: 10 minutes without activity (typing, editor changes, save). With 2 minutes left, a popup warns that the session will be disconnected and the lock released; any interaction or a "Keep editing" button resets the timer. At timeout the lock is released.
- The editor sends a periodic heartbeat while it is open and active. Because a crashed tab cannot release its own lock, the server never trusts the flag alone: a lock counts as free when `is_locked` is false **or** `last_activity_at` is older than the timeout.
- The timeout (10 minutes) and warning (2 minutes) are configuration values, not hardcoded. At timeout, the editor content is autosaved as a draft before the lock is released, so nothing the Contributor typed is lost. An Administrator can force unlock any tutorial from All Tutorials.

### 5.8 Contributor Points and Badges

Contributors earn points for approved tutorial work and unlock badges with titles at point milestones, similar to Facebook's contributor levels. **No point value, badge title or threshold is hardcoded.** Everything is data, seeded from defaults and editable by an Administrator.

**Point rules (defaults, all editable)**

| Event key | Default points | Awarded when |
| --- | --- | --- |
| `tutorial_published_new` | 10 | A tutorial for an achievement with no live tutorial is approved |
| `tutorial_published_update` | 3 | A new version of an already published tutorial is approved |
| `translation_added` | 5 | An approved version adds a language that the live version did not have |

**Badge milestones (defaults, all editable)**

| Badge key | Title | Minimum points |
| --- | --- | --- |
| `wayfinder` | Wayfinder | 10 |
| `trailblazer` | Trailblazer | 50 |
| `seasoned_guide` | Seasoned Guide | 150 |
| `master_cartographer` | Master Cartographer | 400 |
| `legend_of_teyvat` | Legend of Teyvat | 1000 |

**Rules**

- Points are granted only when a version is **approved**, never on submit, so spam does not earn anything.
- Each reward is recorded once in a point ledger, unique per user, event and version, so approving twice never double-counts. A user's total is always the SUM of their ledger entries; no cached total is stored.
- If an approved version is later removed, a negative ledger entry reverses its points. A badge, once awarded, is kept.
- Administrators and the writer agent (Decisions Log 62) do not earn points.
- When a total crosses a badge threshold, the badge is awarded automatically in the same database transaction, and the Contributor sees a congratulation notice until it is marked as seen.
- The current badge title shows next to the Contributor's name in All Tutorials and as credit in the tutorial modal. The profile shows total points, earned badges, and progress to the next badge.

**Parameterization**

- Rules and badges live in the tables `point_rules` and `badges`, seeded from `database/seed_points.sql`.
- An Administrator-only **Points Settings** page edits point values, badge titles, thresholds, order, an active toggle, and how each badge looks: icon, color, and an optional gradient with its angle (Decisions Log 95).
- One points service in `includes/` is the only code that reads rules, writes the ledger and awards badges. Nothing else computes points.

### 5.9 Accounts

- **Display name**: the public name shown in tutorial credits. It defaults to the Google name and the user can change it.
- **Disabled accounts**: an Administrator can disable an account (`is_active` off); it can no longer sign in.
- **Becoming a Contributor**: only an Administrator promotes a Traveler, from the Users page. There is no request flow in version 1.
- **Deleting an account** removes the user's progress, points, badges, bulk history and detection history. Tutorials the user wrote stay, and their author is shown as **Deleted Account**.

## 6. Architecture and Tech Stack

| Area | Decision |
| --- | --- |
| Frontend | HTML + CSS (design tokens in `app.css`, no framework) + JavaScript, libraries from CDN; font Poppins; GSAP (Decisions Log 37, 52); tippy.js with Popper for Studio tooltips, self-hosted (Decisions Log 59) |
| Rich text | TinyMCE, self-hosted in \`assets/js/vendor/tinymce/\`, for the tutorial editor |
| Backend | PHP 8.3 native (minimum 8.3.36, which patches php2shell, or a distribution build with the patch backported; Decisions Log 63) with PDO |
| Database | MySQL (local with XAMPP first, then cPanel or InfinityFree) |
| Auth | Sign in with Google (Google Identity Services); the PHP backend verifies the ID token and creates a session |
| Achievement data | Static JSON in `data/`, loaded by the client and cached |
| Media | Tutorial images in `uploads/YYYY/MM/DD/`; tutorial videos are embeds only (the Bulk Mark guide clip is a self-hosted file, Decisions Log 81) |
| Hosting | Local XAMPP now; deploy later after it works locally |

No Node on the server. `node_modules` is only used locally for data preparation if needed.

## 7. Database (MySQL)

| Table | Purpose | Key columns |
| --- | --- | --- |
| `users` | Signed-in accounts | id, google\_sub (unique), email, name, display\_name, avatar, role (traveler, contributor, administrator), is\_active, created\_at |
| `progress` | Completed stages per user | user\_id, stage\_id, completed\_at (unique on user\_id + stage\_id) |
| `tutorials` | One row per achievement | id, achievement\_id (unique), live\_version\_id (nullable), is\_locked, locked\_by, locked\_at, last\_activity\_at, created\_at |
| `tutorial_versions` | Every draft and published revision | id, tutorial\_id, version\_no, status (draft, pending\_review, published, rejected, replaced), created\_by, submitted\_at, published\_at |
| `tutorial_translations` | Content per language, per version | version\_id, lang (id or en), body\_html (sanitized), video\_provider, video\_id, video\_channel\_name and video\_channel\_url (migration 0002, Decisions Log 74), stage\_notes (JSON); a language may be absent |
| `tutorial_reviews` | Review log | id, version\_id, from\_status, to\_status, actor\_id, reason, created\_at |
| `point_rules` | Configurable point values | event\_key (unique), points, is\_active |
| `badges` | Configurable milestones | badge\_key (unique), title, icon, color\_from, color\_to (null without a gradient) and gradient\_angle (migration 0007, Decisions Log 95), min\_points, sort\_order, is\_active |
| `point_ledger` | Every point change | id, user\_id, event\_key, entry\_type (award or reversal), points (negative for reversal), version\_id, achievement\_id (migration 0003, Decisions Log 77), created\_at (unique on user\_id + event\_key + version\_id + entry\_type) |
| `user_badges` | Badges earned | user\_id, badge\_id, awarded\_at, seen\_at (null until the notice is seen) |
| `uploads` | Tutorial image tracking | id, path, mime, size, uploaded\_by, version\_id (nullable, provenance only), created\_at |
| `bulk_history` | Last bulk action, for undo | id, user\_id, stage\_ids (JSON), created\_at |
| rate\_limits | Fixed-window request counters for rate limiting (no Redis needed) | rate\_key (SHA-256 of action + IP or user id, primary key), window\_start, hits; old rows purged daily |
| admin\_audit\_log | Trail of Administrator actions: force unlock, role change, disable or delete account, delete tutorial, points settings, image cleanup, feature switches | id, actor\_id, actor\_name (snapshot), action, target\_type, target\_id, detail (JSON), created\_at |
| schema\_migrations | Which migration files were applied on top of the v1 baseline | version (primary key), applied\_at |
| detection\_history | Last 50 Auto-Detect detections per user (migration 0005, Decisions Log 83) | id, user\_id, client\_id (UUID, unique per user), detected\_at, targets (JSON), stage\_id (null until confirmed) |
| detection\_sessions | Last 50 Auto-Detect monitor sessions per user (migration 0005, Decisions Log 83) | id, user\_id, client\_id (UUID, unique per user), started\_at, last\_seen\_at, ended\_at, stop\_reason |
| feature\_flags | Features an Administrator switches on or off in Settings (migration 0004, Decisions Log 78) | feature\_key (primary key), is\_enabled, updated\_at |
| tutorial\_views | Tutorial views per day, with nothing about who opened them (migration 0006, Decisions Log 88) | achievement\_id, lang, source (modal, page), view\_date (UTC) (primary key on all four), views |

## 8. Security Requirements

- **SQL injection**: every query uses PDO prepared statements with bound parameters. No string concatenation or interpolation of user input into SQL, ever. Emulated prepares are turned off.
- **XSS**: all output is escaped by context (HTML, attribute, JS, URL). User-supplied text is never inserted with `innerHTML`; the client uses `textContent`. Tutorial rich text is sanitized against an allowlist on save and again on render.
- **Video embeds**: only the provider and video id are stored; the embed URL is built server-side from an allowlist of providers.
- **Sessions**: HttpOnly, Secure (in production), SameSite cookies; session id regenerated on login.
- **CSRF**: token on every state-changing request, except the view counter, which checks the origin of the request instead (Decisions Log 88).
- **Authorization**: role checked server-side on every endpoint; Guest actions never touch the database.
- **Input validation**: type, length and range checks on every API input, including bulk mark payloads (maximum size per request).
- **Other**: Content-Security-Policy header, rate limiting on login and bulk endpoints, generic error messages to the client with details only in server logs.
- **Rate limiting**: fixed-window counters in the `rate_limits` table, keyed by a hash of action plus IP (or user id when signed in); raw IPs are never stored. Applies to login, progress writes, bulk Apply, uploads and tutorial saves, with limits kept in config.
- **Audit trail**: sensitive Administrator actions are written to `admin_audit_log` with an actor name snapshot, so entries survive account deletion.
- **Time**: every DATETIME is stored in UTC (the connection runs with `time_zone = '+00:00'`); local time is applied only when displaying.

**Uploads and rich text**

- Image uploads accept only JPEG, PNG, WebP and GIF, checked by real MIME type (not file extension), with a size limit. Files are renamed with random names and stored under `uploads/YYYY/MM/DD/`.
- The `uploads/` folder never executes scripts (PHP disabled there through server config) and only Contributors and Administrators with a valid session and CSRF token can upload.
- Tutorial HTML is sanitized on the server with an allowlist (tags, attributes, safe URL schemes) before saving, and treated as untrusted on render.

**Image cleanup**

- Each upload records the version being edited (`version_id`) as provenance only. Versions copy content from each other, so one image can be used by many versions, and `version_id` never decides deletion.
- An Administrator-only **Clean unused images** action scans every version's `body_html`, then deletes files that nothing references and that are older than 24 hours (grace period for unsaved drafts).

## 9. Code and Folder Conventions

- Keep the code tidy and easy to maintain. One module per responsibility; no duplicated code or functions.
- If a new function looks similar to an existing one, **ask first** (reuse or extend), or give it a clearly unique name, id and class.
- Unique, descriptive ids and CSS classes; shared UI pieces (modal, toast, card) are built once and reused.
- `assets/` contains exactly three folders: `js`, `css`, `img`.

### 9.1 Folder Structure (v1, draft for review)

The project root is the web root (InfinityFree only gives `htdocs/`, so there is no folder above it to hide code in). Private folders are closed with `.htaccess` instead.

```
genshin-achievements/
├── index.php                  Tracker page (Guest and signed-in)
├── privacy.php                Privacy policy, ID and EN in one page (Decisions Log 67)
├── tutorial.php               Public page of one tutorial, served as /{lang}/tutorial/{id}/{slug} (Decisions Log 68)
├── tutorials.php              Tutorial hub per language, served as /{lang}/tutorial/ (Decisions Log 68)
├── category.php               Public page of one category, served as /{lang}/category/{id}/{slug} (Decisions Log 69)
├── categories.php             Category index per language, served as /{lang}/category/ (Decisions Log 69)
├── robots.php                 Served as /robots.txt (rewrite), built from config (Decisions Log 64)
├── sitemap.php                Served as /sitemap.xml (rewrite), built from config (Decisions Log 64)
├── .htaccess                  Security headers, deny dotfiles, deny private folders, robots, sitemap, tutorial and category page rewrites
├── .gitignore
├── README.md                  Local setup, import order, config keys
│
├── studio/                    Studio pages (HTML shells; data comes from api/)
│   ├── index.php              Dashboard
│   ├── tutorials.php          All Tutorials (Contributor, Administrator)
│   ├── editor.php             Tutorial editor with TinyMCE and lock
│   ├── approvals.php          Approval queue (Administrator)
│   ├── users.php              Users, roles, disable, delete (Administrator)
│   ├── points.php             Points Settings: rules and badges (Administrator)
│   ├── my-points.php          My Points (Contributor)
│   ├── audit.php              Audit log viewer (Administrator)
│   ├── analytics.php          Tutorial views and SEO rating (Administrator, Decisions Log 88)
│   ├── maintenance.php        Clean unused images (Administrator)
│   └── settings.php           Feature switches (Administrator, Decisions Log 78)
│
├── api/                       JSON endpoints, thin: check method, role, CSRF, rate limit → service → JSON
│   ├── auth.php               Sign in, sign out, current user, CSRF token
│   ├── progress.php           Load, set and unset stages; import guest progress
│   ├── bulk.php               Apply bulk mark, undo last
│   ├── detection.php          Auto-Detect history and monitor sessions (Decisions Log 83)
│   ├── tutorials.php          Public read of published tutorials, view counter
│   ├── editor.php             Open, save, submit, withdraw, heartbeat, release
│   ├── reviews.php            Approve, reject (Administrator)
│   ├── uploads.php            Image upload for TinyMCE
│   ├── users.php              Profile (display name, delete own account), admin user actions
│   ├── points.php             My points and badges, mark badges seen, settings (Administrator)
│   └── admin.php              Dashboard, analytics, force unlock, delete tutorial, audit log list, image cleanup,
│                              feature switches
│
├── includes/                  PHP only, denied from the web
│   ├── bootstrap.php          Autoloader, config, error handling, session, DB time zone
│   ├── config.php             Defaults (no secrets)
│   ├── config.local.sample.php
│   ├── config.local.php       Real secrets, git-ignored
│   ├── core/                  Config, Database, Session, Csrf, Request, Response,
│   │                          Validator, Logger, ApiError, Time
│   ├── auth/                  Auth, GoogleTokenVerifier, Policy (who may do what)
│   ├── services/              The only place with SQL:
│   │                          ProgressService, BulkService, TutorialService,
│   │                          LockService, ReviewService, PointsService,
│   │                          UploadService, UserService, AuditService,
│   │                          RateLimitService, FeatureService, DetectionService,
│   │                          AnalyticsService
│   ├── content/               AchievementCatalog (reads data/*.json for server checks),
│   │                          HtmlSanitizer, VideoEmbed, PublicPage (URLs, copy and
│   │                          search text of the public tutorial and category pages, footer About text),
│   │                          ModuleGraph (module list for modulepreload, Decisions Log 84),
│   │                          SeoCheck (on-page SEO rating, Decisions Log 88),
│   │                          BadgeStyle and badge-icons.json (badge look, Decisions Log 95)
│   ├── cli/                   Command line only: validate-data.php (data validator), create-agent.php and agent-submit.php (writer agent, Decisions Log 62), fill-video-channels.php (video credit, Decisions Log 74), build-icons.py (icon font, developer machine only, Decisions Log 85)
│   └── views/                 Shared page parts: head, header, footer (logo, links, About text), studio-nav, studio-page,
│                              public-open and public-close (shell of privacy, tutorial and
│                              category pages), bottom-nav (tracker), public-crumbs, public-not-found,
│                              public-pagination
│
├── assets/
│   ├── css/                   app.css (tokens, base reset, shared and tracker parts), studio.css,
│   │                          fonts.css, icons.css (generated), fonts/ (font files and licenses, Decisions Log 85)
│   ├── js/
│   │   ├── core/              api.js, i18n.js, storage.js, toast.js, modal.js, dom.js,
│   │   │                      checkbox.js, motion.js, theme.js, theme-init.js, lang-init.js, badge.js,
│   │   │                      tutorial-view.js, tutorial-views.js (view counter), sky.js, tooltip.js, image-viewer.js (tutorial images, Decisions Log 89), stack-cards.js, segmented.js, page-shell.js (header
│   │                      controls and the footer's ID | EN text swap, shared by every page)
│   │   ├── i18n/              labels.id.js, labels.en.js (content labels only)
│   │   ├── tracker/           catalog.js, search.js, progress.js, cards.js,
│   │   │                      bulk-mark.js, bulk-inquiry.js, bulk-json.js, name-match.js (similar names,
│   │   │                      shared by bulk mark and detection), backup.js, account.js,
│   │   │                      filters.js, category-nav.js, bottom-nav.js, summary.js,
│   │   │                      tutorial-modal.js, main.js, privacy.js (privacy page wiring),
│   │   │                      public-page.js (tutorial and category pages, hub and index),
│   │   │                      banner-init.js (classic script in head, before first paint:
│   │   │                      guest banner guess from localStorage, so it causes no layout shift),
│   │   │                      detect-ui.js, detect-capture.js, detect-banner.js, detect-ocr.js,
│   │   │                      detect-match.js, detect-queue.js, detect-history.js,
│   │   │                      detect-history-view.js (detection, Decisions Log 78, 79, 83),
│   │   │                      bulk-prompt.md (Bulk Mark AI prompt, owner-edited)
│   │   ├── studio/            shell.js, ui.js, dashboard.js, tutorials.js, editor.js,
│   │   │                      tinymce-config.js, lock.js, approvals.js, users.js,
│   │   │                      points.js, badge-editor.js, my-points.js, audit.js, maintenance.js,
│   │   │                      settings.js, analytics.js
│   │   └── vendor/            Self-hosted, never edited: tinymce/, tippy-6.3.7/,
│   │                          popper-2.11.8/, tesseract-7.0.0/, photoswipe-5.4.4/ (with licenses, and source
│   │                          maps where shipped)
│   └── img/                   logo-day.webp, logo-night.webp, footer-scene-day.webp,
│                              footer-scene-night.webp, primogem.webp, charlotte.webp,
│                              detect-example.webp (Decisions Log 80),
│                              select-achievements.mp4 (Decisions Log 81),
│                              favicon.svg, apple-touch-icon.png (Decisions Log 73)
│
├── data/                      achievements.id.json, achievements.en.json (SSoT, read-only, public)
├── uploads/                   YYYY/MM/DD/ tutorial images; .htaccess blocks script execution
├── database/                  Denied from the web
│   ├── create_database.sql    Local XAMPP only
│   ├── schema.sql             v1 baseline
│   ├── seed_points.sql
│   └── migrations/            0002_video_channel.sql (Decisions Log 74), 0003_ledger_achievement.sql (Decisions Log 77), 0004_feature_flags.sql (Decisions Log 78), 0005_detection_history.sql (Decisions Log 83), 0006_tutorial_views.sql (Decisions Log 88), 0007_badge_style.sql (Decisions Log 95) and later
└── storage/
    ├── logs/                  app.log; denied from the web, git-ignored
    └── sessions/              PHP session files (Decisions Log 71); denied from the web, git-ignored
```

### 9.2 Layering Rules

- One direction only: `studio/*.php` and `api/*.php` → `includes/services` → `includes/core`. Services never read `$_GET`, `$_POST` or the session directly, and never echo output; endpoints never write SQL.
- Each endpoint file covers one resource and dispatches on `?action=`; shared checks (method, role, CSRF, rate limit, JSON body) live once in `core/Request` and `auth/Policy`, not in each endpoint.
- Studio pages are HTML shells built from `includes/views/`; all data loads through `api/`, so the tracker and the Studio share one client (`assets/js/core/api.js`).
- Front-end JavaScript uses native ES modules (`type="module"`), no bundler. Each file exports one responsibility; `main.js` (tracker) and each Studio page file only wire modules together.
- The server re-reads `data/*.json` only through `AchievementCatalog`, cached in memory per request, to validate stage ids for progress and bulk Apply.

### 9.3 Naming

- PHP: one class per file, file name equals class name (`TutorialService.php`), `declare(strict_types=1)` everywhere; classes autoloaded from the `includes/` subfolders.
- JavaScript and CSS files: kebab-case (`bulk-mark.js`).
- HTML ids and custom CSS classes carry an area prefix so they never collide: `trk-` (tracker), `adm-` (Studio; the prefix predates the rename), `ui-` (shared pieces such as modal and toast).
- Database: snake\_case tables and columns (as in `schema.sql`); config keys in dot notation (`lock.timeout_minutes`).

## 10. Non-Functional Requirements

- The list holds roughly a thousand items: lazy or virtual rendering so it stays smooth on phones.
- Mobile first. Guests can use the site offline once data is cached.
- Accessible modals: focus trap, Esc to close, readable contrast.
- Portable deployment: configuration through one config file so moving from XAMPP to cPanel or InfinityFree only changes credentials and paths.

## 11. Decisions Log

No open questions remain. Decisions taken:

1. Tutorial statuses: Draft, Pending Review, Published, Rejected, Replaced.
2. One language is enough per tutorial; a missing language shows a default "not yet available" notice.
3. A new version of a Published tutorial never hides the live one; the live version is replaced only on approval, and stays if the new version is rejected.
4. Administrators publish directly without approval.
5. TinyMCE is self-hosted under `assets/js/vendor/`.
6. Login uses Sign in with Google (Google Identity Services); progress and tutorials live in MySQL.
7. Achievement ids are append-only (data from theBowja/genshin-db).
8. Roles are Guest, Traveler, Contributor, Administrator.
9. Contributor points and badges are fully parameterized in the database and edited from an Administrator-only Points Settings page.
10. When a new version is approved, the old live version becomes Replaced.
11. A rejected version is edited in place (back to Draft) and resubmitted; no new version is created.
12. Tutorials are edit-locked per tutorial, with a 10-minute inactivity timeout and a warning 2 minutes before release.
13. Badge notices are tracked with a seen flag.
14. Point totals are computed with SUM over the ledger; no cached column.
15. Uploads record `version_id` for provenance only; cleanup is an Administrator action that scans references.
16. Administrators can force unlock a tutorial.
17. On lock timeout, the editor content is autosaved as a draft.
18. A Contributor can Withdraw a Pending Review version back to Draft.
19. A draft belongs to its creator; other Contributors cannot take it over, Administrators can; points go to the creator.
20. The version row is created at the first Save.
21. Users have a changeable `display_name` (default: Google name) used for public credit.
22. Administrators can disable accounts (`is_active`).
23. Only Administrators promote Travelers to Contributors.
24. Deleting an account keeps its tutorials, shown as "Deleted Account".
25. One YouTube video per language in version 1; Submit for Review needs text or a video in at least one language.
26. Progress sync is optimistic: the screen changes at once and rolls back, including the stage cascade, if saving fails or the user is offline.
27. Technical text (buttons, error messages, validation messages) is always English; content text (labels, descriptions, hints, achievement data, tutorials) follows the ID/EN toggle.
28. Bulk mark Inquiry runs in the browser; Apply is re-validated on the server; maximum items per action is configurable (default 2000).
29. Stage titles that differ from the achievement name are shown and searchable.
30. A single video is shown in both languages, with a note in the viewer's language saying which language the video is in.
31. Achievement data is pulled manually with a local Node script and placed in `data/` by the project owner; the app only reads it.
32. Rate limiting uses a database table (`rate_limits`) because shared hosting has no Redis; Administrator actions are recorded in `admin_audit_log`.
33. Schema v1 is frozen: no `CREATE DATABASE` inside `schema.sql` (it imports unchanged on XAMPP, cPanel and InfinityFree), all times are UTC, and later changes ship as numbered migration files tracked in `schema_migrations`.
34. Only one open version (draft, pending review or rejected) can exist per tutorial; the database enforces it with a generated column and a unique key.
35. Every tutorial save checks that `locked_by` is the user saving; a stale tab whose lock expired and was taken by someone else gets an error and cannot overwrite. No extra column is needed.
36. Runtime is PHP 8.3, minimum 8.3.36 (the php2shell patch, CVE-2026-109618 and CVE-2026-109619), or an older distribution build with that patch backported (Decisions Log 63). No framework and no Composer dependencies in version 1.
37. The site is named **Gachieve** (renamed from Genshin Achievements, Decisions Log 66); visual rules live in DESIGN.md (white and sky blue, light and dark themes, soft rounded shapes, Poppins, Phosphor icons, GSAP only).
38. Every alert, toast, confirmation and prompt uses SweetAlert2, styled with the project tokens and called only through the shared toast and modal modules.
39. Guest progress in localStorage is merged into the account automatically after sign-in.
40. Export and Import live in the Bulk Mark drawer. Import only adds progress and can be undone.
41. Bulk Undo keeps a stage when a later stage of that achievement is still done.
42. Rate limit SQL lives in `services/RateLimitService`, not `core/`, because SQL belongs only in services.
43. For smooth overlays, backdrops have no blur and the page behind a dialog is not `inert`; the focus trap and `aria-modal` cover it.
44. `schema.sql` was corrected once before any deployment to match decisions 33 and 34, and is frozen from that baseline.
45. v1 filters are status, version, has tutorial and hidden, plus sort. Status is All, Done, On progress and Not done: On progress (same label in both languages) is a multi-stage achievement with some stages done but not all, and Not done still includes it. Has tutorial and hidden are independent on/off segments in one joined track. Version and sort are dropdown buttons that open a panel; sort applies on pick and the button names a non-default order (DESIGN 4.1).
46. Per-stage notes are left out of version 1. The `stage_notes` column stays empty, so they can return later without a migration.
47. An Administrator can delete a tutorial with `admin.php?action=delete_tutorial`; its points are reversed and badges stay.
48. A version a Contributor created still grants them points when an Administrator takes it over and publishes it. Administrators themselves earn none.
49. `translation_added` applies only to a new version of a live tutorial, so a new tutorial earns `tutorial_published_new` alone.
50. The editor Preview saves the draft first and shows what the server sanitized, so it matches what readers get.
51. The look is an open sky: a morning sky in light mode and a still night sky with stars in dark mode, drawn in CSS only. Panels are see-through; only the header blurs (it supersedes the "no blur" part of 43 for the header alone). Overlays and their backdrops stay solid and unblurred.
52. Tailwind CSS is removed. No utility was in use, and its base reset is replaced by a small reset in `app.css`. CDN libraries carry SRI hashes and the CSP lists their exact package paths.
53. The sky moves (supersedes "still" in 51): every star twinkles at its own random tempo at night, and clouds from svg-clouds 1.0.1 drift by day. Both are CSS loops in `core/sky.js` and `app.css`, fewer on phones, and stop under reduced motion. They are the one atmosphere animation allowed beside the feedback animations (DESIGN 2.9, 6).
54. Rewards show the Primogem image `assets/img/primogem.webp` (a PNG until 84) instead of a gold icon, and the `--primogem` color token is removed. It is the owner-approved exception to the no-game-art rule (DESIGN 1, 2.3).
55. The sticky header sits on layer 40 so its account menu covers the sticky filter bar (DESIGN 2.7).
56. While a category or a filter control narrows the list, the progress summary splits into two panels: all achievements, and the narrowed set with its own count, percentage, bar and Primogems. Search and sort never narrow it (DESIGN 3.6).
57. A user's email is shown only to that user and to Administrators: the user's own account menu and welcome toast, and, for Administrators, messages that name another user (Users page, lock and open version notices, force unlock). For everyone else the server sends `null` in those email fields and the message shows the name alone. Public places such as the tutorial author line never show an email (API 2, 3, 4.2).
58. The area for tutorial work and administration is called **Studio** and lives at `/studio` (the `studio/` folder; renamed from `admin/`). Contributors and Administrators share it; Administrator-only pages sit under an "Admin" heading in its nav. `api/admin.php` keeps its name because every action in it is Administrator-only (DESIGN 3.10, 4.5).
59. Studio tooltips use tippy.js 6.3.7 with Popper 2.11.8, self-hosted in versioned folders under `assets/js/vendor/` with their source maps and MIT licenses (moved off jsDelivr so DevTools can load the source maps under the CSP, and so the CSP lists fewer outside sources). The `.htaccess` caches versioned vendor folders for a year (a new version gets a new folder) and serves `.map` as JSON. They load on Studio pages only and called only through `core/tooltip.js`. Tooltips hold plain text, use the project tokens instead of tippy's own CSS and have no animation. The first one explains the editor's "Locked by you" status. When the lock times out, the lock lost popup adds a blue info callout saying the lock is released, whether the text was saved as a draft, and how to reopen (DESIGN 3.8, 3.9, 3.12).
60. The How To Achieve modal shows the credit above the video: "Published by" with the avatar, name, top badge, date and time of the first published version, and, once a later version is live, "Last edit by" on the right with the live version's author and time. `tutorials.get` adds `avatar_url` to each author and `first_published`; no schema change (API 4.1, DESIGN 4.3). The avatar is one shared piece, `core/avatar.js`, used by the account menu too.
61. Approvals has bulk approve (the last sentence is superseded by 75): a checkbox per queue row, "Select all on this page", and **Approve selected** in a sticky bar with one confirmation. The client calls the existing `reviews.approve` once per version, in order, so each version keeps its own checks; there is no bulk endpoint. A selection holds at most 30 versions (the `review` rate limit, API 6.1), kept across pages; the 31st tick is refused with a notice that names the limit. A rate limit stops the run, and versions that were not approved stay selected. Reject stays one at a time because each needs its own reason (DESIGN 4.5).
62. The writer agent is an account named Charlotte: role Contributor, email `charlotte@steambird.invalid`, picture `assets/img/charlotte.webp`, and `google_sub` `agent:charlotte`, which no Google id can match (they are digits only), so it has no sign-in path; `Auth::login` refuses it as well. The server knows it by the config key `agent.user_id` (set per server from `includes/cli/create-agent.php`), not by a schema change. It earns no points or badges; its title is always `agent.badge_title` ("Journalist"). Administrators cannot change its role or delete it (`FORBIDDEN`); Disable is its off switch. It submits through `includes/cli/agent-submit.php` (stdin JSON `{ achievement_id, content_input }`, the editor save shape), which runs open, save and submit as Charlotte through `TutorialService`, never takes over, and releases its lock on failure. On a VPS the script is the forced command of an SSH key (`command=...`, `no-pty`, `no-port-forwarding`), so the key cannot open a shell; there is no web endpoint or token. An Administrator still reviews every submission; the queue marks it with a robot chip. This replaces the earlier rule that the agent only writes draft files and a human presses Submit.
63. Distribution PHP builds keep their base version number while security patches are backported: Ubuntu 24.04 reports `8.3.6` (empty `PHP_EXTRA_VERSION`) although `8.3.6-0ubuntu0.24.04.13` and later carry `CVE-2026-109618_109619.patch`. The app cannot tell such a build from an unpatched one, so the bootstrap guard also accepts PHP older than 8.3.36 when the per-server config key `php.vendor_patched` is exactly `true` (default `false`). Set it in `config.local.php` only after `apt changelog php8.3-cli` lists both CVEs, and check again after any move to a new server or distribution release.
64. Search basics for the tracker page (M5). The per-server config key `app.url` holds the absolute public URL ending in `app.base_path` (for example `https://example.com/`); empty leaves out the canonical link, `og:url` and the sitemap. `includes/views/head.php` prints a meta description and Open Graph tags (`og:type`, `og:site_name`, `og:title`, `og:description`, `og:locale` `id_ID` with alternate `en_US`, `twitter:card` `summary`) only for pages that set `$pageDescription`, which is the tracker alone; its title is "Genshin Achievement Tracker | Gachieve" (Decisions Log 82) and its description is Indonesian, the default language. There is no `og:image` until an image that is not game art exists. Studio pages send `noindex, nofollow`. `robots.php` and `sitemap.php` in the root are served as `/robots.txt` and `/sitemap.xml` through `.htaccess`, so no domain is written into a file: robots disallows `studio/` and names the sitemap, and the sitemap lists the tracker with `lastmod` taken from the newer data file. `api/` and `data/` stay crawlable because the tracker renders from them, but send `X-Robots-Tag: noindex`. `mod_deflate` also compresses HTML, plain text, XML and SVG. The favicon is `assets/img/favicon.svg`, the Phosphor `wind` icon (bold, MIT) of the wordmark; a favicon cannot read `app.css`, so it repeats the two `--accent` values (DESIGN 2.1, 2.2), the one place a color sits outside the tokens. Public tutorial pages with their own URLs are not part of this decision.
65. Visitor statistics use Cloudflare Web Analytics, chosen over Google Analytics 4 because it sets no cookie (so no consent banner), is lighter, and analytics plays no part in ranking. The beacon `https://static.cloudflareinsights.com/beacon.min.js` is loaded by `includes/views/head.php` with `defer` and `data-cf-beacon` holding the site token from the per-server config key `analytics.cf_beacon_token`; empty (the default) loads nothing, so local and staging send no data. It loads only on pages without `noindex`, which keeps it off the Studio. Cloudflare publishes the beacon with no version to pin, so it carries no SRI hash: the second exception beside Google's `gsi/client`. The CSP allows that exact script path in `script-src` and `https://cloudflareinsights.com/cdn-cgi/rum`, where it reports, in `connect-src`. The site does not need to be proxied through Cloudflare.
66. The product is renamed from Genshin Achievements to **Gachieve** (supersedes the name in 37). The name comes from the config key `app.name`, so the wordmark, page titles and `og:site_name` follow it. The local folder and `app.base_path` keep `genshinachievements`, the local database keeps `genshinachievements_db`, and the comment in the frozen `schema.sql` keeps the old name.
67. A privacy policy page, `privacy.php` in the root (M5). It holds the whole text in Indonesian and English as two `<article class="ui-lang-block" lang="…">` blocks, and `app.css` shows the one that matches `<html lang>`, so the ID / EN toggle switches it with no extra code. `assets/js/core/lang-init.js`, a classic script in the head of every page beside `theme-init.js`, sets `<html lang>` from the stored language before first paint, so an English reader never sees the Indonesian text first. `assets/js/tracker/privacy.js` wires only the shared header controls (theme, sky, language, header shadow) and switches the tab title. The page uses the header without tracker tools, so it has no search, Bulk Mark or Google sign-in button. It sets no `$pageDescription`, because `head.php` would point its canonical link at the tracker; it is still indexed, so the Cloudflare beacon loads there. The contact address is `admin@gachieve.com`, the policy cites Indonesia's Personal Data Protection Law (UU No. 27 Tahun 2022), and it sets no minimum age. The footer of every page links to it ("Kebijakan Privasi" / "Privacy Policy", label `privacyLink`), and the sitemap lists it with `lastmod` from the file time of `privacy.php` (extends 64). Any change to what the app collects, stores, shows or sends to a third party must update this page and its "last updated" date in both languages.
68. Public tutorial pages (M5, supersedes the last sentence of 64). Every published tutorial gets a page per language, rendered on the server: `/id/tutorial/{achievement id}/{slug}` and `/en/tutorial/{achievement id}/{slug}`, with a language prefix on both so the two stay alike. The slug comes from the achievement name in that language (lower case ASCII, marks removed, other runs of characters become one hyphen); a missing or old slug answers with a 301 to the current address, and an unknown id or an achievement with no live tutorial answers 404. `/{lang}/tutorial/` is the hub: every published tutorial by category in data order, linked from the footer of every page ("Tutorial" / "Tutorials", label `tutorialsLink`, following the toggle). `.htaccess` rewrites both to `tutorial.php` and `tutorials.php`; there is no new API endpoint and no schema change. The page language comes from the URL, so `lang-init.js` is left out there; the ID | EN toggle moves to the same page in the other language and remembers the choice. A language version is indexed only when the live version has text or a video in that language; otherwise it still opens with the "not available" note but sends `noindex` and is left out of hreflang and the sitemap. Indexed versions carry a canonical link, `hreflang` for each indexed language plus `x-default` (Indonesian when it has content), `og:type` `article`, a meta description from the first 155 characters of the tutorial text (the achievement description when there is none), and JSON-LD `Article` and `BreadcrumbList`. The sitemap lists both hubs and every indexed language version with `xhtml:link` alternates and `lastmod` from the live version's `published_at` (`TutorialService::livePages`). The tracker modal keeps working as before and adds **Open Page** (`{lang}/tutorial/{id}`, which the 301 completes). Shared pieces used by more than one page live once: `core/page-shell.js` (header controls for the tracker, privacy, tutorial pages and the Studio), the video facade click in `core/tutorial-view.js` (modal and page), `wireAvatars` in `core/avatar.js`, and `formatDateTime` in `core/i18n.js`. Server text of these pages is in `PublicPage` (named `TutorialPage` until 69); the few labels the modal also shows (credit labels, language notes) exist once in PHP and once in `assets/js/i18n` because the server and the browser both render them.

69. Public category pages (M5, extends 68). Every category in the data gets a page per language, `/id/category/{achievementGroupId}/{slug}` and `/en/category/...` (Wonders of the World is id 0), with the same slug, 301 and 404 rules as the tutorial pages. It lists every achievement of the category in the tracker's order (`sortOrder`): name, description with `{param0}` filled, version chip, Hidden chip ("Tersembunyi" / "Hidden"), Primogem total, and **Baca tutorial** / **Read the tutorial** when a live tutorial exists. Title and `h1`: "Daftar Achievement {Kategori} Genshin Impact" / "{Category} Achievements in Genshin Impact". `/{lang}/category/` is the index of all 73 categories with their achievement and Primogem counts, linked from the footer of every page ("Kategori" / "Categories", label `categoriesLink`); together with the tutorial hub it is the crawl path from the tracker, so the tracker's sidebar stays rendered by the browser. Every language version is indexed (the data exists in both), with canonical, `hreflang` plus `x-default` and JSON-LD `BreadcrumbList`; the sitemap lists the index and all category pages with `lastmod` from the newer of the data files and the latest tutorial. Links between them: the category chip on a tutorial page and each category heading in the tutorial hub open the category page. **Open Tracker** on tutorial and category pages opens `?category={achievementGroupId}`: the tracker selects that category once the data loads, then drops the parameter with `history.replaceState`; an unknown id is ignored (DESIGN 4.1). There is no `?tutorial=` link, because the tutorial page is the shareable address. Pieces shared by the public pages: `PublicPage` (renamed from `TutorialPage`: slugs, paths, alternates, copy, breadcrumb and article JSON-LD), `AchievementCatalog::groups`, the views `public-open`, `public-close`, `public-crumbs` and `public-not-found` (the privacy page uses the shell too), and `assets/js/tracker/public-page.js` (renamed from `tutorial-page.js`). Rows of a category page use `content-visibility: auto`, because Wonders of the World holds 980 achievements.

70. Pagination on the tutorial hub and the category pages (M5, extends 68 and 69). Both show `public.per_page` items per page (config, default 50, the tracker's chunk size): the hub has about 9 pages for 428 tutorials and Wonders of the World 20 pages for 980 achievements; most categories fit on one page and show no pagination. The category index (73 links) stays one page, because it is the crawl path from the footer. Page 1 has no parameter; later pages are `?page=N`, and `?page=1` answers with a 301 to the address without it. A page out of range, `0` or not a number answers 404; a slug redirect keeps the page. Each page is indexed with a canonical link to itself (never to page 1), `hreflang` to the same page number in the other language, " (Halaman N)" / " (Page N)" after the title and "Halaman N." / "Page N." after the meta description; the ID | EN toggle keeps the page number. The sitemap lists page 1 only, since every tutorial and category page is in it already. On the hub a category that runs over a page break shows its heading again on the next page, and its count chip always shows the category's total. The control is `« ‹ 1 ... 5 6 7 ... n › »` as plain links (DESIGN 3.13): first, previous, the first and last page numbers plus two on each side of the current one, next, last. The Studio tables use the same component and classes with buttons (`assets/js/studio/ui.js`), replacing the earlier Previous / Next text buttons; the number window is computed once in PHP (`PublicPage::pageNumbers`) and once in that file, because the server and the browser both render it.
71. Session files are kept in `storage/sessions/` (set by `core/Session`), not in the server's default session folder. Ubuntu and Debian clean that folder with their `sessionclean` job using `session.gc_maxlifetime` from php.ini (1440 seconds by default), which ignores the value the app sets at run time, so production signed users out after about 24 minutes idle while XAMPP kept them. In its own folder the session lasts `session.lifetime_seconds` (30 days) on any server; PHP's own garbage collection (probability 1 in 100 requests) removes files idle longer than that. The folder is created on first use with mode 0700, denied from the web and git-ignored. Moving the folder signs every user out once.
72. The tracker page carries text for search engines (M5, extends 64; the About section and the Apple touch icon are superseded by 73, the title and `h1` by 82). Its HTML used to hold about 17 words, because the list is rendered by the browser. Under the list, before the footer, an About section (`includes/views/home-about.php`, `.ui-doc` panel, DESIGN 4.1) is rendered on the server and is visible to every reader, never hidden: "Tentang Gachieve" / "About Gachieve", four paragraphs (what the tracker is, with the achievement, category and Primogem totals counted from the data; Bulk Mark, filters, Guest and account saving; tutorials and category pages; free, ID and EN, light and dark, no install), the 10 categories with the most achievements linking to their category pages, and **All Tutorials** and **All Categories** linking to the hub and the index. The copy lives in `PublicPage` (keys `about*`) for both languages. The Indonesian version is in the page and the English one in a `<template>`; `assets/js/tracker/about.js` swaps them on the ID | EN toggle, so crawlers read one language. The title is now "Gachieve | Achievement Tracker Genshin Impact", and the screen-reader `h1` repeats it as "Gachieve: Achievement Tracker Genshin Impact" (one `$tagline` in `index.php`), so the page text matches its title. Every page also links `assets/img/apple-touch-icon.png`, 180 px: the favicon glyph in `--accent` on the light `--bg`, opaque because iOS fills transparency with black.
73. Logo, footer and favicon (M5, supersedes the About section of 72 and the favicon and Apple touch icon of 64 and 72). The owner approved a logo and footer artwork that are exceptions to the no-game-art, no-purple and no-glow rules (DESIGN 1, 2.3, 9), beside the Primogem image of 54. **Logo:** a four-pointed star with an orbit ring, `assets/img/logo-day.webp` and `logo-night.webp` (token `--logo`, which switches with the theme). It replaces the Phosphor `wind` icon in the header wordmark (36 by 28 px, hidden below 480 px as the icon was) and leads the footer. `assets/img/favicon.svg` holds both versions as 64 px PNG images and shows the night one under `prefers-color-scheme: dark`, so the favicon no longer repeats token colors; `apple-touch-icon.png` is the day logo on the light `--bg`, 180 px and opaque. Both links in `head.php` carry `?v=2` so browsers drop the cached wind icon; raise it whenever the icons change. **Footer** (`includes/views/footer.php`, every page, DESIGN 4.9): a town and sky scenery picture (`footer-scene-day.webp`, `footer-scene-night.webp`, token `--footer-scene`) that fades in from the living sky and down into the footer ground (`--footer-base`); the logo and the site name, a vertical divider and the links Kebijakan Privasi, Tutorial and Kategori with Phosphor icons (`shield-check`, `book-open`, `squares-four`); one paragraph of About text; a divider with a Phosphor Fill `sparkle`; the line "Fan-made project. Not affiliated with HoYoverse." with an `info` icon; soft waves and Fill `sparkle` icons in the bottom corners as decoration. There is no newsletter link, because there is no newsletter. **About text:** the tracker's About panel (`home-about.php`, `tracker/about.js`) is removed. Its content is now one paragraph in the footer, `PublicPage` key `about` in both languages, with no achievement, category or Primogem totals, because those change with the data. Pages whose language comes from the URL render that language only; elsewhere the English text waits in a `<template>` and `core/page-shell.js` swaps it on the ID | EN toggle (`data-lang-swap`), so crawlers still read one language. The footer links to the tutorial hub and the category index keep the crawl path from the tracker that the About panel's category links and buttons used to add.
74. Video credit (M5). Tutorial videos come from local content creators who gave permission, so every video shows its channel. Migration `0002_video_channel.sql` adds `video_channel_name` (VARCHAR 100) and `video_channel_url` (VARCHAR 255) to `tutorial_translations`, both nullable; `schema.sql` stays the frozen baseline. On `editor.save` (and the writer agent's submit, which uses it) `TutorialService` fills them before its transaction opens: a video already stored with its channel, in any version, reuses it; otherwise `VideoEmbed::fetchChannel` asks YouTube's oEmbed (`https://www.youtube.com/oembed`, no API key, 3 s to connect and 5 s in all) once per video. Only a plain `https://www.youtube.com` or `https://youtube.com` channel link of at most 255 characters is accepted, and the name is cut to 100 characters. A failed lookup stores nulls and never blocks the save; the credit is then left out. The API adds `channel: { name, url } | null` to the `video` object (API 4.1). Under the player, at the left, a `figcaption` reads "Video oleh {channel}" / "Video by {channel}" with the channel name linking to the channel in a new tab (`rel="noopener noreferrer"`), in the tracker modal, Preview, Approvals (`core/tutorial-view.js`) and the public tutorial page (`tutorial.php`) (DESIGN 4.3). `includes/cli/fill-video-channels.php` fills videos stored without a channel (saved before 0002, or after a failed lookup); run it once on each server after the migration, and again any time, since it only asks about videos that still lack a channel. The server needs PHP's curl extension and outgoing HTTPS to youtube.com.
75. Approvals has bulk reject (M5, supersedes the last sentence of 61). **Reject selected** (danger) sits beside **Approve selected** in the same sticky bar and uses the same selection of at most 30 versions. It opens the reject prompt once: one reason (1 to 1000 characters) for every selected version, and the prompt is the confirmation. The client calls the existing `reviews.reject` once per version, in order, with that reason; there is no bulk endpoint. Approve and reject share the `review` rate limit (API 6.1), so a rate limit stops the run and versions that were not rejected stay selected, as with bulk approve. The limit notice and the rate limit toast name both approvals and rejections.
76. Bottom navigation on the tracker (M2). Under 1024 px a fixed bar at the bottom holds **Home**, **Category**, **Studio** (Contributor and Administrator only) and **Profile**, each an icon with its name in English. It replaces the horizontal category chips, which were hard to use with 73 categories: Category opens a drawer from the left with the same list as the desktop sidebar. Home shows all categories, clears the search and goes to the top; filters stay. The avatar or Google button leaves the header there: Profile opens the account menu (without Studio) or, for a Guest, a sheet with Google's button. The desktop layout, the Studio and the public pages do not change (DESIGN 3.7, 3.10, 3.14, 4.1).
77. Point history names the achievement (M4). Deleting a tutorial reverses the points of everyone who earned any from it, and the negative entry used to show the same text as the award. It now says the points were reversed because the tutorial was deleted, and every entry shows its achievement. Migration `0003_ledger_achievement.sql` adds a nullable `achievement_id` to `point_ledger`, because the version row that led to the achievement is deleted with the tutorial. It fills existing entries from the tutorials that remain, and reversals from the `tutorial_delete` audit row when exactly one was written within 2 seconds; otherwise it stays null. `points.mine` adds `achievement_id`, `name_id` and `name_en` to each `recent` entry. Run the migration before deploying the code. An update by another user never takes points from the earlier author (API 5.2, DESIGN 4.4).
78. Achievement detection and the Settings page (M2). **Detection:** while the tracker is open on a desktop, **Auto-Detect** in the header lets the user share the Genshin window. The browser looks for the game's "Achievement Completed" banner, reads the name from the picture, and shows a card the user confirms or dismisses; several detections stack. Nothing is marked without **Confirm**, which does the same as the stage's checkbox. It only reads the shared picture: no game files, memory, network traffic or account access, so it is not a sync with the game account (section 2). Frames stay in the browser tab and are never sent or stored. Text recognition is Tesseract.js 7.0.0, self-hosted in `assets/js/vendor/tesseract-7.0.0/` (about 6 MB, loaded only after **Start Monitor**), with the Indonesian model alone, because it read the Indonesian and the English samples equally well. The game must run in Indonesian or English; the name is looked up in both data files, whatever the site's language. A name that fits several achievements, or an achievement with several open stages, offers a choice; stages that are done are skipped. The CSP allows `'wasm-unsafe-eval'` for the recognizer, which permits WebAssembly but not `eval`. It works in Chrome, Edge and other Chromium browsers on a desktop; elsewhere the button stays hidden. **Settings:** a Studio page for Administrators, in the Studio navigation and in the account menu above Sign out, holds on/off switches for features. The first is `achievement_detection`, off by default. While it is off, the Auto-Detect button is not in the page at all. Switches are in the `feature_flags` table (migration `0004_feature_flags.sql`), read through `FeatureService`; each change is audited as `feature_toggle`.
79. Detection cards are centered and kept in a history (M2, extends 78). A card opens in the middle of the page over a blurred backdrop and has to be answered before the rest of the page can be used; the owner asked for the blur, which other dialogs still leave out. **Detection history** (clock button, the right half of the Auto-Detect pill) lists the last 50 detections of this browser, in localStorage (`ga.detectHistory`), so it does not follow the account. Opening one shows its card again: a dismissed detection can still be confirmed, and one whose stage is marked as done has **Dismiss** and **Confirm** disabled and only closes. The state follows the progress itself, so unmarking the stage makes the card usable again. The recognition model is served as `ind.traineddata`, without `.gz` though it is gzipped, because download managers such as IDM take over `.gz` requests.
80. The Auto-Detect guide shows one game screenshot, `assets/img/detect-example.webp` (M2), under its description, so players know which banner is read. The owner supplied it; it is an approved exception to the no-game-art rule, like those of 54 and 73. The player's UID is blurred in the file itself, never with CSS.
81. Step 1 of the Bulk Mark JSON guide shows a screen recording, `assets/img/select-achievements.mp4` (M2), so players see how to record the achievement list. The owner recorded and supplied it; it is an approved exception to the no-game-art rule, like 80. It is a self-hosted file, not a YouTube embed, so no player controls, title or logo cover it: 960 px wide, 30 fps, H.264, no audio, `faststart`, about 2 MB. It plays as a native `<video>`, muted, looping, with no controls and hidden from screen readers, and downloads only when the drawer opens. With `prefers-reduced-motion: reduce` it does not autoplay and shows its controls (checked with `window.matchMedia`, since GSAP plays no part). Tutorial videos stay YouTube embeds (25).
82. Search titles (M5, supersedes the title and `h1` of 72). The tracker title is "Genshin Achievement Tracker | Gachieve", in the word order people search for, and its screen-reader `h1` is "Gachieve: Genshin Achievement Tracker"; both still share `$tagline` in `index.php`. Tutorial pages name the game: "Cara Mendapatkan Achievement {nama} di Genshin Impact" / "How to Get {name} Achievement in Genshin Impact", for the title and the `h1` alike. The English one has no "the" before the name, because many names already start with "The", "A" or "An". Most of these titles pass 60 characters, so search results may cut the end; that is accepted, because the achievement name comes first.
83. Detection history per account, and monitor sessions (M2, supersedes "in localStorage, so it does not follow the account" of 79). For a signed-in user the last 50 detections are kept in MySQL, so they show on every device where the Auto-Detect button works; only the entry is sent (time, the achievements the banner can stand for, the confirmed stage), never a picture (78). The last 50 **monitor sessions** are kept beside them: start, end and why the monitor stopped. Reasons: `manual` (**Stop**), `share_ended` (sharing was stopped in the browser or the game window was closed: the browser sends the same signal for both, so the text names both), `capture_error` (the frames stopped coming with an error, or 10 in a row could not be read; fewer are skipped and the monitor goes on), `load_failed` (text recognition could not load), `page_closed` (closed, reloaded or left), `signed_out`. A running monitor saves a sign of life every 60 seconds; a session without an end whose last sign is older than 3 minutes shows as disconnected suddenly, ending at that sign. The stop toast names the reason too. Closing the browser's picker starts no session. Signing out now stops the monitor. **Storage:** migration `0005_detection_history.sql` adds `detection_history` and `detection_sessions`, both deleted with the account; run it before deploying the code. Entries carry a UUID made in the browser, so one action, `detection.save`, adds, updates, imports and retries them safely (API 3.4). Every change is written to localStorage first (`ga.detectPending.{user id}`) and leaves it only once the server has it, so a failed or offline save is sent again on the next change, when the connection returns, or when the page or the history opens; the history dialog shows how many entries still wait. The save on a closing page uses `fetch` with `keepalive`, so it needs no CSRF exception. **Guests** keep both lists in localStorage (`ga.detectHistory`); on sign-in they move to the account by themselves, like progress (39). The privacy page is updated (67).
84. Page speed and structured data (M5, after a PageSpeed and SEO audit on 2026-12-27; extends 64). **Google sign-in:** `gsi/client` (107 KB) is no longer in the page head. `tracker/account.js` loads it only when its button is about to show: from 1024 px for a Guest, once the list is on screen; below that, when a Guest opens **Profile**, with a spinner until the button is there. A failed load shows a message in the sheet and is tried again the next time it opens. A signed-in user does not load it until they sign out. **Styles:** SweetAlert2's CSS is linked with `media="print"`, so it does not block the first paint, and `core/page-shell.js` turns it to `all`; it keeps its place above `app.css`, which overrides it. `head.php` preconnects to jsDelivr and Google Fonts. **Modules:** the tracker lists every module `main.js` imports as `modulepreload`, so the browser fetches them together instead of level by level; `ModuleGraph` reads the list from the files on each request, so it needs no upkeep. **Images:** `primogem.png` (23 KB, mostly metadata) is replaced by `primogem.webp` (3.5 KB, the same pixels). WebP, PNG and SVG files in `assets/img/` cache for a year, so a changed image needs a new file name or a higher `?v=` everywhere it is used. **Search:** the tracker has JSON-LD `WebApplication` (free, both languages), and the hidden summary title holds its Indonesian text from the server instead of being empty. Left as they are: CSS minification (no build step), `font-display` of the Phosphor icon fonts, and the category sidebar, which the browser still renders (69).
85. Self-hosted fonts (M5, extends 84). PageSpeed on a phone measured an LCP of 5.2 s, with 422 KB of Phosphor icon fonts competing with the achievement data and four stylesheets from other servers blocking the first paint. **Icons:** `includes/cli/build-icons.py` scans the `.php` and `.js` files for `ph-` names and builds `assets/css/icons.css` and one font per weight (regular, bold, fill) with only those icons, 19 KB in all for 55 icons. The class names stay the same. It takes Phosphor 2.1.1 from jsDelivr, checks the stylesheets against their SRI hashes, and runs on a developer machine only (Python with fonttools and brotli). A new icon needs a rebuild; `--check` finds icons that are missing and needs no packages. **Text:** Poppins (400 to 700) and JetBrains Mono come from `assets/css/fonts.css`, the Latin and Latin Extended files of Google Fonts v24; the TinyMCE editor uses the same file. **Caching:** font file names carry a version or a content hash and cache for a year, `immutable`. The CSP allows fonts from the site only and no longer lists Google Fonts or the Phosphor package. Google Fonts leaves the privacy page's list of third parties (67). GSAP, SweetAlert2 and svg-clouds stay on jsDelivr.
86. Achievement counts are per stage (M2, M5; supersedes the counting in 56 and 69). Every stage counts as one achievement, so checking one stage of a three-stage achievement moves the counter by one. This covers the progress summary (both panels and their percentages), the sidebar and category drawer, the category headings, and the counts on the public category pages and their index. The data holds 1,923 stages in 1,621 achievements. What stays per achievement: a row, its done tint and the Done filter, which need every stage; the tutorial counts of the hub; and pagination, which counts rows.
87. The progress summary stays in view (M2). Scrolled past, it sticks under the header in a small one-line form and morphs between the two forms, so progress is visible while marking. On phones with a narrowed list only the narrowed panel shows. From 1024 px the filter bar and the sidebar stick 48 px lower to make room. The panel background animates its real size, an owner-approved exception to the transform and opacity rule; reduced motion switches forms at once (DESIGN 3.6, 6).
88. Analytics page (M4, M5; extends 65). A Studio page for Administrators shows how often tutorials are opened and how good each page is for search. **Views:** both the How To Achieve modal on the tracker and the public tutorial page count, kept apart by place and by language. The browser sends `tutorials.view` once the tutorial is on screen; `tutorials.get` stays free of side effects. A visitor counts once per 5 minutes (`analytics.view_window_seconds`) for each tutorial and language, whatever the place, so **Open Page** right after the modal is one view and the other language is another. The window starts at the counted view and later opens do not extend it. The server recognizes a visitor by a SHA-256 hash of IP, browser (user agent), tutorial and language in `rate_limits`, purged like the other counters; two people with the same IP and browser version can count as one. Not counted: signed-in Contributors and Administrators, known bots, and achievements without a live tutorial. Migration `0006_tutorial_views.sql` adds `tutorial_views`, one counter per tutorial, language, place and UTC day, with nothing personal in it; run it before deploying the code. Views stay when a tutorial is deleted and still count in the totals. The page shows the last 7, 30 or 90 days, or a custom period of at most 366 days. **CSRF exception:** `tutorials.view` is the one POST without a token. It acts for no account, and a token would give every reader of a public page a session cookie and a session file for 30 days. The server checks that the request comes from this site (`Sec-Fetch-Site`, or `Origin` when that is missing) and answers `FORBIDDEN` otherwise. **SEO rating:** `SeoCheck` rates each language of a live tutorial as good, fair or poor, with the reasons: no content in that language, words (under 50 poor, under 100 fair), a meta description under 70 characters, no heading, an image without alt text. It judges the page, not its position in Google; rankings, clicks and keywords would need Google Search Console. Title length is not rated, because long titles are accepted (82). The privacy page is updated (67).
89. Tutorial images open in a full-screen viewer (M4, M5). A click, or Enter on a focused image, opens it with PhotoSwipe 5.4.4 (MIT), self-hosted in `assets/js/vendor/photoswipe-5.4.4/` and called only through `core/image-viewer.js`. The mouse wheel zooms toward the pointer, a drag moves the zoomed image, and touch screens use pinch and double tap. The images of one tutorial body form one set with previous and next. It works in the tracker modal, the public tutorial page, the Studio Preview and Approvals; an image inside a link keeps its link. The library and its CSS load on the first click, so pages do not get heavier. Esc closes the image only, never the tutorial under it. PhotoSwipe's own CSS transitions run the viewer, an owner-approved exception to "GSAP only" (37); they are off under reduced motion. No change to the database, the API or the CSP. The same work fixed `build-icons.py`, which skipped icons with a one-letter name, so `ph-x` was missing from the icon font of 85 (DESIGN 3.16).
90. Bulk Mark forgives its input (M2). An AI answer can be pasted whole, with its code fence, text around the JSON, several arrays or a comma after the last item; before, any of these gave "Invalid JSON.". Cut-off or broken JSON still refuses everything, so a partly copied answer never looks complete. A name that differs only in punctuation counts as found. A name with a typo, or a stage title, gets up to 3 suggestions in a group of its own, and nothing is marked until the user picks one. The matcher is the one detection uses (78), moved to `tracker/name-match.js` and shared. **Apply** closes the drawer only once the save worked. Items that were not found, invalid or left without a choice stay in the input, and the toast says how many. **Use sample** shows only while the input is empty, because it replaces it. The AI prompt asks for the JSON alone. No change to the API or the database (DESIGN 4.2).
91. Category order (M1, M5; supersedes "data order" in 68). Categories used to follow their first appearance in the data files, which is random, so the parts of a series such as "Penantang: Seri I" to "Seri X" were scattered. Now Wonders of the World (id 0) and Memories of the Heart (id 17) come first, as in the game, and the rest follow `achievementGroupId`, with every series kept together at the place of its first part. A series is the name before its colon, or without a closing "(II)", so a new part joins its series by itself. The order is the same in both languages and applies to the sidebar, the category drawer, the All categories list, the category index, the tutorial hub and the sitemap. The rule is in `tracker/catalog.js` and in `AchievementCatalog`, because the browser and the server both build the list (DESIGN 4.1, 4.8).
92. The Bulk Mark report can be corrected (M2, extends 90), because an AI can misread a name or count the stars wrong, and until now that meant editing the JSON. Every Found item has a checkbox, checked at first, and every multi-stage achievement a stage picker: in Found, on the candidates of Ambiguous and Suggested (changing one picks that candidate), and in Already done while a higher stage is open, for stars that were counted too low. An unchecked item is a decision, so it does not stay in the input after Apply. The same achievement listed twice becomes one item with its highest stage. Pressing **Check** again starts from the input and drops the corrections. The checkbox of the tracker filters moved to `core/checkbox.js` and is shared (DESIGN 4.2).
93. Progress percentages use normal rounding (M2): from .5 up, otherwise down; before, they always rounded down. A nearly finished list can therefore show 100% before the last achievement, and the count beside it stays exact (DESIGN 3.6).
94. In Bulk Mark, `stage: 3` means completed (M2, extends 90). An AI cannot reliably tell a badge with 1 star from one with 3, so completed achievements came back as stage 1, or 1-stage achievements as stage 3, which was refused. The AI prompt now decides by the completed stamp alone: stamped is always 3, and lit stars are counted only on unfinished rows. The highest stage number in the data marks every stage the achievement has, in Found, Ambiguous and Suggested alike. Any other number above the achievement's stage count is still invalid. The cost: a wrong 3 on an unfinished 1-stage achievement is no longer refused, so the user checks the Found list before **Apply**. No change to the API or the database.
95. Badge look is data (M4, extends 9). Points Settings sets the icon, the color and an optional gradient of each badge: a second color and an angle from 0 to 360 degrees. Before, icon and color were fixed in the code by badge key, so a badge an Administrator added always looked the same. Migration `0007_badge_style.sql` adds `icon`, `color_from`, `color_to` and `gradient_angle` to `badges` and gives the five default badges the look they had; run it before deploying the code. **Colors** are free, an owner-approved exception to the one-accent and no-purple rules for badges alone. The title is dark or light, whichever reads better anywhere on the background, and a look under WCAG AA (4.5:1) cannot be saved; `BadgeStyle` decides this on the server, and the form repeats it for its preview. **Icons** are the 198 Phosphor icons in `includes/content/badge-icons.json`, not all of them, because the full set would be a much heavier download. They have a font of their own (31 KB, class `ph-badge`), which the browser fetches only on a page that shows a badge. A new choice needs its name in that file and a rebuild with `build-icons.py` (85). **Where:** the styled badge replaces the plain chip beside names in the tutorial credit, All Tutorials and Users. The writer agent's "Journalist" stays a plain chip. Every field of a badge is now edited in one dialog instead of in the table row (API 4, 5.1, 5.2, DESIGN 3.10, 4.5).

## 12. Milestones

1. **M1**: data folder and validator, list, search, filters, language toggle, Guest progress.
2. **M2**: multi-stage with dependency, `{param0}`, stats, bulk mark (Modes A and B with inquiry), export and import.
3. **M3**: Google sign-in, MySQL schema, cloud progress, merge on first login, roles.
4. **M4**: tutorial modal, TinyMCE editor, review workflow, contributor points and badges, Studio area (All Tutorials, Approvals, Points Settings, users, dashboard).
5. **M5**: security review, performance, polish, deployment to cPanel or InfinityFree.

## 13. Success Metrics

- A user can mark 50 achievements through bulk mark in under one minute.
- No progress is lost during the first-login merge.
- Share of achievements with a tutorial grows with each game version.
