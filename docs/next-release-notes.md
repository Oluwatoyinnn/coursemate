# Course Mate — Next Version Notes

## Foundation and preservation

This release is layered on the `coursemate-updated` project lineage. Existing lecture timetable source files (`src/data/timetable.ts` and `src/data/timetableData.json`) are preserved byte-for-byte from that foundation. Existing live-counter implementation files are also preserved.

## Examination experience

- Examination schedules are stored separately in `src/data/examTimetables.json`, sourced from the supplied TIMTEC eCAT Final Copy, e-Examination Version 2 and Written Examination Version 2 PDFs.
- The timetable screen exposes Regular, Exams and Combined display modes; it does not replace lecture data.
- Exam courses are seeded from the student's existing course selection and can be edited independently.
- Personal exam edits and hidden entries are stored locally and can be reset to imported TIMTEC values.
- e-Examination entries do not receive invented end times where the source publishes only a start time.

## My Academic Space

A single destination groups Focus Mode, a personal reminder list, 2027 goals, the Back-to-Campus Checklist, a student-authored Campus Wrapped reflection, partner resources and an Offline Academic Pack export. These personal tools use local browser storage; they do not require an account.

## Seasonal Mode

- Automatic schedule: Christmas through 30 December 2026; New Year from 31 December 2026 through 9 January 2027; Classic from 10 January 2027.
- Manual Christmas, New Year and Classic overrides are available in Settings.
- The seasonal layer uses gentle stars rather than snowfall and respects reduced-motion settings.
- Seasonal effects can be switched off independently of the seasonal colour treatment.

## Sisco Initiative advertisement

The VIP campus-partner placement is active through 3 January 2027. The modal shows the standard programme prices only: BUILD ₦45,000, DESIGN ₦35,000 and MOTION ₦40,000. Discount and subsidy copy is not used.

## Verification notes

The project source was syntax-checked across all TypeScript files. A full dependency-backed production build could not be run in this environment because package installation did not complete. Run `npm ci`, `npm run lint` and `npm run build` in a network-enabled development environment before deployment.


## Follow-up fixes — December 2026

- Seasonal mode now takes precedence over saved decorative themes while active, so the Christmas/New Year canvas and accent palette are visible. The saved theme returns when Classic mode is selected.
- Christmas styling uses a stronger Santa-red, evergreen and warm-white palette, a Santa hat on the Course Mate brand, a 🤶 seasonal marker and four-point star effects. The Seasonal Mode settings no longer use the sparkle-style icon.
- Raised the timetable editor above the mobile bottom navigation and accounted for the mobile safe-area inset.
- Back-to-Campus Checklist now supports adding, editing, deleting, completing, restoring the starter list and clearing completion marks. Existing saved boolean checklist data is migrated without losing completed items.
- Campus Wrapped sharing remains plain text through the device share sheet (or clipboard fallback); a separate `.txt` download is now available.
- Validation: all 60 TS/TSX source files passed TypeScript transpilation syntax checks. Full type-check/build could not be completed because dependency installation timed out in this environment.


## CourseMate community and brand release — December 2026

- Added a release-keyed community announcement modal. It waits until the splash screen and first-run onboarding have completed, appears on Home, remembers dismissal on the current browser/device, and can be reopened from the Home community card.
- Added the official WhatsApp community invitation to Home, My Academic Space and the release announcement.
- Added grouped official social destinations for CourseMate, The Sisco Initiative and Sisco Ask (Developer), including Sisco Ask's supplied LinkedIn, GitHub, X, TikTok and portfolio URLs.
- Added permanent attribution: “A product of The Sisco Initiative” and “Developer: Sisco Ask”, while preserving existing “Built by Sisco” / “Designed & built by Sisco” credits and portfolio links. These attributions are independent of the Sisco promotional campaign expiry.
- Focus Timer hardening: guarded completion against repeated effect execution, made local timer counters/history persistence resilient to storage errors, removed storage writes from state updater callbacks, and made the five-minute break actually start and run with a skip control.
- Added stronger dark and seasonal modal-surface contrast rules, including dialogs mounted outside the main screen container.
- Verification: all 62 TS/TSX source files passed TypeScript transpilation syntax checks, and `src/index.css` passed PostCSS parsing. A full type-check and production build remain unverified because `npm ci` timed out twice in this environment; run `npm ci`, `npm run lint` and `npm run build` before deployment.

### PWA update detection and banner polish — December 2026
- Replaced the hourly service-worker update poll with an immediate check after registration and a 30-second periodic check while the app is open.
- Re-checks when the tab becomes visible, regains focus, or reconnects to the internet.
- Restyled the update notice as a responsive, dark-mode-aware CourseMate banner with a clear “Update & refresh” action and an updating state.
- Kept the update user-controlled: the app detects new releases promptly and lets the student choose when to reload, avoiding surprise interruptions during study or timetable use.
- Deployment note: the hosting layer must serve the service-worker script and app HTML with revalidation/no-cache headers; otherwise a CDN or browser cache can still delay update detection. The updated source must also be rebuilt and redeployed.
