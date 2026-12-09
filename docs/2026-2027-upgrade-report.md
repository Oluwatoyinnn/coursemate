# Course Mate 2026/2027 upgrade report

## Scope

This update was applied to the existing React 19 + TypeScript + Vite project. It is a focused, preservation-first upgrade; the official timetable, examination dataset, PWA setup, live-counter integration and existing navigation were not replaced.

## Implemented in this package

- Consolidated appearance-skin and seasonal-class application into one theme controller. Seasonal modes now temporarily take precedence without deleting the student's selected Classic skin; returning to Classic restores that skin.
- Refined Christmas light/dark surfaces toward warm ivory and cranberry/burgundy, with evergreen retained only as a supporting accent.
- Refined New Year surfaces around midnight navy and blue.
- Scoped the final seasonal global-navigation treatment to the application shell and neutralised seasonal background/border leakage on page-level headers in the main content.
- Reworked the Santa hat as a proportionate layered CSS illustration with a curved red crown, fluffy trim and pom-pom.
- Improved Academic Space's introductory dashboard and added actual tracked study minutes, active goals, reminders, checklist completion and lecture-session counts.
- Corrected Focus Mode choices to 15, 25 and 50 minutes. The countdown now uses an absolute end timestamp, persists active/paused state locally, and recalculates remaining time rather than decrementing a counter blindly.
- Added reminder time selection, inline reminder editing, overdue labelling and date/time ordering. Existing reminder records without a time remain readable.
- Added goal editing, category, priority and optional target date while retaining old goal records.
- Added a self-contained Canvas-based Campus Wrapped PNG export; existing text export and native text sharing remain available.
- Added visible keyboard focus treatment and reduced-motion handling for seasonal effects.

## Preservation baseline

The following files were SHA-256 hashed before edits and re-hashed after edits. Every listed file is unchanged.

| Protected file | SHA-256 |
|---|---|
| `src/data/timetable.ts` | `24f5b97cb5b1ddd9bc471f63f1a41f527c3fa42947ff2669d8eaa2cc001a47ee` |
| `src/data/timetableData.json` | `df956b90fd074079ce09eda92b3e660c887c177cc049c56ae190e7f3672ccaaf` |
| `src/data/examTimetables.json` | `34232193a010d1ae553f058e3f7c42fbe807ad9b5f4ac77ca73f1d84adb4b38f` |
| `src/components/StudentCounter.tsx` | `e839a6b8f0730276b04052f560147359a846b89fc6522c1e2c30d24f07c1d915` |
| `src/utils/liveCount.ts` | `1504ffd51e48de789defd13c17396142e78a940dd7bc0b1f3363cbe6b0f29192` |
| `src/utils/alarmAudio.ts` | `4f4d050f49198a215bdfd330818c6fefc3c79198c4f4de4fb4aa8b75e079fd77` |
| `src/utils/calendarReminders.ts` | `86c8a7124c43515f9609e87c7d9fa9a0c43997b48fba18ac2cd7d80e235c432c` |
| `src/data/activeAds.json` | `c7dd04d4488b9f5fee83886d8ba02457c1d04052bd2c6588a2f333d074f4c556` |
| `src/components/SiscoShowcaseModal.tsx` | `fdcd55e15883267e64da7dd5e72a3ac22f2c4548b9262e8195747b663be3aa49` |
| `vite.config.ts` | `5fa57de1e1e1b390ccc2d13be3a7fde86a6ba850e0355226b695fbed1f4ed16b` |
| `public/sw-extra.js` | `369c5bb5134e22103e7f7bd3638b0473abc14e1816971ad03a0670b59dbdb5cf` |
| `src/utils/notifications.ts` | `a6c497fd08e9869824941bb7a9fcdc1c26ba4b3e5127b3e8a13ce50f00ec6528` |

