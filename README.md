# PGSchools Teacher Pro — curriculum-aware scheme builder 0.4.0

A standalone Cloudflare Workers + D1 + R2 progressive web application foundation for individual teachers. Supports CBC/CBE, 8-4-4 and international curriculum selections; freemium account field; teacher profile; structured document drafting; saved documents; print-to-PDF via browser.

## Important status
This is an initial working foundation, not a production-complete product. The current foundation has email/password registration and login, teacher profiles, document CRUD and browser print/PDF. Email verification, password reset, payment/subscription integration, DOCX export, curriculum-specific validated templates, account recovery, broader security rate limiting and privacy/terms pages still need implementation and testing before public launch. AI-assisted drafting is now wired to a server-side Gemini API secret; it has not yet been live-tested without your API key. Do not expose it to public users until those are complete.

## Deploy setup
1. Create a NEW Cloudflare D1 database named `pgschools-teacher-pro`.
2. Replace the placeholder `database_id` in `wrangler.toml` with that new database ID.
3. Create a NEW R2 bucket named `pgschools-teacher-pro-files`.
4. Apply both schemas: `npx wrangler d1 execute pgschools-teacher-pro --remote --file=migrations/0001_init.sql` and `npx wrangler d1 execute pgschools-teacher-pro --remote --file=migrations/0002_ai_usage.sql`.
5. Install dependencies: `npm install`.
6. Test locally: `npm run dev`.
7. Deploy only after review: `npm run deploy`.

Do not reuse either existing app's production database or storage bucket. The app is deliberately isolated.

## Connected teaching documents (0.3.0)
A saved scheme of work can now be used as the source context for generating lesson plans and records of work. In the document library, choose **Use scheme** on a scheme-of-work entry. The editor pre-fills the subject, class, term, and scheme breakdown, and sends the selected scheme securely to the AI generation endpoint. Save the generated document to retain its link to the source scheme. A linked record of work is still a proposed draft until the teacher confirms what was actually taught.

Apply the new migration before deploying this version: `npx wrangler d1 execute pgschools-teacher-pro --remote --file=migrations/0003_connected_documents.sql`. Existing saved documents remain unchanged.

## Current document types
Lesson plans, schemes of work, records of work, lesson notes, assessment records, class registers, teacher appraisal, teaching timetables and professional reports.

## Security note
Passwords are PBKDF2-SHA-256 hashed with per-user random salts; session tokens are random and only their SHA-256 hashes are stored. Before production add rate limits, email verification, CSRF protections appropriate to deployment, account recovery, retention policy and security review. Cookie sessions require HTTPS.

## AI setup (required for AI generation)
1. Create or use a Gemini API key in Google AI Studio.
2. Set it as a Cloudflare Worker secret: `npx wrangler secret put GEMINI_API_KEY`. Never put the key in browser JavaScript or commit it to Git.
3. Optional model override: set `GEMINI_MODEL` in Worker variables. Default is `gemini-3.8-flash`. The integration uses Google's recommended Interactions API and requests structured JSON output.
4. Free accounts are limited to 5 AI generations per UTC day in this starter build. This is a basic product limit, not a complete abuse-prevention system.
5. AI drafts must be reviewed by the teacher. The system does not certify compliance with any ministry, examination board or school policy.

## Curriculum-aware scheme builder (0.4.0)
The scheme-of-work editor now captures term/semester, teaching weeks, periods per week, strand/subject area, sub-strand/unit, overall outcomes, competencies/curriculum priorities, learning experiences, resources, assessment approach and differentiation. The AI request receives these structured details and asks for a numbered weekly sequence using the selected curriculum's terminology. It explicitly avoids fabricated official syllabus codes, prescribed references or claims of official compliance. Teachers must verify syllabus alignment, school calendar and weekly allocation before use. The generated weekly breakdown remains editable.

No additional database migration is required for this release; scheme fields are stored in the existing document JSON content.


