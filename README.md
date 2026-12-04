# ClassResources
Classroom resources and widgets for Harvard Westlake

Circuit Explorer is available at `/physics/circuit-explorer`, linked from the Physics subject page. It uses the existing admin style guide and runs entirely in the browser.

Drag 0–100 Ω parts onto any wire around the loop, or use Place and click an insertion dot. Join any two existing junctions to add a branch across a single resistor, a whole path, or a bridge. Junctions can also be created directly on wires, so connection locations do not depend on resistor placement order. Drag installed resistors off the workbench to delete them; keyboard users can focus a resistor and press Delete. Wires route automatically, and the graph-based solver handles mixed circuits, open circuits, and zero-ohm shorts. Calculations use typeset equations, reduction steps, and a component measurements table.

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
