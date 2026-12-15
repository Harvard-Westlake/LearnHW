# LearnHW Latin Scansion

A Latin poetry practice website built with React, TypeScript, and Vite for Firebase project **learnhwcircuits**. The homepage and `/latin` open the new workbench; `/admin` retains the existing Harvard–Westlake style guide.

The workbench includes 34 passages across 12 forms, manual syllable and division annotation, scansion checking, sequential hints, meter identification, a downloadable poem library, and a two-part How-To guide. Progress is saved in this browser without requiring an account. Wrong guesses stay on the same passage. Answers revealed by name do not earn points.

## Run locally

```sh
cd app
npm ci
npm run dev
```

Open the URL printed by Vite (normally `http://127.0.0.1:5180`).

## Check and build

```sh
cd app
npm test
npx eslint src/latin src/App.tsx
npm run build
```

The build writes Firebase-ready files into `public/`, alongside the existing static resources. Those generated files are ignored by Git, so build this checkout before deploying.

## Deploy

From the repository root, with the Firebase CLI installed and signed in:

```sh
firebase deploy --only hosting --project learnhwcircuits
```

The configured Hosting site is `learnhwcircuits` (`https://learnhwcircuits.web.app`).

## Maintain the poetry library

The requirements are in `PLAN.md`. The website's source is in `app/src/latin/`:

- `corpus.ts`: explicit, passage-specific syllables, scansion keys, accepted variants, and source metadata.
- `model.ts`: grading, hint order, and score rules.
- `meters.ts`: meter definitions and the division conventions used for grading.
- `Guide.tsx`: scansion rules and meter reference.
- `LatinApp.tsx` and `latin.css`: practice, library, and accessible controls.
- `SOURCES.md`: provenance and editorial notes.

Scansion is checked against the encoded keys, not inferred from spelling. For a new passage, verify the text against an identified edition, review its quantities and metrical divisions, document any valid alternatives, and add a regression test when it introduces a new edge case. `verse()` checks syllable/key lengths and builds the boundary positions. Wrap an entire elided syllable in brackets in the transcript. Use `X` for anceps, and `|` between the teaching units documented in the guide. Additional accepted readings belong in the line's `solutions` array.

There is no runtime dependence on scraping external text sources. Text downloads contain the displayed excerpt, source, edition, and attribution; the source links lead to the complete works. Reference-only forms remain outside scored play until suitable annotated passages are added.
