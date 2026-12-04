# Robot Joint Control Lab

# HUMAN-WRITTEN PLAN
Main idea is to teach robotics control algorithms to users in real time. Using a simple joint traveling to a target position. The user will be able to see the joint move and get to each target position, and play with the control algorithm input variables and conditions such as weight and gravity, to see how the movement and adjustment changes. The user will also be able to compare PID control with open-loop commands to see where the advantages of control algorithms are.

# AI PLAN
## Learning goal

Help learners with basic math and physics trace how a motor command becomes joint motion. A video can show what happens when someone turns a gain up. In this virtual lab, learners can change the gain themselves and see the numbers and graphs that explain why the result changed.

The lab is a single screen for free experimentation. The arm gives learners something to watch. The graphs and numerical readouts carry the explanation, including for someone following the motion through the graphs alone.

## What the learner sees first

- On a first visit, the arm starts pointing straight down at 0° and moves toward a marked target in **PID** mode. Gravity starts at **0 m/s²**.
- The animation shows a uniform arm rotating in a vertical plane. A target marker and readouts show the target angle, actual angle, signed angle error, and whether the arm is moving, has reached the target, or has timed out.
- The mode buttons, sliders, and graphs are visible from the start. On a phone, stack them below the arm in the same reading order.

## Buttons and sliders

| Control | What happens |
| --- | --- |
| **Open Loop** | Selects a preset motor torque sequence for each planned move. The motor command uses the planned target change. It runs independently of the measured angle and velocity. The lab still measures those values for the graphs and to decide when to change targets. |
| **PID** | Selects feedback control. The motor command is the sum of the P, I, and D contributions. Switching modes preserves the current angle, angular velocity, and target. Mark the mode change on the graphs. |
| **Pause / Resume** | Freezes or resumes the animation, graphs, and target timer together. While paused, learners can read the current values and edit settings. The edited settings apply when the simulation resumes. |
| **Reset Inputs** | Restores and saves the defaults, including PID mode and zero gravity. Starts a fresh run from the starting angle and clears the old graph history. |
| **Arm mass (kg)** | Changes the arm's rotational inertia and, when gravity is active, the torque needed to hold it at an angle. |
| **Arm length (m)** | Changes both the rotational inertia and the distance from the pivot to the arm's center of mass. |
| **Gravity (m/s²)** | Changes the strength of gravity acting on the arm. Start at 0 and mark 9.81 as Earth gravity. The resulting gravity torque varies with the arm's angle, mass, and length. |
| **P gain** | Changes how strongly the controller pushes in response to the current angle error. |
| **I gain** | Changes how strongly the controller responds to signed error accumulated over time. |
| **D gain** | Changes how strongly the controller opposes the arm's current angular velocity. |

Show the current number and units beside each physical slider. Keep the PID settings visible and disable their sliders in Open Loop. Preserve the values when learners switch back to PID. While running, slider changes take effect mid-motion and preserve the arm's current angle and speed. Keep inputs usable with keyboard and touch.

Save the mode and all slider values so they survive a reload. On reload, start a fresh run with those settings. The simulation time, target progress, and graph history start over.

## Automatic targets

- Start at 0° and try a repeating sequence such as **45° → −30° → 20° → 0°**. Mark each target change on the graphs.
- Count a target as reached when the arm stays close to it and moves slowly for a short period. A fast pass through the target should appear as overshoot.
- Advance when the arm reaches the target or the attempt times out. Mark a timeout as **Target not reached** on the graphs. Continue from the arm's current position and speed after either outcome.
- Use the same target sequence and completion rules in both modes. Tune the exact angle tolerance, speed tolerance, dwell time, and timeout during implementation so successful moves, overshoot, and misses are easy to see.

## Four synchronized graphs

Use the same scrolling time axis for all four graphs. Include a legend, units, and the latest numerical readout for each trace. Label target changes, mode switches, and timed-out attempts at the corresponding time.

| Graph | Traces and what they show |
| --- | --- |
| **Angle vs. time (°)** | Show target and actual angle together. Their gap is the angle error. A crossing followed by motion beyond the target shows overshoot. |
| **Motor torque vs. time (N·m)** | In PID, show P, I, D, and their sum. In Open Loop, show the preset motor command. Use signed values so learners can see which terms push in opposite directions. |
| **Angular velocity vs. time (°/s)** | Show how fast the arm turns and in which direction. Compare it with the D trace to see the controller's braking effect. |
| **Torque needed to counter gravity vs. time (N·m)** | Show the signed torque required to hold the arm at its current angle against gravity. This is a reference in both modes. Compare it with motor torque to see when the motor is balancing gravity. At zero gravity, this trace stays at zero. |

## How the simulated arm moves

