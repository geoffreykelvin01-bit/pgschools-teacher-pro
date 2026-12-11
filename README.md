# PGSchools Teacher Pro 1.0.0

Lesson plans and records of work for teachers, built on Cloudflare Workers + D1 as an installable web app (PWA).

Developer: **Mr. Geoffrey** · geoffreykelvin01@gmail.com · 0746 747 806

## What it does
- **Term plan**: pick a built-in scheme or upload your own (**Word or PDF**). Every lesson plan and record of work for the term is created instantly, with no AI.
- **Lesson plans**: one dated plan from the scheme (no AI), or a custom lesson written by the AI. "Next lesson" continues the scheme.
- **Today** and **Term & timetable**: the day's lessons from the weekly timetable; "Prepare whole week".
- **Records of work**: remarks per lesson, saved as PDF or Word.
- **Other documents**: AI drafts of a scheme of work, appraisal, timetable or report. A PDF/Word reference file can be attached; it is read on the phone and never stored.
- **My phone & backup**: PDF or Word as the default format, optional save folder, storage used, backup and restore.
- **Contact developer** page, and the developer's details on the sign-in screen, privacy and terms pages and the admin portal.
- **Administrator portal** (`/admin`): upload a zip (or single .docx/.pdf files) of schemes. Curriculum, Grade/Standard/Form, learning area and term are read from the top of each document (the file name is only a fallback). the zip's folder names, page headers/footers and sibling files are used too, and anything still blank is filled automatically by AI (can be switched off). **Select all / complete ones / none**, teacher list and **password reset**.

## Storage: what lives where
| Where | What | Size |
|---|---|---|
| The teacher's phone (IndexedDB) | lesson plans, remarks, class settings, uploaded schemes | about 50 KB per term and class |
| The teacher's phone (files) | PDF/Word files the teacher saves | not online |
| D1 (server) | account, profile, calendar/timetable, `history` (title, class, file name, date; newest 100 per teacher) | a few KB per teacher |
| D1 table library_store | schemes added by the administrator (shared by all teachers) | small |

A web page cannot silently write to any folder on a phone. On desktop Chrome/Edge the teacher can choose a folder once. On most phones the file goes to the **Downloads** folder (the file name says what it is), and **Share** sends it to WhatsApp, Drive or Files.

## Removed in 1.0.0
Assessments (and learner names/marks), learner notes, worksheets and quizzes, class registers, share links, the pasted "curriculum sources" library, and all server storage of lesson content.

## Deploy
1. Create the D1 database `pgschools-teacher-pro`; put its id in `wrangler.toml`. Run `migrations/0010_library_store.sql` once in the D1 Console.
2. Apply the migrations in order (`npx wrangler d1 execute pgschools-teacher-pro --remote --file=migrations/<file>`): 0001 to 0007 for a new database, then **0008_lean_storage.sql**.
3. Set `ADMIN_EMAILS` in `wrangler.toml` (your sign-in email). Set the AI key: `npx wrangler secret put GEMINI_API_KEY`.
4. `npm install`, `npm run dev` to test, `npm run deploy` to publish.
5. **Existing installations only:** `migrations/0009_remove_old_storage.sql` permanently deletes the old online tables (documents, lessons, scheme rows, share links, assessment marks). Version 1.0 does not read them. Run it only when you are sure.

## Libraries (bundled in `public/vendor`, no CDN needed)
pdf.js 3.11.174 (reads PDF schemes), jsPDF 2.5.2 + autotable 3.8.4 (writes PDFs), DejaVu Sans subset (Greek and maths symbols in PDFs).

## Known limits
- PDF schemes must contain real text; scanned photos cannot be read (the app says so). Tables whose rows are not top-aligned, or PDFs without a Week/Lesson column, may need the Word version.
- Lesson plans and remarks are per device. Use **Download backup** to move them to another phone.
- The AI routes need `GEMINI_API_KEY` and were not exercised in testing without a key. Scheme-based plans never use AI.

