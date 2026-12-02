# Circuit Explorer

## Concept

A simple educational website on Firebase that teaches how adding resistors changes the equivalent resistance of a circuit in series or parallel.

The main question is: **Why does adding a resistor increase resistance in series but decrease it in parallel?**

## Circuit diagram

The learner sees a battery and wires arranged in a rectangular circuit, with one resistor already connected. Starting with a resistor avoids showing a battery shorted by an uninterrupted wire.

There are two tabs: **Series** and **Parallel**. Each uses a predefined layout that expands as resistors are added. The first version does not support mixed series-parallel circuits or unrestricted wiring.

## Adding and removing resistors

- A side menu contains draggable resistors with preset resistance values.
- Learners can also type a custom positive resistance in ohms. Empty, nonnumeric, zero, and negative values are rejected with a clear message.
- Up to five resistors can be installed at once.
- Resistors snap into marked, valid positions. Wires connect automatically, with a satisfying click sound and an option to mute it.
- In Series mode, each added resistor extends the same current path.
- In Parallel mode, each added resistor creates a separate branch across the battery.
- Learners can drag a resistor to a trash can or select it and use a delete button. A button-based alternative to dragging also allows resistors to be added.
- A reset button restores the starting circuit. If all resistors are removed, show an open circuit rather than connecting the battery terminals directly.

## Battery

Use one fixed battery with an editable positive voltage. Learners change its voltage through a labeled control rather than adding more batteries.

## Measurements and calculations

- A corner panel continuously displays the circuit's equivalent resistance and total current, with units.
- Selecting a resistor displays its resistance, voltage drop, and current.
- Measurements are attached to a component or branch, not described as resistance or voltage "at a point."
- Parallel branch currents are calculated separately and added to find total current.
- An expandable calculation panel shows the current values substituted into the relevant formulas:
  - Series: `R_total = R1 + R2 + ...`
  - Parallel: `1 / R_total = 1 / R1 + 1 / R2 + ...`
  - Total current: `I_total = V_battery / R_total`
  - Series resistor voltage: `V_resistor = I_total × R_resistor`
  - Parallel branch current: `I_branch = V_battery / R_branch`
- With no resistors connected, display an open circuit, infinite equivalent resistance, and zero current. Handle this state explicitly rather than dividing by zero.

The model uses ideal wires, resistors, and a battery. It is a teaching simulation, not a model of real-world heating, battery limits, or component failure.

## Teaching interactions

A small explanation box responds to the selected mode and circuit:

- **Series:** highlight that current is the same through each resistor. Show how resistor voltage drops add to the battery voltage, illustrating the loop rule.
- **Parallel:** highlight that each branch has the same voltage across it. Show how branch currents add to total current, illustrating the junction rule.

A prediction activity asks, "If you add another resistor, will total resistance increase or decrease?" The learner chooses an answer, adds a resistor, and sees the result with a short explanation. Outside the prediction activity, circuit values update immediately.

## Appearance

Use a playful retro workbench aesthetic, with small pixel details and satisfying snapping feedback. Keep the circuit symbols, connection points, units, and measurements clear and readable.

## Implementation

- HTML and CSS for the interface.
- SVG for the circuit diagram, component symbols, wires, and highlighted paths.
- JavaScript for circuit state, snapping interactions, validation, and calculations.
- Firebase Hosting to serve the website.
- All simulation calculations run in the browser. The first version needs no accounts, database, or server-side simulation.

Keep the internal circuit model limited to a list of resistors and the selected Series or Parallel mode. Derive the diagram and measurements from that model rather than detecting connections from arbitrary wire positions.

## Possible later additions

- A voltmeter with two probes that snap across a selected component.
- An ammeter that snaps into valid series positions in a branch.
- Mixed series-parallel circuits with supported templates.
- Undo and saved circuit examples.

Freely drawn wires, arbitrary circuit layouts, and multiple batteries are outside the first version's scope.