## Version 0.5.0 — Source-based curriculum intelligence

Apply the new migration `0004_curriculum_sources.sql` after the previous three migrations. Teachers can save up to five curriculum source excerpts on the free plan. Each source is private to the signed-in teacher and can contain up to 20,000 characters of pasted text. The AI generation endpoint verifies source ownership and uses the selected excerpt as reference context. It is instructed to distinguish source-supported requirements from missing information and editable suggestions.

**Current scope:** this release accepts pasted text. It does not yet upload or extract PDF, DOCX, scanned pages or images. Copy the relevant text from the syllabus and paste it into the source library. Keep the original official document for checking page references and context. AI output still requires teacher verification and is not an official curriculum approval.

## Version 0.6.0 — Quick lesson
Apply `migrations/0005_quick_lessons.sql` (three tables/indexes). New page **Quick lesson**: enter class, subject, date and a request (or leave blank to continue the scheme). Each class+subject keeps its own progress, scheme text and notes; **Next lesson** generates the following lesson for the next school day. Lessons are saved separately from the 25-document free limit. Free accounts get 30 generations per day (set `AI_DAILY_LIMIT` to change). AI errors now show Google's error code on screen. Generation sends one lesson only and asks the model for low thinking effort, with an automatic fallback if the parameter is rejected.

### Record of work (0.6.1)
Every generated lesson feeds a term **Daily Records of Work** table (No., Day, Date, Wk, Ls, Strand, Sub-strand, Learning outcome, Resources, Remarks), grouped by week and printable. After teaching, the teacher types a remark under the lesson; it is kept even if the lesson is regenerated. No new migration.

## Version 0.7.0
Apply `migrations/0006_teacher_tools.sql` and add `"/s/*"` to `run_worker_first` in `wrangler.toml`.
New: Today page (timetable, generate the whole week), Term & timetable (calendar, holidays, curriculum notes), scheme upload (.docx), worksheet / quick quiz / learner notes with marking schemes, teacher reflection that adjusts the next lesson, Word (.docx) export for every document, assessments with KJSEA performance levels, read-only share link for the HOD, Kiswahili lesson plans, offline viewing of saved plans, sign-in and sign-up rate limits, draft privacy and terms pages.
Not included: email verification, password reset (need an email service) and M-Pesa payments (need Safaricom Daraja credentials).

## Version 0.8.0: schemes drive everything (no AI needed)
Apply `migrations/0007_scheme_rows.sql` (two ALTER statements).
- `public/scheme.js` reads a scheme-of-work .docx (Week, Lesson, Strand, Sub-strand, Outcomes, Inquiry questions, Experiences, Resources, Assessment; English or Kiswahili headers; tables split over several pages) into rows, and builds a lesson plan from each row with fixed templates. Dates come from the term opening date, calendar, holidays and the class timetable.
- `public/library/` holds 188 schemes (PP1 to Grade 9, Terms 1 and 2, parsed from the supplied Word files). `index.json` lists them; one JSON file per grade holds the rows.
- Term plan page: pick a library scheme or upload one, then create every lesson plan and record of work at once. Quick lesson and Today use the scheme (no AI) unless a custom topic is typed. AI is only for custom topics, worksheets/quizzes/notes.
- The AI prompt no longer includes the teacher's name or school.

## Version 0.9.0: dark mode, Term 3 schemes, administrator portal
- **Dark mode.** A moon/sun button (sign-in card, top bar, administrator portal) switches themes. The first visit follows the device setting; after that the choice is remembered. Lesson plans, records of work and previews stay on white paper so they read and print normally. The theme code is `public/theme.js`.
- **Grade 7-9 Term 3 schemes.** 46 new Word schemes were read into `public/library/` (grade7/8/9.json and index.json), bringing the built-in library to 234 schemes. Copies with identical lessons were skipped. The PDF schemes in that zip, and two Msomiplus files that only read 6 and 8 lessons, were not added.
- **Administrator portal at `/admin`.** Upload a .zip (or .docx files) of schemes; they are read in the browser, you confirm grade / learning area / term / edition, and they are stored in R2 (`library-extra/`) and appear in Term plan → Built-in library for every teacher straight away. Added schemes can be edited or deleted, and **Download merged library** produces a drop-in replacement for `public/library/` if you want them baked into the built-in files.
- **Who is an administrator:** set `ADMIN_EMAILS` in `wrangler.toml` (comma-separated), then deploy. Those accounts see an "Administrator" link in the sidebar. No new migration; the existing `FILES` R2 bucket is used.

