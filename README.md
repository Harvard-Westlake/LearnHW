# ClassResources
Classroom resources and widgets for Harvard Westlake

Circuit Explorer is available at `/physics/circuit-explorer`, linked from the Physics subject page. It uses the existing admin style guide and runs entirely in the browser.

Drag to draw straight wire segments on the fixed board; simple clicks select without drawing. Place 0–100 Ω resistors anywhere, or drop them onto a wire to insert them. Empty-space placement adds no wires or current. Click a resistor or wire to expose its Delete button above the board; wires have wide, scale-independent hitboxes, and Delete/Backspace works for a selected wire across the page outside text-editing fields, and off-board resistor dragging remains available. Red terminal rings identify open connections; an amber dashed path identifies an actual short circuit. Voltage controls sit directly below custom resistance in the left controls; Reset sits to the right of the diagram. Keyboard users can Tab through components, press Enter to choose wire endpoints, use arrows and Enter for placement, and press Escape to cancel.

Build and deploy this checkout to Firebase project `learnhwcircuits`:

```sh
cd app
npm ci
npm test -- src/widgets/physics/circuit-explorer
npm run build
cd ..
firebase deploy --only hosting --project learnhwcircuits
```

The build writes to `public/` alongside the existing static widgets. Firebase rewrites support direct links to the Physics page and Circuit Explorer.