The controller decides what torque to command. The arm's physics determines how it moves in response. Use radians and seconds for the calculations and degrees for the angle and speed readouts.

- **Open Loop** applies a preset torque sequence for each planned target change. Start with a timed push, a timed braking pulse, and then zero motor torque for the rest of the attempt. Tune the sequence for the default arm so it provides a useful baseline for comparing changes to mass, length, or gravity.
- **PID** computes a new torque from the current angle, the accumulated error, and the current angular velocity. For D, use the measured arm velocity so an automatic target change does not itself produce a spike in D torque. Start with a fresh error accumulator when a new target begins, when entering PID, and when resetting the inputs.
- For a uniform arm pivoted at one end, rotational inertia is `mass × length² / 3`. The torque needed to counter gravity is `mass × gravity × (length / 2) × sin(angle)`, with 0° pointing down. The holding torque is zero when the arm points straight up or down. Its magnitude is greatest when the arm is horizontal.
- Gravity acts in the opposite direction from the holding torque. The simulation subtracts that holding torque and a small amount of friction from the motor torque to get the net torque. Dividing by rotational inertia gives angular acceleration, which changes angular velocity and then angle.

## PID explanation to show in the widget

Place this explanation next to the motor torque graph, where learners can connect each calculation to its trace.

Start with **angle error = target angle − actual angle**. If the target is 45° and the arm is at 30°, the error is +15°. P, I, and D each turn information about that error into a torque. The motor command is **P torque + I torque + D torque**.

| Term | What it uses | How it contributes torque |
| --- | --- | --- |
| **P · Proportional** | The angle error right now. | **P gain × current error.** A larger gap makes the motor push harder toward the target. At the target, P torque is zero. |
| **I · Integral** | The signed error that has built up over time. | **I gain × accumulated error.** Each time step adds roughly `error × time step` to a running total. A small error that persists can build enough torque to counter gravity. |
| **D · Derivative** | How fast the angle error is changing. | With a fixed target, the error changes at the opposite rate from the arm's angle. Use **−D gain × angular velocity**. When the arm is moving toward the target, D opposes that motion and acts like a brake. |

### Worked example

At one instant the arm is **0.5 rad short** of the target, has accumulated **0.3 rad·s** of signed error, and is moving toward the target at **+0.8 rad/s**.

| Trace | Calculation | Torque |
| --- | --- | --- |
| P | 4 × 0.5 | +2.0 N·m |
| I | 2 × 0.3 | +0.6 N·m |
| D | 1 × (−0.8) | −0.8 N·m |
| **Motor command** | **2.0 + 0.6 − 0.8** | **+1.8 N·m** |

P and I push forward. D takes away some of that push because the arm is already moving forward. Gravity and friction also act on the arm, so its motion depends on the net torque.

### What learners can try

- **Change D during a move.** Watch the D torque change first, then look at the arm's speed and whether it overshoots.
- **Change mass with gravity at zero.** The arm accelerates less under the same torque, while the gravity trace stays flat. Turn gravity up and compare how much holding torque the arm needs at the same angle.
- **Compare PID with and without I.** Under gravity, use a target away from vertical. With I at zero, the arm can settle off target because P needs an angle error to produce holding torque. Add a small I gain and watch I torque build. If the arm comes to rest at the target, P and D can fall to zero while I still balances gravity.
- **Try Open Loop after changing the arm.** Compare the same preset move before and after changing mass or gravity. The torque command stays the same for that move, while the angle and velocity traces show the different response.

[Modern Robotics on single-joint torque control](https://modernrobotics.northwestern.edu/nu-gm-book-resource/11-4-motion-control-with-torque-or-force-inputs-part-1-of-3/) and [integral control under gravity](https://modernrobotics.northwestern.edu/nu-gm-book-resource/11-4-motion-control-with-torque-or-force-inputs-part-2-of-3/).

## Build and verify later

1. Build the arm simulation and target loop on a feature branch in the class project fork. Verify the direction of rotation and gravity torque at known angles.
2. Add Open Loop, PID, and live sliders. Check that changing a gain or physical parameter during a move preserves the current angle and speed.
3. Add the four graphs and PID explanation. Check that the P, I, and D traces sum to the motor command, that zero gravity gives zero holding torque, and that a missed target advances with a visible marker.
4. Add persistence and reset. Verify that switching modes preserves the gains, reloading restores the settings, and resetting restores the defaults on the next reload. Confirm whether the class expects Firestore for these settings before choosing the storage mechanism.
5. Match the class site's style. Test each piece in the browser with the console open, and verify keyboard use, phone layout, and zero console errors. Deploy to the Firebase site, link the widget from the main page, then open a pull request and incorporate peer feedback.
