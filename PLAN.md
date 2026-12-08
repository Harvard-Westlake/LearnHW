# Circuit Explorer

## Concept

A simple educational website on Firebase that teaches how adding resistors changes the equivalent resistance of a circuit in series or parallel.

The main question is: **Why does adding a resistor increase resistance in series but decrease it in parallel?**

## Circuit diagram

The learner starts with a battery and one disconnected resistor on a fixed 880 × 640 drawing surface. There are no automatically generated wires. The circuit remains open until the learner draws a complete path.

Learners can place resistors anywhere in the fixed board; dropping on a drawn wire inserts the resistor into that wire. Parts placed in empty space remain unconnected until wired. Pointer wire drawing requires a deliberate drag beyond an 8 px movement threshold. Simple clicks select components and wires and never start a pending wire. Keyboard and assistive controls retain deliberate endpoint selection with Enter and arrow-key cursor placement. Each segment is straight and each corner is explicitly chosen; there is no automatic routing. The board keeps the same bounds and fixed display height, with no internal scrolling or expansion.

## Adding and removing resistors

- A side menu contains draggable resistors with preset values of 1, 4.7, 10, 22, 47, and 100 ohms.
- Learners can also type a custom resistance from 0 to 100 ohms. Empty, nonnumeric, negative, and out-of-range values are rejected. A zero-ohm resistor acts as an ideal link; a zero-ohm path across the battery explicitly shows a short circuit with no finite current solution.
- Up to five resistors can be installed at once.
- New resistors can be dragged or placed anywhere inside the board. They remain electrically disconnected when placed in empty space. Dropping onto a drawn wire inserts them in place while preserving its straight leads. Symbols rotate to match horizontal, vertical, or diagonal wires. There is no sound or sound control.
- Learners can drag an existing resistor to a new position or onto a drawn wire, or drag it outside the workbench to delete it. Moving a resistor never draws or stretches wires. Previously drawn wires stay put; a terminal touching an existing wire or terminal makes a junction at that exact position. Deleting a resistor leaves an open gap without creating a bypass wire. There is no trash box. Keyboard users can focus a resistor or wire and press Delete or Backspace.
- A Place button selects a part; the learner then clicks any free location or existing wire. Arrow keys and Enter provide keyboard placement. There are no branch dropdowns or automatically wired branch buttons. To make a branch, learners place its resistor and draw its wire segments themselves.
- Clicking a resistor or wire highlights it and exposes a visible Delete button immediately above the board. Wires have 44 CSS px invisible hitboxes that do not shrink with the SVG scale. When hitboxes overlap, geometric proximity selects the nearest line. A selected wire remains deletable through the website button and a page-wide Delete/Backspace handler even after focus moves to a button or another non-editable part of the page. Text inputs and editable controls retain their own deletion keys. Focused resistors also support Delete/Backspace. Incomplete or cancelled pointer drags never create a pending wire.
- A reset button restores the unwired battery and starting resistor. Removing a resistor never connects the battery terminals or adds a bypass wire.

## Battery

Use one fixed battery with an editable positive voltage. The labeled voltage input and Apply button sit in the left controls directly below custom resistance. Reset sits in the right-hand column beside the circuit diagram. Invalid voltage entries produce an associated accessible error message.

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

The dedicated “Follow the junctions” explanation section and the Cancel wire button remain removed. Escape cancels an unfinished keyboard wire or placement. Live measurements and the typeset calculation panel remain available. Red dashed rings identify unconnected terminals and disconnected battery paths. An amber dashed highlight traces an actual zero-ohm path between the battery terminals; a button selects a shorting wire or component for deletion. Plain-language status banners, terminal labels, focus indicators, and screen-reader descriptions accompany the colors.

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
