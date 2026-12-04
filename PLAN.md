# Circuit Explorer

## Concept

A simple educational website on Firebase that teaches how adding resistors changes the equivalent resistance of a circuit in series or parallel.

The main question is: **Why does adding a resistor increase resistance in series but decrease it in parallel?**

## Circuit diagram

The learner sees a battery and wires arranged in a rectangular circuit, with one resistor already connected. Starting with a resistor avoids showing a battery shorted by an uninterrupted wire.

There are no global Series or Parallel settings. Every wire is an insertion location, including the top, bottom, sides, and existing branch leads. A separate connection action joins any two labeled junctions with a resistor branch. Learners can create new junctions directly on wires without adding a resistor first. The circuit's electrical behavior depends on its explicit connections, not the order in which resistors were placed. Mixed circuits and bridges across already-built paths are supported.

## Adding and removing resistors

- A side menu contains draggable resistors with preset values of 1, 4.7, 10, 22, 47, and 100 ohms.
- Learners can also type a custom resistance from 0 to 100 ohms. Empty, nonnumeric, negative, and out-of-range values are rejected. A zero-ohm resistor acts as an ideal link; a zero-ohm path across the battery explicitly shows a short circuit with no finite current solution.
- Up to five resistors can be installed at once.
- Resistors snap to the chosen wire or branch position. Insertion dots remain visible on all wires. A placement preview indicates the connection before dropping; there is no sound or sound control. Vertical wire locations use vertical resistor symbols.
- Learners can drag existing resistors to a new connection or drag them outside the workbench to delete them. There is no trash box. Keyboard users can focus a resistor and press Delete or Backspace.
- A Place button selects a part. For wire insertion, click a wire or its insertion dot. For a branch, choose any two junctions, then click an open board position for the new resistor. Clicking a wire in junction mode creates a new endpoint there. Existing junction labels and dropdown controls provide equivalent ways to choose endpoints.
- A reset button restores the starting circuit. If all resistors are removed, show an open circuit rather than connecting the battery terminals directly.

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

A small explanation box describes the connections in a custom circuit:

- **Series:** highlight that current is the same through each resistor. Show how resistor voltage drops add to the battery voltage, illustrating the loop rule.
- **Parallel:** highlight that each branch has the same voltage across it. Show how branch currents add to total current, illustrating the junction rule.

Circuit values update immediately after placement, removal, or a voltage change. There is no prediction activity.

## Appearance

Use a playful retro workbench aesthetic, with small pixel details and satisfying snapping feedback. Keep the circuit symbols, connection points, units, and measurements clear and readable.

## Implementation

- HTML and CSS for the interface.
- SVG for the circuit diagram, component symbols, wires, and highlighted paths.
- JavaScript for circuit state, snapping interactions, validation, and calculations.
- Firebase Hosting to serve the website.
- All simulation calculations run in the browser. The first version needs no accounts, database, or server-side simulation.

The internal circuit model is a graph with explicit junctions, wire edges, resistor edges, and battery terminals. Inserting a resistor splits a wire while preserving every unoccupied lead as an editable wire. Branch routing uses orthogonal paths, avoiding component bodies and existing junctions. A crossing with a gap is not a connection: only explicit edge endpoints connect electrically.

Measurements use nodal analysis after merging ideal wires and zero-ohm links. Series/parallel reduction is used to explain reducible groups, not to restrict which circuits can be built. Ambiguous current splits between ideal zero-ohm branches are labeled indeterminate.

## Possible later additions

- A voltmeter with two probes that snap across a selected component.
- An ammeter that snaps into valid series positions in a branch.
- Undo and saved circuit examples.

Freely drawn wires and multiple batteries are outside the current scope. Users choose connection endpoints and resistor positions; wires route automatically.
