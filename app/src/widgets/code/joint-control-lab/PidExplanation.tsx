/** Explain how the three PID traces produce the motor command. */
export default function PidExplanation() {
  return (
    <details className="joint-lab__explanation">
      <summary>How P, I, and D turn angle error into torque</summary>
      <p><strong>Angle error = target angle − actual angle.</strong> A target of 45° and an actual angle of 30° give an error of +15°. The controller calculates in radians and seconds.</p>
      <dl>
        <div><dt>P · Proportional</dt><dd><strong>P gain × current error.</strong> A larger gap produces a stronger push toward the target. At the target, P is zero.</dd></div>
        <div><dt>I · Integral</dt><dd><strong>I gain × accumulated signed error.</strong> At each time step, add roughly error × elapsed time to a running total. A small error that persists can build enough torque to counter gravity.</dd></div>
        <div><dt>D · Derivative</dt><dd><strong>−D gain × angular velocity.</strong> With a fixed target, the error changes at the opposite rate from the arm’s angle. The D term opposes the arm’s motion.</dd></div>
      </dl>
      <h3 className="h6">Worked example</h3>
      <p>The arm is 0.5 rad short of the target, has accumulated 0.3 rad·s of signed error, and is turning toward the target at +0.8 rad/s.</p>
      <ul>
        <li>P with a gain of 4 gives 4 × 0.5 = <strong>+2.0 N·m</strong>.</li>
        <li>I with a gain of 2 gives 2 × 0.3 = <strong>+0.6 N·m</strong>.</li>
        <li>D with a gain of 1 gives 1 × (−0.8) = <strong>−0.8 N·m</strong>.</li>
      </ul>
      <p><strong>Motor command = 2.0 + 0.6 − 0.8 = +1.8 N·m.</strong> Gravity and friction also act on the arm. The resulting net torque determines its angular acceleration.</p>
      <h3 className="h6">Try it in the lab</h3>
      <ul>
        <li>Raise D during a move, then compare the D trace with the velocity and angle traces.</li>
        <li>Raise mass at zero gravity, then turn gravity up and compare the holding torque at the same angle.</li>
        <li>Turn gravity on and set I to zero. At a target away from vertical, the arm can settle short. Add a little I and watch it build torque. At rest on target, P and D can be zero while I balances gravity.</li>
        <li>Switch to Open Loop and change the mass. Compare the same move across cycles to see how the arm responds to the same torque pulses.</li>
      </ul>
    </details>
  )
}
