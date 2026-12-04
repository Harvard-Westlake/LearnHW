# Circuit Explorer

## Concept

A simple educational website on Firebase that teaches how adding resistors changes the equivalent resistance of a circuit in series or parallel.

The main question is: **Why does adding a resistor increase resistance in series but decrease it in parallel?**

## Circuit diagram

The learner starts with a battery and one disconnected resistor on a fixed 880 × 640 drawing surface. There are no automatically generated wires. The circuit remains open until the learner draws a complete path.

There is only one resistor connection action: **Insert on a wire**. Learners draw their own straight segments between battery terminals, resistor terminals, and blank corner points. Both drag-to-draw and click-start/click-end interactions are supported. Each corner is explicitly chosen by the learner; there is no automatic routing. The board keeps the same bounds and a fixed display height, with no internal scrolling or expansion.

## Adding and removing resistors

- A side menu contains draggable resistors with preset values of 1, 4.7, 10, 22, 47, and 100 ohms.
- Learners can also type a custom resistance from 0 to 100 ohms. Empty, nonnumeric, negative, and out-of-range values are rejected. A zero-ohm resistor acts as an ideal link; a zero-ohm path across the battery explicitly shows a short circuit with no finite current solution.
- Up to five resistors can be installed at once.
- New resistors can only be inserted on a drawn wire. Insertion replaces part of that wire with a resistor while preserving the remaining straight leads. Symbols rotate to match horizontal, vertical, or diagonal wires. There is no sound or sound control.
- Learners can drag an existing resistor to a new position or onto a drawn wire, or drag it outside the workbench to delete it. Moving a resistor never draws or stretches wires. Previously drawn wires stay put; a terminal touching an existing wire or terminal makes a junction at that exact position. Deleting a resistor leaves an open gap without creating a bypass wire. There is no trash box. Keyboard users can focus a resistor or wire and press Delete or Backspace.
- An Insert button selects a part, after which the learner clicks a drawn wire or its insertion dot. There are no alternative connection modes, branch dropdowns, or automatically wired branch buttons. To make a branch, the learner draws the individual wire segments and inserts its resistor manually.
- A reset button restores the unwired battery and starting resistor. Removing a resistor never connects the battery terminals or adds a bypass wire.

## Battery

Use one fixed battery with an editable positive voltage. Learners change its voltage through a labeled control rather than adding more batteries.

## Measurements and calculations

- A corner panel continuously displays the circuit's equivalent resistance and total current, with units.
- Selecting a resistor displays its resistance, voltage drop, and current.
- Measurements are attached to a component or branch, not described as resistance or voltage "at a point."
- Parallel branch currents are calculated separately and added to find total current.
- An expandable calculation panel uses typeset mathematical notation, stacked fractions, intermediate reduction cards, a total-current equation, and a component measurements table. It shows values substituted into the relevant formulas:
  - Series: `R_total = R1 + R2 + ...`
  - Parallel: `1 / R_total = 1 / R1 + 1 / R2 + ...`
  - Total current: `I_total = V_battery / R_total`
  - Series resistor voltage: `V_resistor = I_total × R_resistor`
  - Parallel branch current: `I_branch = V_battery / R_branch`
- When a bridge cannot be simplified by series/parallel reduction, show the junction-voltage method using Kirchhoff's current law. The general solver handles these connections directly.
- With no resistors connected, display an open circuit, infinite equivalent resistance, and zero current. Handle this state explicitly rather than dividing by zero.

The model uses ideal wires, resistors, and a battery. It is a teaching simulation, not a model of real-world heating, battery limits, or component failure.

## Teaching interactions

The dedicated “Follow the junctions” explanation section has been removed. Live measurements and the typeset calculation panel remain available while the learner draws the circuit.

Circuit values update immediately after placement, removal, or a voltage change. There is no prediction activity.

## Appearance

Use a playful retro workbench aesthetic, with small pixel details and satisfying snapping feedback. Keep the circuit symbols, connection points, units, and measurements clear and readable.

## Implementation

- HTML and CSS for the interface.
- SVG for the circuit diagram, component symbols, wires, and highlighted paths.
- JavaScript for circuit state, snapping interactions, validation, and calculations.
- Firebase Hosting to serve the website.
- All simulation calculations run in the browser. The first version needs no accounts, database, or server-side simulation.

The internal circuit model is a graph with explicit junctions, user-drawn wire edges, resistor edges, and battery terminals. Every drawn wire segment is straight. Inserting a resistor splits only the selected wire and preserves its unoccupied leads. There is no routing algorithm. A wire endpoint landing on a wire or terminal creates an explicit junction. An intermediate crossing does not connect unless a junction already exists there. Lines through component bodies or outside the fixed board bounds are rejected.

Measurements use nodal analysis after merging ideal wires and zero-ohm links. Series/parallel reduction is used to explain reducible groups, not to restrict which circuits can be built. Ambiguous current splits between ideal zero-ohm branches are labeled indeterminate.

## Possible later additions

- A voltmeter with two probes that snap across a selected component.
- An ammeter that snaps into valid series positions in a branch.
- Undo and saved circuit examples.

Wires are manually drawn as straight segments. Multiple batteries remain outside the current scope. The workbench does not scroll, grow, pan, or zoom.
