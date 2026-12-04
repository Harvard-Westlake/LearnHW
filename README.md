# ClassResources
Classroom resources and widgets for Harvard Westlake

Circuit Explorer is available at `/physics/circuit-explorer`, linked from the Physics subject page. It uses the existing admin style guide and runs entirely in the browser.

Draw straight wire segments between the battery, resistor terminals, and corner points on a fixed board without internal scrolling. New 0–100 Ω resistors are only inserted on drawn wires; there are no automatic routes or alternative connection modes. Drag an installed resistor off the board to delete it, or focus a resistor or wire and press Delete. Removing or moving a component never creates or stretches wires. The graph-based solver and typeset calculations continue to handle open circuits, mixed circuits, and zero-ohm shorts.

Build and deploy this checkout to Firebase project `learnhwcircuits`:

```sh
cd app
npm ci
npm test -- src/widgets/physics/circuit-explorer/model.test.ts
npm run build
cd ..
firebase deploy --only hosting --project learnhwcircuits
```

The build writes to `public/` alongside the existing static widgets. Firebase rewrites support direct links to the Physics page and Circuit Explorer.
