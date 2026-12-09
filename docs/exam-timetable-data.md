# Personal examination timetable

The 2026/2027 First Semester examination data is stored separately in `src/data/examTimetables.json` and imported from the three TIMTEC PDFs supplied for this project:

- eCAT 2026/2027 First Semester — Final Copy
- e-Examination 2026/2027 First Semester — Version 2
- Written Examination 2026/2027 First Semester — Version 2

The source data is not merged into or used to overwrite `src/data/timetable.ts` or `src/data/timetableData.json`.

## Personalisation

- The initial exam-course basket is seeded from the student's existing Course Mate course selection, which is already derived from their saved college, department and level.
- If the student changes their college, department or level, the suggested exam-course basket is refreshed from the same primary timetable curriculum source.
- Students can add or remove courses from the exam basket independently. This does not change their lecture timetable.
- Exam schedule edits and hidden entries are stored in the student's local profile. The imported TIMTEC source data remains unchanged.
- The Timetable screen supports Regular, Exams and Combined display modes. Switching modes does not replace or delete the underlying lecture timetable.

## Source and verification

TIMTEC is the source authority for the imported examination schedules. Students should check official university/TIMTEC updates for later revisions. FUNAAB 101 is not presented as an official verification source.

The eCAT and written examination PDFs publish time ranges. The e-Examination PDF publishes start times only in entries where no end time is supplied; the app intentionally does not invent an end time.