## Version 1.7 additions (one-time setup)
1. D1 Console: run the two lines in `migrations/0011_push_school.sql` (school timetable sharing and morning reminders).
2. Morning reminders: open the Administrator portal, press "Make reminder keys", then in Cloudflare (worker, Settings, Variables and Secrets) add `VAPID_PUBLIC` (text) and `VAPID_PRIVATE` (secret). Deploy again. The reminder runs at 06:30 Nairobi time, Monday to Friday (see `[triggers]` in `wrangler.toml`).
3. Photo timetables use the reader in `public/vendor/ocr` (about 11 MB, loaded only when a teacher uploads a photo).

## Version 1.8 additions
1. **One-time setup:** in the D1 Console run `migrations/0012_teacher_details.sql` (adds the TSC number column). Then deploy again. Until this is run, everything works but the TSC number cannot be saved (the app tells the teacher).
2. **Administrator, Teachers:** the list now loads (the server routes `/api/admin/users`, `/stats` and `/reset-password` were missing in 1.7). It shows name, email, TSC number, school and join date; search by any of them; **Download list (CSV)** opens in Excel; **Copy all emails**; password reset works again.
3. **Administrator, Download schemes of work:** pick any built-in or added scheme and save it as PDF or Word (black and white, blank lines for school, teacher and TSC number).
4. **Teachers, Schemes of work:** new **Download scheme (PDF or Word)** button in the library, with the teacher's own name, TSC number and school printed.
5. **TSC number:** Settings, Teacher and school. It is printed with the teacher's name on every scheme of work, lesson plan, record of work and cover page.
6. **Lesson plan layouts** (Settings, and at the top of Lesson plans): Detailed, CBC standard (administrative details table, key inquiry question, competencies, values, PCIs, lesson steps, reflection), Simple, Timed every 5 minutes, Timed every 10 minutes. The choice is remembered on the phone.
7. **Ink saver** (on by default, same two places): removes all coloured shading and uses black text, for the preview, PDF and Word files. Teachers can switch it off.
Note on CBC: there is no single official lesson plan template published online that all schools follow. The CBC layout above follows the headings the KICD curriculum designs and TSC lesson observation tools refer to (administrative details, strand, sub-strand, specific learning outcomes, key inquiry questions, learning resources, organisation of learning, lesson development, conclusion, reflection). Replace it with your school's template if it differs: the code is in `lessonModel` in `public/render.js`.

## Version 1.9: teachers reset their own passwords
1. **One-time setup:** in the D1 Console run `migrations/0013_password_recovery.sql`, then deploy.
2. **Teachers:** in Settings, "Password and recovery", they can change their password (current password required) and set a recovery question and answer. On the sign-in page, "Forgot your password?" asks for their email, shows the question, and lets them choose a new password. All their other devices are signed out. Attempts are rate-limited (5 tries per 15 minutes).
3. Teachers who never set a question still use the administrator's **Reset password** button in the Teachers list. There is no email service in this app, so a recovery question is the self-service method.

## Version 2.0
No database change and no new setting. Deploy again (`npm run deploy`). The service worker cache is now `v13`, so phones pick up the new files on the next visit.
1. **Start page and demo** (`public/landing.js`): people who are not signed in first see a page about the app (what you get, how it works, every layout, common questions). **Try the demo** opens a working sample with no account: lesson plan in every layout, record of work and today's lessons, with sample PDF and Word downloads. **Create a free account** and **Sign in** go to the sign-in screen.
2. **Layout picker with pictures** (`public/layouts.js`): Settings and the Lesson plans page show the current layout as a picture with a short description. **See all layouts and change** opens every layout drawn from a real sample lesson, each with its details, **Use this layout** and **View full size**.
3. **New layout, CBC narrative** (the paragraph format from `Lesson_plan_paps.pdf`), and for **every** layout the lesson development is now linked to core competencies, values and PCIs (`cbcFill` in `public/render.js`). CBC table: each step carries a competency, a value and a PCI. CBC narrative, Detailed, Simple and Timed: a "Links in the lesson" part.
4. **Empty boxes filled**: organisation of learning, core competencies, values and PCIs are worked out from the lesson text when the lesson has none. Anything already in the lesson is kept as it is.
5. **Back button** (`public/nav.js`): each page and pop-up adds a history step. Back closes a pop-up first, then goes to the previous page in the order opened. It leaves the app only from the first screen. Back also works through start page, demo and sign-in.
6. **Times New Roman** on screen, in PDF files (built-in Times; DejaVu is used only when a lesson contains maths or Greek symbols that Times cannot draw) and in Word files.

