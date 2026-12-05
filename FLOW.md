# Molecule Builder — learner flow draft

Status: concept draft, 2026-11-30.

## First visit

The learner sees a palette of the first 20 elements and a large 2D workspace. A short instruction invites them to place any element directly, then drag one of its visible valence lines toward another atom. Helium, neon, and argon can be placed but show zero lines. Each atom is a circle with its element symbol inside and full element name beneath it. Each connected model also displays a live chemical formula using subscripts. The page formatting follows `https://learnhw.web.app/admin`.

## Main loop

1. Drag an atom from the palette onto the workspace.
2. Drag another atom into the workspace, then connect available valence lines. A covalent connection appears as a solid bond; where allowed, add more bonds between the same pair to make a double or triple bond. An ionic connection uses a dashed connector, visible charge markers, and an `Ionic` label or legend.
3. Watch the remaining valence lines, the bond drawing, and the model's formula update.
4. Continue building. If the finished structure or ionic composition is in the verified name catalog, its molecule or compound name appears.
5. Drag the whole connected model to another part of the workspace. Start another model without losing the first, so the learner can compare several at once.
6. Reload or return later to find the workspace, bonds, and model positions restored on the same browser.

## Flowchart

```mermaid
flowchart TD
    A[Open builder: first 20 elements and workspace] --> B[Place an element directly]
    B --> C[Circle shows symbol, full name, and available valence lines]
    C --> D{Next action}
    D -->|Drag available lines together| E{Connection type}
    E -->|Covalent| V[Show solid bond; increase order where allowed]
    E -->|Ionic| Q[Show dashed connector, charges, and Ionic label]
    V --> F[Update subscripted formula]
    Q --> F
    F --> G{Known completed structure?}
    G -->|Yes| H[Show verified molecule or compound name]
    G -->|No| I[Keep formula; do not guess a name]
    H --> D
    I --> D
    D -->|Move model| J[Drag connected model independently]
    J --> D
    D -->|Start another| B
    D -->|Reload| R[Restore saved models and positions]
    R --> D
```

## Cases to design

- A new atom dropped away from existing nodes begins a separate model.
- A bond attempt beyond the builder's capacity is declined with a clear visual response. A second or third bond between the same atoms is accepted only where the builder's rules allow it.
- Helium, neon, and argon have no draggable bond lines in this teaching model. They can still be placed and moved as standalone atoms.
- Ionic connections have a dashed shape, visible charges, and an `Ionic` label or legend, making them distinguishable from solid covalent lines without relying on color. A verified ionic formula unit is labeled as a compound, not a discrete molecule.
- An unfinished model still has an accurate atom-count formula, while its name remains blank until a supported completed structure matches.
- Two models with the same formula can have different connectivity, so naming cannot rely on formula alone.
- Moving one model must not move or join other models accidentally.
- A saved workspace restores the same atom types, bond orders, model positions, and recognized names after reload.
- Small screens need a usable alternative to precision dragging; the exact interaction should be chosen during interface design.

Bonding rules for the full 20-element palette and exact editing gestures are open in `PLAN.md`.