## Version 0.9.1: curriculum choice in the administrator portal
- The administrator portal now has a **Curriculum** choice for every scheme: **CBC / CBE** (PP1 to **Grade 12**, so senior school Grades 10 to 12 are included), **8-4-4** (Standard 1 to 8 and Form 1 to 4) and **Other** (IGCSE, IB, private; the class/grade is typed freely, e.g. "Year 10"). Set it for a whole upload at once ("Curriculum for these files") or per scheme in the check table. It is detected from file names such as "Form 3" or "8-4-4" when left on automatic.
- Added schemes are stored with a `curriculum` field. Existing schemes (built-in and added) count as CBC, so nothing needs migrating.
- Term plan → Built-in library has a matching **Curriculum** dropdown (only curricula that have schemes are listed).
- The Word reader also understands 8-4-4 column names: Topic, Sub-topic, Objectives, Learning/Teaching activities, Learning/Teaching resources, References, Evaluation, Remarks.
- Merged-library export keeps the curriculum; 8-4-4 and Other get their own files (e.g. `8-4-4-form3.json`).


## Version 1.0.1 — focused teaching documents and device-first exports
- Main document workflow is limited to lesson plans, schemes of work and records of work. Learner notes, assessment records and class registers are no longer offered for creation.
- Generated documents export as Word (.docx) files to the user's device. The app keeps only a small local history (title, type, class, subject, curriculum and date) in browser storage; document contents are not saved to D1. Use the browser's Print / Save PDF action when a PDF copy is required. Browsers do not allow a website to silently write into arbitrary phone folders; users choose the download/save location.
- Administrator uploads accept .zip, .docx and text-based .pdf schemes. ZIP review includes Select all. PDF text extraction is approximate and metadata/rows must be checked before upload. Scanned PDFs need OCR before importing.
- Teachers can upload a text-based curriculum PDF as a private curriculum reference source.
- PDF text extraction uses PDF.js from cdnjs; internet access is needed the first time the module loads.
- Configure `ADMIN_EMAILS` with `geoffreykelvin01@gmail.com` in `wrangler.toml` (or Worker variables) before deployment to grant the requested administrator account.
- Developer contact details are displayed in the About/Support section only after being confirmed for publication; phone/email are not embedded into public pages by default to reduce exposure.


### Version 1.0.1 follow-up
- Teacher Term plan upload now accepts text-based PDF schemes in addition to DOCX.
- The administrator ZIP reader now processes PDF entries inside ZIP archives.
- Removed Quick lesson and Assessments navigation/pages; legacy learner-mark and learner-note API routes are disabled. Term calendar/timetable and the term scheme-to-plans workflow remain.
- The administrator allowlist defaults to geoffreykelvin01@gmail.com. Change it in wrangler.toml if ownership changes.

- Term plan bulk generation now builds lesson plans and the term record of work in the browser, exports DOCX locally, and does not create quick-lesson rows in D1. The term planner no longer asks for a learner count.


### Data cleanup migration (required once)
Run `npx wrangler d1 execute pgschools-teacher-pro --remote --file=migrations/0008_remove_student_data.sql` to permanently remove old assessment marks, class-register/learner-note documents, and previously generated learner-facing extras. Back up the database first if any of those old records must be retained for legal or school-record reasons. This migration does not delete lesson plans or schemes of work.