## Version 2.1: download the app
The app was already a PWA; it is now easy to install. **Download the app** buttons are on the start page (top and bottom) and in the sidebar once signed in. On Android and desktop Chrome/Edge one tap installs it. On iPhone (and when the browser does not offer the prompt) a short step-by-step box explains Add to Home Screen. The buttons hide themselves once the app is installed. New: proper 192/512 icons, a maskable icon, an Apple touch icon and a fuller manifest (`public/install.js`, `public/manifest.webmanifest`, `public/assets/icon-*.png`). Installing needs the site to be served over HTTPS, which Cloudflare does.

## Version 2.2
**One-time setup: in the D1 Console run `migrations/0014_funnel.sql`, then deploy.** Everything else works without setup, except Google Drive backup (item 4).
1. **KICD competencies, values and PCIs** (`public/kicd.js`): for **Grade 7 Mathematics** (all 17 sub-strands) they now come straight from the KICD Junior School curriculum design (revised 2024, https://kicd.ac.ke). Other grades and subjects still use the suggestions worked out from the lesson text. To add another design, add rows to `kicd.js` in the same shape (sub-strand name, competencies, values, PCIs) and widen the grade/subject test in `lookup`.
2. **Share with a colleague**: on the start page, in the sidebar and on the Contact page. It opens the phone's share sheet (WhatsApp etc.) with a short message and the link.
3. **Admin numbers**: Administrator portal, **Start page and sign-ups**. Anonymous daily counts (start-page visits, demo opens, demo saves, Create account taps, accounts created, first plan made, first file saved, install taps, shares). No names, emails or devices are stored. The privacy page says so.
4. **Backup**: a **Keep a copy safe** panel on *My phone & backup* with *Back up to Google Drive*, *Restore from Google Drive* and *Share backup file* (the last works now: it sends the file to Drive, WhatsApp or email through the share sheet).
   Google Drive needs a one-time Google setup: in https://console.cloud.google.com create a project, enable the **Google Drive API**, create an **OAuth client ID** of type *Web application*, add your site address under *Authorised JavaScript origins*, and add the scope `.../auth/drive.appdata` on the consent screen (this scope only lets the app see its own hidden backup file). Then put the client id in `wrangler.toml` as `GOOGLE_CLIENT_ID` and deploy. Until then the button explains that Drive backup is not switched on yet.
5. **Edit before saving**: in any preview, **Edit text** lets the teacher change any cell, the title and the header; the PDF or Word file, and sharing, use the edited text. The saved plan on the phone is not changed.
6. **Android file / Google Play**: see `android/PLAY_STORE.md` (PWABuilder or Bubblewrap), `android/twa-manifest.json` and the placeholder `public/.well-known/assetlinks.json`. The Android file itself could not be built where this version was written.

## Version 2.3
**One-time setup: in the D1 Console run `migrations/0015_terms.sql`, then deploy.** (Sign-up still works if you forget: the app falls back to the old insert, but then the agreement date is not stored.)
1. **Terms agreement**: *Create account* now has a box "I have read and agree to the Terms of use and the Privacy notice", with links to both. The account cannot be created without it, and the server checks this too (`/api/auth/register` refuses without `terms`). The date and time it was ticked is stored in `users.terms_accepted_at`. Teachers who already have an account are not asked again.
2. **Start page for signed-in teachers**: a browser that is already signed in goes straight to the app, which is normal. Anyone signed in can now open the instructions from **How it works** at the top of the sidebar. Back, or the **Back to the app** button, returns to where they were.

## Version 2.4
Fix: some phones showed the start page for a moment and then a black screen.
- A **loading screen** (logo and "Loading…") now shows at once while the app checks whether you are signed in. Before, the screen was empty until the server answered, which on a slow connection looked black in dark mode. If the server does not answer within 7 seconds the start page opens anyway.
- The start page is **lighter**: the lesson plan pictures are drawn only as they scroll into view, and the demo is built only when it is opened. This matters on low-end phones.
- If any part of the start page fails, the sign-in form is shown instead of a blank screen.
- Removed a duplicate backup reminder (the app already has one).
