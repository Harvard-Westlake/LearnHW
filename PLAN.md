# LearnHWMorgan Overhaul

## Style

- Match the existing Harvard-Westlake style guide at `/admin`, including its red, black, and gold palette, typography, square-edged panels, buttons, and form controls.
- Retain the playful retro workbench aesthetic with small pixel details.
- Keep text, symbols, labels, and measurements clear and readable.
- Preserve accessible contrast, visible keyboard focus, and text explanations alongside color indicators.

## New website: Latin poetry scansion

Build a learning game that presents Latin poetry, lets the player scan it, and asks them to identify its meter. This document records the overhaul requirements; implementation will follow separately.

### Practice flow

1. Present a few lines or complete stanzas from the imported poem library. Use complete elegiac couplets and complete lyric stanzas so the passage contains enough information to distinguish the answer. Never ask the player to distinguish an elegiac couplet from hexameter using only its hexameter line.
2. Let the player guess the meter directly or toggle **Scan it myself** to annotate every displayed line first. Toggling the tools preserves their work.
3. Let the player mark syllables as long or short, indicate elision, and insert or remove divisions between feet. Divisions must be possible inside words, not just between words. Explain anceps and accept either permitted quantity in those positions.
4. **Check scansion** evaluates all displayed lines. Identify missing marks, incorrect quantities, and missing or extra divisions separately. Give useful explanations without revealing unrelated unfinished answers. Checking scansion does not submit a meter guess or advance the exercise.
5. A correct meter guess completes the question and enables **Next**. An incorrect guess keeps the same passage active and supplies the next hint. There is no automatic advance after an incorrect guess.
6. Provide **Hint** and **Show scansion** controls. Show scansion gives up the annotation challenge by revealing quantities, but the player can still try to identify the meter.

Keep the author, poem identification, and source available after the answer is revealed; avoid titles or metadata that disclose the meter before the guess.

### Sequential hints

Each passage tracks its own hint stage, which only moves forward:

| Stage | What becomes visible |
| --- | --- |
| 0 | Original Latin, without answer markings. |
| 1 | Long and short syllables and any elisions; no foot divisions or meter name. |
| 2 | The same scansion with divisions between feet or the appropriate metrical units. |
| 3 | The meter name and a short explanation connecting its pattern to the passage. |

The first wrong meter guess automatically reveals stage 1. Each further wrong guess or press of **Hint** advances one stage, up to stage 3. **Show scansion** reveals at least stage 1 without skipping ahead to the meter. Preserve the player's annotations separately from the answer overlay.

After stage 3, require the player to select the correct answer before enabling Next, and record the exercise as revealed. Repeated incorrect guesses never skip the passage or earn points.

### Score

- Track correct meter identifications, distinguishing unassisted answers from answers made with hints or scansion feedback.
- Track revealed answers separately; selecting an answer after its name has been shown does not earn a correct-answer point.
- Show first-attempt accuracy and the number of completed questions, with clear labels for assisted and revealed results.
- Keep manual scansion results separate: quantity accuracy and division accuracy across the displayed lines.
- Award credit once per exercise. Repeated submissions or checks cannot inflate the score. Preserve the score during a session; offer an explicit reset.

## Meters and initial poem catalog

Use the following downloadable source collections. A collection download can contain several poems; every catalog entry below has a source route. These are original Latin texts, not ready-made answer keys.

