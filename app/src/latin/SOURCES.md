# Latin text sources and editorial conventions

Catalog prepared 11 December 2026. These source files embed the displayed readings and answer keys, so a remote edition changing does not silently change a graded exercise. Keys are authored for these excerpts and structurally validated; this is not a general automatic Latin scanner or a claim of independent expert certification.

## Editions and downloadable originals

- Catullus: E. T. Merrill, 1893, [Perseus Latin TEI XML](https://github.com/PerseusDL/canonical-latinLit/blob/master/data/phi0472/phi001/phi0472.phi001.perseus-lat2.xml). [Merrill's book and metrical introduction](https://www.lavenderink.org/catullus/merrill.pdf).
- Virgil: J. B. Greenough's *Bucolics, Aeneid, and Georgics*, 1895, [Perseus Eclogues directory](https://github.com/PerseusDL/canonical-latinLit/tree/master/data/phi0690/phi001), Latin file `phi0690.phi001.perseus-lat2.xml`.
- Horace, Odes: Shorey and Laing, 1919, [Latin Wikisource](https://la.wikisource.org/wiki/Carmina_(Horatius)). Each numbered poem has PDF/EPUB export.
- Horace, Epodes: [Library of Congress digitized collected works](https://tile.loc.gov/storage-services/public/gdcmassbookdig/poemataworksofho00hora/poemataworksofho00hora.pdf). The catalog links this identified scan instead of relying on the uncredited Wikisource Epodes transcription.
- *Pervigilium Veneris*: [Latin Wikisource, 1848 edition transcript](https://la.wikisource.org/wiki/Pervigilium_Veneris), exportable as PDF/EPUB.
- Tiberianus, poem 1: [University of Calgary thesis appendix, PDF page 122](https://central.bac-lac.canada.ca/.item?app=Library&id=MR81407&is_thesis=1&oclc_number=884615405&op=pdf#page=122), reproducing the Latin from Duff and Duff, *Minor Latin Poets*, 1935. Only original Latin, not the thesis author's discussion, is reproduced in the app.

Original ancient Latin is public domain. Perseus digital text material is attributed to the Perseus Digital Library and its named editors; Latin Wikisource transcriptions are attributed to their contributors. Their applicable CC BY-SA 4.0 terms are linked in the source collections: <https://creativecommons.org/licenses/by-sa/4.0/>. Adapted digital transcription text in this corpus is shared on those terms; consult the individual source header for additional edition details. Original Latin in the print/PDF editions is public domain; this does not assert rights over modern editorial discussions, introductions, or translations, which are not reproduced.

Display adaptations include capitalization, punctuation, and u/v normalization. The syllable hyphens and elision brackets in `corpus.ts` are annotation notation; they are removed to reconstruct the reading text. Downloads preserve source attribution. Full-work downloads remain available at the source, while the app's Text buttons download only the displayed excerpt.

## Scansion decisions

- Keys are explicit rather than generated from a guessed meter or guessed vowel lengths. Tests check structural integrity, legitimate alternatives, and game behavior; they do not independently establish philological correctness.
- Divisions immediately before and after an elided syllable are treated as the same edge. Either notation is accepted; duplicate dividers are rejected.
- Final `X` accepts either long or short. Elided syllables require the Elided mark and do not occupy a position in the pattern.
- Catullus 22.2 accepts ordinary elision in *homo est* and prodelision in *homost* as two complete solutions. Grading does not combine positions from incompatible solutions.
- *O et* in Horace 1.1.2 retains hiatus, rather than eliding the interjection.
- Catullus 51 uses its intact first stanza; its damaged second stanza is excluded.
- *Omnis* in Eclogue 4.2 is the long-vowel accusative plural in -is.
- Lyric grouping conventions are stated in the guide: Asclepiads use a base, choriambs, and ending; Alcaic lines use the displayed cola/groupings. They are not all ordinary feet. Pentameter is explicitly divided into two halves.
- Adonics are isolated line-form exercises, not competing labels for complete Sapphic stanzas.
- Archilochian schemes and iambic tetrameter are reference material. More passages need keys before those exact forms enter graded play. The separate Alcmanian couplet category has three examples.

Grammar references: [Allen and Greenough §625](https://www.hhhh.org/perseant/libellus/aides/allgre/allgre.625.html), [§626](https://www.hhhh.org/perseant/libellus/aides/allgre/allgre.626.html), and the Dickinson College Commentaries edition's chapters on [syllables](https://dcc.dickinson.edu/grammar/latin/syllables) and [syllable quantity](https://dcc.dickinson.edu/grammar/latin/quantity-syllables). The How-To text is an original instructional summary with references, not a reproduction of a textbook.
