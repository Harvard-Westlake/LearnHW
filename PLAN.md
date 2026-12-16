# Molecule Builder — planning draft

Status: initial builder implementation started, 2026-12-01. This document still describes the broader target and open chemistry decisions.

## Idea

A learner assembles 2D molecular models from a palette of basic elements. Each atom is a circle with its element symbol inside, its full element name beneath, and visible valence lines extending outward. The learner can drag those lines to form bonds, rearrange a model, and keep several separate models on the workspace at once.

## Core behavior

- The element data and table cover hydrogen through xenon (atomic numbers 1–54). Every element is placeable. Helium, neon, argon, krypton, and xenon have zero bond lines. Hydrogen bonds with other elements to make molecules. Transition metals in periods four and five use one representative oxidation state each in this teaching model; their full range of chemistry remains later work.
- Dragging an atom from the palette creates a circular atom in the workspace. Its symbol sits inside the circle and its full element name beneath it, including when the atom is part of a larger model.
- Each atom has visible valence lines sticking out of it. The learner drags an available line to another atom's available line to create a bond. Joining atoms merges their models when appropriate. Bonding the same two atoms again can create a double or triple bond where the chosen chemistry rules allow it; each bond order consumes the corresponding capacity on both atoms. Selecting an atom or bond provides a way to remove it.
- A connected set of atoms forms one model. Each model can be dragged independently so multiple molecules can be built, moved, and compared on the same screen.
- Each model displays its chemical formula with proper subscripts, such as `H₂O` or the requested formatting example `NO₄`. The formula reflects the atoms currently in that model, including unfinished arrangements. The formula is distinct from the symbol and full name displayed for each atom.
- When a completed, supported structure matches a verified molecule or compound, show its name as well as its formula. Otherwise show the formula without inventing a name. Identification must account for bond connectivity or ionic composition, as appropriate; a formula alone does not always identify a unique molecular substance.
- Make occupied and available nodes visually distinct. Prevent bonds that exceed the builder's chosen capacity rules, and make an incomplete arrangement clear without treating experimentation as an error.

## Chemistry decisions before implementation

- This is a teaching model, so decide which valence and bonding rules it represents. A single fixed bond count per element will not describe every compound, especially for transition metals. The rules should specify the supported state for each atom and show its available lines accordingly.
- Support ionic behavior where appropriate. Show an ionic connection with a distinct dashed connector, visible positive and negative charge markers, and an adjacent `Ionic` label or persistent legend. Shape and text must distinguish it from solid covalent lines even without color. This is a schematic connection; a verified ionic result is labeled as a compound or formula unit rather than a discrete molecule. The ionic charge and composition rules still need to be specified before implementation.
- Single, double, and triple bonds are in scope. The intended gesture is repeated connection of available lines between the same atoms to increase bond order, with a selected bond removable. Confirm the exact interaction before implementation.
- Hydrogen atoms are placed explicitly and can bond to other atoms. Do not silently add hydrogen to unfinished structures.
- Use only a reviewed catalog of named structures and ionic compounds instead of naming arbitrary formulas. Ion charges needed for supported ionic compounds are in scope. Charged molecular ions, radicals, and unusual valence states remain later work unless deliberately included.

## Learner experience to settle

- Choose whether the workspace starts empty or with a short example.
- A selected atom can be removed alone or with its whole connected model; a selected bond can be removed separately. Other models stay in place.
- Save the workspace locally so atom choices, bonds, model positions, and any supported learning progress survive a reload, following the earlier reload-persistence requirement. Do not assume cross-device sync or an account.
- Keep the diagram 2D to fit the website's current visual language. Check that full element names remain readable beneath nearby atoms without hiding bonds.

## Layout and element tiles — implemented 2026-12-02

- Use two main columns below the page heading. On the left, put **How to build** first and **Selection** immediately below it. On the right, put the **Elements** table at the top and the **Workspace** directly below it. Keep this reading order clear when the columns stack on a narrow screen.
- Arrange the element buttons as the first five periods of a periodic table: H and He at opposite ends of the first row; Li–Ne and Na–Ar in their normal group positions in the next two rows; K–Kr and Rb–Xe across the fourth and fifth rows. Keep the periodic-table gaps, and omit the **Elements** heading above the table to save vertical space.
- Keep table buttons short: show only atomic number and a prominent symbol so the Workspace can sit higher. Retain the site's typography, colors, borders, focus treatment, and metal accent.
- Show the full periodic-table tile in **Selection** when an atom is selected: number in the upper left, atomic mass in the upper right, prominent symbol, and element name below, following the supplied hydrogen image's information layout. A selected bond still needs a clear way to identify and remove that bond; keep the existing **Remove bond** action. Keep an understandable empty-selection state without adding descriptive text to a selected atom.
- Omit the explanatory paragraph beginning “This is a simplified teaching model” from **How to build**.
- Put the drag-or-tap placement instruction in step 1 of **How to build** so it does not take space above the table.
- Show a dash for technetium's atomic weight in Selection because it has no standard atomic weight.
- Preserve drag and tap placement from the table, atom and bond selection, removal actions, and workspace saving. Make the dense table readable and operable with keyboard, mouse, and touch at smaller widths; adjust tile sizing or overflow without scrambling element positions.
- Dragging an atom or connected model until one of its atoms overlaps an atom in a different model should create a supported bond on release. Use the existing bond-spacing behavior to move the joined atoms apart. Keep node dragging/tapping for deliberate bonds and double or triple bonds; unsupported overlaps should not create bonds.

## Formatting reference

Use `https://learnhw.web.app/admin` for all page and widget formatting: typography, color tokens, panels, controls, spacing, and responsive behavior. The live page was unavailable to the current browsing tools, so its local implementation in `app/src/admin/StyleGuide.tsx` and `app/src/index.css` is the current concrete reference. Compare against the live page before implementation is considered finished.

## Chemistry references for later validation

- IUPAC Gold Book: [valence](https://goldbook.iupac.org/terms/view/V06588), [molecular formula](https://goldbook.iupac.org/terms/view/M03987), and [isomer](https://goldbook.iupac.org/terms/view/I03289).
- IUPAC Gold Book: [ionic bond](https://goldbook.iupac.org/terms/view/IT07058). Royal Society of Chemistry: [noble gases are unlikely to form compounds under ordinary conditions](https://edu.rsc.org/infographics/looking-at-groups-1-7-and-0-on-the-periodic-table/4020691.article).
