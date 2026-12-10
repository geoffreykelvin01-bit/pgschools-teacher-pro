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
