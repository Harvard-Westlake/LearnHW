import { Tex } from '../../../components/tex'

function Teaching() {
  return (
    <section className="teaching" aria-labelledby="ef-teaching-heading">
      <div className="panel-head">
        <h2 id="ef-teaching-heading">Make the connection</h2>
        <span className="small">Optional · explore at your own pace</span>
      </div>
      <div className="teaching-grid">
        <section className="panel teaching-card" aria-labelledby="ef-derivation-heading">
          <h3 id="ef-derivation-heading">From symmetry to field</h3>
          <p>Start with total charge Q, distributed uniformly throughout a solid sphere of radius R. Find the field at a distance r from its center.</p>
          <details>
            <summary>Show the step-by-step derivation</summary>
            <h4>1. Choose a surface using symmetry</h4>
            <p>Rotating this uniform sphere does not change its charge distribution. The electric field must therefore point radially, and its magnitude can depend only on distance from the center. Choose a concentric spherical Gaussian surface of radius r. The field has the same magnitude everywhere on that surface.</p>
            <h4>2. Find how much charge is enclosed</h4>
            <p>Q is the signed total charge of the physical sphere; Q<sub>enc</sub>(r) is only the charge inside the Gaussian surface. For r ≥ R, the surface encloses the entire object, so Q<sub>enc</sub> = Q. For 0 ≤ r &lt; R, uniform charge means the enclosed fraction equals the volume fraction:</p>
            <div className="equation">
              <Tex tex={"\\frac{Q_{\\mathrm{enc}}(r)}{Q}=\\frac{\\frac43\\pi r^3}{\\frac43\\pi R^3}=\\left(\\frac rR\\right)^3\\quad(Q\\ne0)"} display />
            </div>
            <div className="equation">
              <Tex tex={"Q_{\\mathrm{enc}}(r)=\\begin{cases}Q\\,r^3/R^3,&0\\le r<R,\\\\Q,&r\\ge R.\\end{cases}"} display />
            </div>
            <p>The piecewise formula also holds when Q = 0: every Gaussian surface then encloses zero charge.</p>
            <h4>3. Evaluate the flux integral</h4>
            <p>The outward area vector is radial. Write E<sub>r</sub> for the signed radial field component: positive means outward. At every point on the Gaussian sphere, E · dA = E<sub>r</sub> dA. Because E<sub>r</sub> is constant over this surface, take it outside the integral. The remaining integral is the sphere’s area:</p>
            <div className="equation">
              <Tex tex={"\\Phi_E=\\oiint_S\\mathbf E\\cdot d\\mathbf A=E_r\\oiint_S dA=E_r\\,4\\pi r^2"} display />
            </div>
            <h4>4. Apply Gauss’s law and solve</h4>
            <p>Equate the flux to Q<sub>enc</sub>/ε₀, then divide by the Gaussian surface area for r &gt; 0:</p>
            <div className="equation">
              <Tex tex={"E_r\\,4\\pi r^2=\\frac{Q_{\\mathrm{enc}}(r)}{\\varepsilon_0}\\quad\\Longrightarrow\\quad E_r=\\frac{Q_{\\mathrm{enc}}(r)}{4\\pi\\varepsilon_0 r^2}"} display />
            </div>
            <p>Substituting the enclosed charge gives a linear field inside and an inverse-square field outside:</p>
            <div className="equation">
              <Tex tex={"E_r(r)=\\begin{cases}\\dfrac{Qr}{4\\pi\\varepsilon_0 R^3},&0<r<R,\\\\[6pt]\\dfrac{Q}{4\\pi\\varepsilon_0 r^2},&r\\ge R.\\end{cases}"} display />
            </div>
            <h4>5. Interpret magnitude, direction, and limits</h4>
            <p>The graph and magnitude readout show |E<sub>r</sub>|. For Q &gt; 0 the field points outward; for Q &lt; 0 it points inward, while enclosed charge and flux are negative. For Q = 0 the field and flux vanish. At r = 0, symmetry gives E = 0; use that result instead of dividing by the zero area of a degenerate Gaussian surface.</p>
            <p>At the material boundary, both formulas give the same field:</p>
            <div className="equation">
              <Tex tex={"E_r(R^-)=E_r(R^+)=\\frac{Q}{4\\pi\\varepsilon_0 R^2}"} display />
            </div>
            <h4>6. Check the current example</h4>
            <p>With Q = +1 nC, R = 1 m, and r = 1.5 m, we are outside the sphere, so the enclosed charge is +1 nC:</p>
            <div className="equation">
              <Tex tex={"E=\\frac{(8.988\\times10^9)(1\\times10^{-9})}{(1.5)^2}\\approx3.994\\ \\mathrm{N/C}"} display />
            </div>
            <div className="equation">
              <Tex tex={"\\Phi_E=\\frac{Q}{\\varepsilon_0}\\approx+112.9\\ \\mathrm{N\\,m^2/C}"} display />
            </div>
            <p>When resizing at fixed Q, the exterior field at a fixed r stays the same as long as that point remains outside. Inside, changing R changes the enclosed fraction Q(r/R)³ and therefore the field.</p>
          </details>
        </section>
        <section className="panel teaching-card prompt" aria-labelledby="ef-prompt-heading">
          <h3 id="ef-prompt-heading">Think about it</h3>
          <p>If you double r outside the sphere while keeping Q fixed, what happens to the field and the flux?</p>
          <details>
            <summary>Reveal the answer</summary>
            <h4>1. Compare the fields at r and 2r</h4>
            <p>Both observation distances are outside the charged sphere (r &gt; R), so both Gaussian surfaces enclose the same total charge Q. Start with the exterior field-magnitude formula, then substitute 2r for r:</p>
            <div className="equation">
              <Tex tex={"E(r)=\\frac{|Q|}{4\\pi\\varepsilon_0 r^2}"} display />
            </div>
            <div className="equation">
              <Tex tex={"E(2r)=\\frac{|Q|}{4\\pi\\varepsilon_0(2r)^2}=\\frac{|Q|}{4\\pi\\varepsilon_0\\,4r^2}=\\frac14E(r)"} display />
            </div>
            <p>The factor of four comes from squaring the doubled distance: (2r)² = 4r². The magnitude becomes one quarter as large. Its direction stays outward for positive Q and inward for negative Q. If Q = 0, both fields are zero.</p>
            <h4>2. Compare the Gaussian surface areas</h4>
            <p>A spherical Gaussian surface has area 4πr². Doubling its radius makes the area four times as large:</p>
            <div className="equation">
              <Tex tex={"A(r)=4\\pi r^2,\\qquad A(2r)=4\\pi(2r)^2=4A(r)"} display />
            </div>
            <h4>3. Combine field and area to find the flux</h4>
            <p>Use the signed radial field component E<sub>r</sub> to keep track of the sign of the electric flux. Spherical symmetry gives Φ<sub>E</sub> = E<sub>r</sub>A. The signed field also becomes one quarter of its original value, so the two changes cancel:</p>
            <div className="equation">
              <Tex tex={"\\Phi_E(2r)=E_r(2r)\\,A(2r)"} display />
            </div>
            <div className="equation">
              <Tex tex={"\\Phi_E(2r)=\\left(\\frac14E_r(r)\\right)\\left(4A(r)\\right)=\\Phi_E(r)"} display />
            </div>
            <p>Gauss’s law gives the same conclusion directly: the enclosed charge stays Q, so the signed flux is the same at either radius.</p>
            <div className="equation">
              <Tex tex={"\\Phi_E(r)=\\Phi_E(2r)=\\frac{Q}{\\varepsilon_0}"} display />
            </div>
            <h4>4. Check with the current example</h4>
            <p>For Q = +1 nC and R = 1 m, compare r = 1.5 m with 2r = 3 m. Both surfaces are outside the sphere:</p>
            <div className="equation">
              <Tex tex={"E(1.5\\,\\mathrm m)\\approx3.994\\ \\mathrm{N/C}"} display />
            </div>
            <div className="equation">
              <Tex tex={"E(3\\,\\mathrm m)=\\frac14E(1.5\\,\\mathrm m)\\approx0.9986\\ \\mathrm{N/C}"} display />
            </div>
            <div className="equation">
              <Tex tex={"A(1.5\\,\\mathrm m)=9\\pi\\ \\mathrm{m^2},\\qquad A(3\\,\\mathrm m)=36\\pi\\ \\mathrm{m^2}"} display />
            </div>
            <div className="equation">
              <Tex tex={"\\Phi_E(1.5\\,\\mathrm m)=\\Phi_E(3\\,\\mathrm m)\\approx+112.9\\ \\mathrm{N\\,m^2/C}"} display />
            </div>
            <p>The field is spread over four times the area, leaving the same total flux. This comparison depends on both surfaces enclosing all of Q. Inside the material, enclosed charge changes with radius; for example, when both r and 2r are inside, Q<sub>enc</sub>(2r) = 8Q<sub>enc</sub>(r), E(2r) = 2E(r), and Φ<sub>E</sub>(2r) = 8Φ<sub>E</sub>(r).</p>
          </details>
        </section>
      </div>
    </section>
  )
}

export default Teaching
