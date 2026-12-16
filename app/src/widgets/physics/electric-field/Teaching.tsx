import { Tex } from '../../../components/tex'
import { MODEL_LABELS } from './exploration'
import { calculate, defaultDistribution, type Distribution } from './physics'
import { formatNumber } from './graph'
import Derivation from './Derivation'
import ConceptualPrompts from './ConceptualPrompts'

function DistancePrompt({ model }: { model: Distribution }) {
  const cylinder = model.kind === 'solid-cylinder'
  const slab = model.kind === 'slab'
  const shell = model.kind === 'spherical-shell'
  const factor = slab ? 'unchanged' : cylinder ? 'one half as large' : 'one quarter as large'
  const exampleModel = defaultDistribution(model.kind)
  const near = calculate(exampleModel, 1.5)
  const far = calculate(exampleModel, 3)
  const fieldComparison = slab
    ? String.raw`E(2r)=\frac{|Q|}{2\varepsilon_0 A}=E(r)`
    : cylinder
      ? String.raw`E(2r)=\frac{|Q|}{2\pi\varepsilon_0 L(2r)}=\frac12 E(r)`
      : String.raw`E(2r)=\frac{|Q|}{4\pi\varepsilon_0(2r)^2}=\frac14 E(r)`
  const areaComparison = slab
    ? String.raw`A_{\mathrm{flux}}(r)=2A,\qquad A_{\mathrm{flux}}(2r)=2A`
    : cylinder
      ? String.raw`A_{\mathrm{flux}}(r)=2\pi rL,\qquad A_{\mathrm{flux}}(2r)=2A_{\mathrm{flux}}(r)`
      : String.raw`A_{\mathrm{flux}}(r)=4\pi r^2,\qquad A_{\mathrm{flux}}(2r)=4A_{\mathrm{flux}}(r)`
  const fluxComparison = slab
    ? String.raw`\Phi_E(2r)=E_{\perp}(r)\,2A=\Phi_E(r)=\frac{Q}{\varepsilon_0}`
    : cylinder
      ? String.raw`\Phi_E(2r)=\left(\frac12 E_r(r)\right)\left(2A_{\mathrm{flux}}(r)\right)=\Phi_E(r)`
      : String.raw`\Phi_E(2r)=\left(\frac14 E_r(r)\right)\left(4A_{\mathrm{flux}}(r)\right)=\Phi_E(r)`
  return <>
    <p>If you double r with both distances outside the {slab ? 'slab' : cylinder ? 'cylinder' : shell ? 'shell' : 'sphere'}, keeping Q and the object’s size fixed, what happens to the field and the flux?</p>
    <details key={model.kind}>
      <summary>Reveal the answer</summary>
      <h4>1. Compare the exterior fields</h4>
      <p>Substitute 2r into this shape’s exterior field formula. The field magnitude becomes {factor}. Its direction stays the same; when Q = 0, both fields are zero.</p>
      <div className="equation"><Tex tex={fieldComparison} display /></div>
      <h4>2. Compare the contributing Gaussian areas</h4>
      <p>{slab ? 'Moving the pillbox faces farther apart does not change their area. Side-wall flux remains zero.' : cylinder ? 'Keep the Gaussian length L = 1 m fixed. Doubling the radius doubles the lateral area; end-cap flux remains zero.' : 'Doubling the Gaussian sphere’s radius quadruples its area.'}</p>
      <div className="equation"><Tex tex={areaComparison} display /></div>
      <h4>3. Combine the signed field and area</h4>
      <p>The field and contributing-area changes cancel. Both surfaces enclose the same Q{cylinder ? ' in the fixed 1 m length' : slab ? ' in the fixed 1 m² column' : ''}, so Gauss’s law gives the same signed flux Q/ε₀.</p>
      <div className="equation"><Tex tex={fluxComparison} display /></div>
      <p>Worked example (independent of your current controls): Q = +1 nC = 10⁻⁹ C,
        {' '}{slab ? 'a' : 'R'} = 1 m{cylinder ? ', L = 1 m' : slab ? ', A = 1 m²' : ''}.
        {' '}At r = 1.5 m, E = {formatNumber(near.fieldMagnitude)} N/C; at 2r = 3 m,
        {' '}E = {formatNumber(far.fieldMagnitude)} N/C.
        {' '}The contributing area changes from {formatNumber(near.gaussianFluxArea)} m² to {formatNumber(far.gaussianFluxArea)} m².
        {' '}Both surfaces enclose +1 nC and have signed flux +{formatNumber(near.flux)} N·m²/C.</p>
      <h4>4. Check the assumption</h4>
      <p>This comparison assumes both distances are outside. {shell ? 'If both Gaussian spheres are inside the shell, both field and flux are zero. Crossing the charged surface changes the enclosed charge and requires the two different branches.' : `If both distances are inside the charged material, doubling r doubles the field magnitude, while enclosed charge and flux grow by a factor of ${slab ? '2' : cylinder ? '4' : '8'}. Crossing the material boundary requires using the interior formula at one distance and the exterior formula at the other.`}</p>
    </details>
  </>
}

export default function Teaching({ model, distance }: { model: Distribution; distance: number }) {
  return <section className="teaching" aria-labelledby="ef-teaching-heading">
    <div className="panel-head">
      <h2 id="ef-teaching-heading">Make the connection</h2>
      <span className="small">Optional · {MODEL_LABELS[model.kind]}</span>
    </div>
    <div className="teaching-grid">
      <section className="panel teaching-card" aria-labelledby="ef-derivation-heading">
        <h3 id="ef-derivation-heading">From symmetry to field · {MODEL_LABELS[model.kind]}</h3>
        <Derivation model={model} distance={distance} />
      </section>
      <section className="panel teaching-card prompt" aria-labelledby="ef-prompt-heading">
        <h3 id="ef-prompt-heading">Think about it</h3>
        <DistancePrompt model={model} />
      </section>
      <ConceptualPrompts kind={model.kind} />
    </div>
  </section>
}