In the first upgrade pass, the modified source files were `src/App.tsx`, `src/index.css` and `src/pages/StudentSpacePage.tsx`. The follow-up implementation below additionally changes `src/pages/ExamsPage.tsx` and `src/components/Starfield.tsx`. The unchanged Sisco showcase and active-ad data retain the existing Sisco Initiative material and programme prices (₦45,000, ₦35,000 and ₦40,000).

## Verification

- Original uploaded ZIP integrity: passed (`ZipFile.testzip()` returned no corrupt member).
- Source JSON validation: passed for all JSON files under `src/data/`.
- TypeScript/TSX syntax transpilation: passed for 60 source files with zero syntax/transpile diagnostics using the globally available TypeScript compiler API.
- Protected-file SHA-256 comparison: passed for all seven files above.
- Full TypeScript type-check: **not completed**. The project dependencies were not available in the environment. `npm ci` timed out; an offline retry reported that `yallist@3.1.1` was not cached. A direct `tsc --noEmit` consequently stopped because `vite/client` and `vite-plugin-pwa/client` type packages were missing.
- Production build, browser startup, real desktop/mobile interaction, service-worker/offline operation and end-to-end UI checks: **not verified** because dependency installation could not complete in this environment.

## Run and verify locally

Requires Node.js 18 or newer.

```bash
npm ci
npm run lint
npm run build
npm run dev
```

Then test the six light/dark + Classic/Christmas/New Year combinations, switch themes without refreshing, refresh during an active Focus session, edit reminders/goals, export Campus Wrapped as PNG, and check timetable/exam editing at narrow mobile widths.

## Remaining limitations

- Browser notifications are not represented as guaranteed scheduled alerts. A web app cannot promise closed-app delivery without a push service and supported platform permission.
- The new PNG export uses the browser's Canvas API and does not depend on an external rendering service.
- The external resource links and GetDirections destination already present in the source were preserved; no new partner API or credential integration was fabricated.
- Full visual QA and a successful production build still need to be run in an environment where `npm ci` can complete.


## Follow-up implementation — user-approved visual pass

The follow-up pass was made on top of the previously updated project ZIP. It adds the changes requested after reviewing the Academic Space screenshot:

- Rebuilt Campus Wrapped as a dedicated 1080 × 1920 Canvas poster with a cover, actual focus/session and study-time metrics, completed-goal count, checklist percentage, four personal reflection panels and branded closing panel.
- Added Signature and Social poster editions, preview, PNG download, native image sharing where supported, text sharing and TXT fallback. The poster palette follows light/dark mode, Christmas/New Year palettes and the existing Classic appearance skin. Values come from saved Course Mate data; missing activity is not invented.
- Updated Academic Resources: removed Past Questions, replaced Course Materials with Updates (`https://www.funaab101.xyz/updates`), and set E-Library to (`https://www.funaab101.xyz/e-library`). FUNAAB OpenCourseWare remains.
- Corrected GetDirections branding and restored the actual existing integration destination from `OFFICIAL_METADATA.directionServiceUrl` (`https://funaab.getdirection.xyz`); it is no longer described as Google Maps.
- Moved the examination-entry editor into a document-level portal above the fixed mobile navigation, with full-height mobile layout, safe-area padding, internal scrolling, background-scroll lock, Escape dismissal and backdrop dismissal.
- Added shared dark-mode modal/input surface corrections, restrained Christmas snowfall and New Year starburst effects, reduced-motion handling, Santa hat treatment on the Course Mate wordmark and a selected mobile navigation item.

### Follow-up verification

- TypeScript/TSX transpile syntax check: passed for all 60 `.ts`/`.tsx` source files with zero syntax diagnostics using the globally available TypeScript compiler API.
- Full TypeScript type-check: not completed; local project type packages (`vite/client` and `vite-plugin-pwa/client`) are unavailable because `npm ci` timed out.
- Production build: not completed; `npm run build` reports `vite: not found` because dependency installation did not finish.
- Browser/device QA: not performed in this environment. The responsive modal and visual exports therefore remain unverified in a real browser.
- Preservation hashes for the timetable, exam dataset, counter, alarm, reminder, PWA and commercial data are recorded in the final delivery summary.