- **V** — [Virgil's Eclogues, Perseus TEI XML](https://github.com/PerseusDL/canonical-latinLit/tree/master/data/phi0690/phi001), Latin file `phi0690.phi001.perseus-lat2.xml`; download the raw Latin file or the repository archive.
- **C** — [Catullus, Perseus TEI XML](https://github.com/PerseusDL/canonical-latinLit/blob/master/data/phi0472/phi001/phi0472.phi001.perseus-lat2.xml); download the raw Latin file or the repository archive.
- **H** — [Horace's Odes, Latin Wikisource](https://la.wikisource.org/wiki/Carmina_(Horatius)); select the numbered poem and use its PDF or EPUB export. The collection identifies the Shorey–Laing edition of 1919.
- **E** — [Horace's Epodes, Latin Wikisource](https://la.wikisource.org/wiki/Epodi); numbered poems offer PDF/EPUB export. This transcription does not identify its edition, so verify its text against an identified edition before annotating it for the quiz. An additional downloadable edition is [Horace's works, Library of Congress PDF](https://tile.loc.gov/storage-services/public/gdcmassbookdig/poemataworksofho00hora/poemataworksofho00hora.pdf).
- **P** — [Pervigilium Veneris, Latin Wikisource](https://la.wikisource.org/wiki/Pervigilium_Veneris), with PDF/EPUB export.
- **T** — Tiberianus, poem 1, *Amnis ibat inter arva*, Latin text in the appendix of this [downloadable University of Calgary thesis](https://central.bac-lac.canada.ca/.item?app=Library&id=MR81407&is_thesis=1&oclc_number=884615405&op=pdf#page=122), citing Duff and Duff's *Minor Latin Poets*. Use the appendix as a locating source and verify the transcription against that edition.

| Quiz category | Poems to import | Treatment |
| --- | --- | --- |
| Dactylic hexameter | Virgil, *Eclogues* 1, 4, 6 (**V**) | Begin with short, intact passages. |
| Elegiac couplets | Catullus 70, 85, 101 (**C**) | Always display complete hexameter–pentameter pairs. |
| Iambic trimeter | Catullus 4 and 52 (**C**); Horace, *Epode* 17 (**E**) | Teach the permitted substitutions alongside the basic pattern. |
| Choliambic / scazon | Catullus 8, 22, 31 (**C**) | Explain its distinctive altered ending. |
| Lesser Asclepiad, repeated lines | Horace, *Odes* 1.1, 3.30, 4.8 (**H**) | Start with the Asclepiad family label; introduce the exact form in advanced practice. |
| Greater Asclepiad, repeated lines | Horace, *Odes* 1.11, 1.18, 4.10 (**H**) | Separate from the lesser form when exact forms are being tested. |
| Sapphic stanza | Catullus 11 and 51 (**C**); Horace, *Odes* 1.2 and 1.22 (**H**) | Show a complete four-line stanza; avoid the damaged second stanza of Catullus 51 in initial practice. |
| Trochaic tetrameter catalectic / trochaic septenarius | *Pervigilium Veneris* (**P**); Tiberianus 1 (**T**) | Advanced practice; two independent poems are available. |
| Phalaecean hendecasyllables — additional common form | Catullus 1, 5, 13 (**C**) | Include as a normal practice category. |
| Alcaic stanza — additional common form | Horace, *Odes* 1.9, 1.37, 2.14 (**H**) | Show complete four-line stanzas. |
| Alcmanian couplet — related dactylic couplet form | Horace, *Odes* 1.7, 1.28 (**H**), and *Epode* 12 (**E**) | Advanced practice: hexameter alternating with dactylic tetrameter. |

### Clarifications and less common forms

- **Adonic** is included as a line-form exercise and in the guide. Use Catullus 11.4 and 51.4 (**C**) and Horace, *Odes* 1.2.4 (**H**). These are three examples within downloadable parent poems, not three independent Adonic poems. Keep line-form exercises separate from whole-stanza questions, so Adonic and Sapphic are not competing answers to the same prompt.
- **Archilochian** was requested twice; treat it as one family. Different schemes combine different line forms, and numbering conventions vary. Explain the component lines rather than giving the entire family one scansion pattern. Reference examples: Horace, *Odes* 1.4 and 4.7 (**H**), and *Epodes* 11 and 13 (**E**). Keep these exact schemes in the guide initially; admit each to scored practice only when there are multiple verified examples of that same scheme. The separately named Alcmanian couplets above already have three examples.
- **Iambic tetrameter** is deferred from the initial scored library. Catullus 25 (**C**) supplies a catalectic example, also called iambic septenarius. More examples exist in Latin drama, but add that category only after locating and annotating multiple suitable passages. This is a corpus limitation, not a claim that the meter is rare throughout Latin literature.
- Do not offer a family name and its subtype as mutually exclusive answer choices. Set the question's classification level explicitly and accept equivalent terminology.

Meter classifications should be checked against [Allen and Greenough, lyric verse](https://www.hhhh.org/perseant/libellus/aides/allgre/allgre.625.html), [their Horatian meter catalog](https://www.hhhh.org/perseant/libellus/aides/allgre/allgre.626.html), and [Merrill's downloadable Catullus edition and metrical introduction](https://www.lavenderink.org/catullus/merrill.pdf). The [Fleming reader](https://users.pfw.edu/flemingd/LatinTEXTS/M_F_Reader.pdf) provides another educational reference for Catullan forms.

## Importing poems and preparing reliable answers

- Import the curated original Latin from downloadable XML, text, or edition PDFs; preserve verse lines, stanza boundaries, poem identifiers, and line numbers. Manually verify PDF transcriptions and OCR.
- For every poem, record the author, work, edition, source URL, download location, revision or version, attribution, and applicable reuse terms. Pin the text used by the answer key; do not silently mix readings from different editions.
- Store reviewed annotations for every playable excerpt: syllables, quantities, elisions, metrical divisions, meter classification, accepted alternative readings, and explanations of difficult positions.
- Use dictionaries and metrical tools to assist preparation, but require review before an excerpt becomes a graded question. Unmarked Latin spelling alone cannot reliably establish every vowel quantity.
- If a passage has more than one valid scansion, accept each reviewed complete solution. Do not combine incompatible pieces of different solutions into a supposedly valid answer.
- Distinguish conventional foot boundaries from metron, colon, caesura, and diaeresis markings. Grade the appropriate units for each meter; do not force every lyric line into a hexameter-style foot exercise. State the division convention in the guide and allow documented equivalent conventions.
- Offer imported poems for reading and downloadable text with attribution. Bundle prepared exercise data with the site so play does not depend on live scraping or third-party cross-origin access.
- Any future arbitrary text import may be used for ungraded annotation immediately, but must not claim authoritative grading before a reviewed answer key exists.

## Openable How-To guide

Provide a clearly labeled **How-To** button available during practice. Organize the guide into two sections, with worked examples and a compact notation legend.

### 1. How to scan Latin

Cover the rules needed for the included poems, moving from basic rules to clearly labeled exceptions:

- Syllabification, vowel groups and diphthongs, consonantal versus vocalic i/u, and how spelling conventions vary between editions.
- Long and short vowels versus long/heavy and short/light syllables: a short vowel can occur in a syllable long by position. Explain length by nature and position, consonant groups across word boundaries, x/z, h, qu, and aspirated consonants. Explain the variability of mute-plus-liquid groups.
- Elision before a following vowel or h, including vowel plus final m; treatment of *es/est*; and how elided syllables appear in the annotation tools.
- Line-final anceps and brevis in longo; hiatus, synizesis, and other exceptional treatments when they occur in the selected passages. Identify exceptions rather than teaching them as universal defaults.
- How morphology, dictionary quantities, and Greek words or names help establish quantities that spelling does not reveal.
- How to group syllables into the appropriate metrical units; substitutions, resolution, catalexis, and the limits specific to each form.
- The difference between foot boundaries, word boundaries, caesurae, and diaereses; the difference between metrical rhythm and word accent.
- A complete worked example: divide the text, account for elision, assign quantities, mark divisions, identify the pattern, and check the result.

Explain these building blocks explicitly:

| Unit | Pattern | Explanation |
| --- | --- | --- |
| Iamb | ⏑ – | A short syllable followed by a long syllable. |
| Dactyl | – ⏑ ⏑ | A long syllable followed by two short syllables. |
| Spondee | – – | Two long syllables; can substitute in specified positions, not everywhere. |
| Trochee | – ⏑ | A long syllable followed by a short syllable. |
| Anapaest | ⏑ ⏑ – | Two short syllables followed by a long syllable. |
| Tribrach | ⏑ ⏑ ⏑ | Three short syllables, relevant to some resolved patterns. |
| Choriamb | – ⏑ ⏑ – | A useful four-syllable unit for understanding some lyric forms. |

Use `–` for long, `⏑` for short, `x` for anceps, `|` for a foot division, and a separate labeled symbol for a central division. Always provide readable text equivalents.

Base the quantity and syllabification explanations on [Allen and Greenough: Syllables](https://dcc.dickinson.edu/grammar/latin/syllables), [Quantity of Syllables](https://dcc.dickinson.edu/grammar/latin/quantity-syllables), and [General Rules of Quantity](https://dcc.dickinson.edu/grammar/latin/general-rules-quantity), with the verse references above for meter-specific rules.

### 2. The meters

- Explain every scored form in the catalog, plus the Adonic line and the deferred Archilochian and iambic tetrameter forms.
- For each, show its reviewed schematic pattern, allowed substitutions, characteristic ending or internal division, line/stanza structure, distinguishing features, and a scanned example linked to its poem.
- Explain that elegiac couplets alternate hexameter and pentameter; the pentameter's two halves should not be represented as five ordinary interchangeable feet.
- Explain that iambic trimeter has three metra, normally corresponding to six iambic feet, and that tetrameter counts metra rather than simply four individual feet.
- Show how the shorter Adonic line completes a Sapphic stanza and how a repeated line form differs from a mixed-line stanza.
- Teach Asclepiad and Archilochian families through named component forms, with a consistent glossary rather than relying on ambiguous numbering alone.

## Accessibility and presentation

- Preserve the style above while giving the Latin text generous spacing and a font that clearly displays macrons, breves, and scansion symbols.
- Keep annotation controls usable by touch, mouse, and keyboard. Provide clear selected states, visible focus, undo, and a way to clear annotations deliberately.
- Do not communicate mistakes through color alone. Add labels or symbols with accessible names, and announce checking results and hints without unexpectedly moving focus.
- Make the How-To panel keyboard accessible, return focus when it closes, and keep text readable on small screens and at increased zoom.
- Keep the poem readable as connected verse while providing an accessible syllable-by-syllable annotation interface.

## Implementation checks

- Review every catalog excerpt against its pinned source and accepted scansion before publishing it as a graded question.
- Verify grading of elision, final anceps, accepted alternatives, divisions inside words, and incomplete annotations. Ensure incompatible alternatives cannot be mixed into a false positive.
- Verify that wrong guesses never advance, hints appear in order, revealed answers earn no correct-answer point, and repeated checks cannot duplicate credit.
- Verify complete couplets/stanzas, unambiguous answer choices, preservation of manual work, and separate feedback for quantities and divisions.
- Check keyboard-only use, screen-reader labels and announcements, symbol rendering, contrast, touch targets, and small-screen layout.
- Verify every source download and its attribution during corpus preparation; the links identify available source material, not completed imports or annotation keys.
