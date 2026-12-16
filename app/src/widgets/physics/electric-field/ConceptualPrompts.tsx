import { Tex } from '../../../components/tex'
import type { DistributionKind } from './physics'

type Prompt = { question: string; answer: string; equation?: string }

const CENTERS: Record<DistributionKind, string> = {
  'solid-sphere': 'At the center, rotational symmetry leaves no preferred field direction, so E = 0. A collapsed Gaussian sphere has zero area: dividing its zero flux by zero area cannot determine the field.',
  'spherical-shell': 'The center and every other interior point have E = 0. Spherical symmetry makes the radial field constant on a concentric Gaussian sphere; zero enclosed charge then gives zero field for r > 0. At the center, symmetry gives zero directly.',
  'solid-cylinder': 'On the axis, rotation and reflection symmetry leave no preferred field direction, so E = 0. Use symmetry or the interior-field limit, rather than dividing by the zero lateral area of a collapsed Gaussian cylinder.',
  slab: 'At the midplane, reflection symmetry forces E = 0. The interior field tends continuously to zero there. The pillbox faces coincide at r = 0, so treat this as a limit rather than a finite closed volume.',
}

const DENSITY: Record<DistributionKind, string> = {
  'solid-sphere': String.raw`\rho=\frac{Q}{(4/3)\pi R^3}\quad[\mathrm{C/m^3}]`,
  'spherical-shell': String.raw`\sigma=\frac{Q}{4\pi R^2}\quad[\mathrm{C/m^2}]`,
  'solid-cylinder': String.raw`\rho=\frac{Q}{\pi R^2L},\quad L=1\,\mathrm m\quad[\rho]=\mathrm{C/m^3}`,
  slab: String.raw`\rho=\frac{Q}{2aA},\quad A=1\,\mathrm{m^2}\quad[\rho]=\mathrm{C/m^3}`,
}

function promptsFor(kind: DistributionKind): Prompt[] {
  const shell = kind === 'spherical-shell'
  const slab = kind === 'slab'
  const cylinder = kind === 'solid-cylinder'
  return [
    { question: 'Why is the field zero at the center, axis, or midplane?', answer: CENTERS[kind] },
    {
      question: 'What happens as the observation crosses the material boundary?',
      answer: shell
        ? 'For nonzero Q, the ideal thin shell has a discontinuity: the interior signed radial field is zero and the exterior limit is Q/(4πε₀R²). The jump equals σ/ε₀. The widget rejects r = R, including for Q = 0, to keep a consistent boundary rule; choose either side. A solid uniformly charged volume has no such surface-charge jump.'
        : `The interior and exterior fields agree at ${slab ? 'r = a' : 'r = R'}. The field is continuous, although its slope changes. Enclosed charge and flux reach the full ${cylinder ? '1 m reference-slice' : slab ? '1 m² reference-column' : 'object'} charge at the boundary. This is a uniformly charged volume, not an ideal charged surface.`,
    },
    {
      question: `If you double ${slab ? 'half-thickness a' : 'radius R'} at fixed Q, what changes?`,
      answer: `The ${shell ? 'surface' : 'volume'} density becomes ${slab ? 'one half' : kind === 'solid-sphere' ? 'one eighth' : 'one quarter'} as large. Keep the observation distance fixed: while it remains outside, the field and flux stay unchanged. ${shell ? 'While it remains inside, both stay zero. If the expanding shell crosses the observation point, switch from the exterior to the zero-field interior branch; exact coincidence is excluded.' : `While it remains inside, enclosed charge, signed field, and flux become ${slab ? 'one half' : cylinder ? 'one quarter' : 'one eighth'} as large. If resizing moves the boundary across the point, use the appropriate branch at each size instead of this interior scaling.`} Q ${cylinder ? 'in the fixed 1 m length' : slab ? 'in the fixed 1 m² column' : 'for the whole object'} stays fixed, so holding density fixed would be a different experiment.`,
      equation: DENSITY[kind],
    },
    {
      question: 'What changes when Q reverses sign or becomes zero?',
      answer: `Replacing Q by −Q keeps the field magnitude and graph unchanged, reverses every nonzero field arrow, and reverses the signs of enclosed charge and outward flux. Negative Q points ${slab ? 'toward the midplane' : cylinder ? 'toward the axis' : 'toward the center'}. A zero field has no direction. Setting Q = 0 makes field, enclosed charge, and flux zero everywhere the widget accepts an observation.`,
    },
    {
      question: cylinder ? 'Would a longer Gaussian cylinder change the field?' : slab ? 'Would larger pillbox faces change the field?' : 'Does zero enclosed charge always mean zero field?',
      answer: cylinder
        ? 'No. Keep the physical charge per length λ = Q/L fixed. For Gaussian length ℓ, enclosed charge is λℓ f, where f = min((r/R)², 1); only the lateral area 2πrℓ contributes. The factor ℓ cancels in the field. Flux and enclosed charge do grow with ℓ. Holding the same enclosed Q while changing ℓ would instead change the physical charge density. The displayed ends create no physical end effects.'
        : slab
          ? 'No. Keep the physical density ρ fixed. Faces of area B enclose 2ρB min(r,a), and both faces contribute to flux; side walls contribute zero. B cancels in the field, while enclosed charge and flux grow with B. Q remains defined for the fixed 1 m² reference column. Holding the same enclosed Q while changing B would change the physical density. Displayed edges create no physical edge effects.'
          : 'No. Zero enclosed charge guarantees zero net flux, not zero field at each point. An external charge can produce a nonzero field through an empty closed surface with equal entering and leaving flux. Here spherical symmetry is the extra information that makes the field constant and radial on a concentric Gaussian sphere.',
      equation: cylinder
        ? String.raw`E_r(2\pi r\ell)=\frac{\lambda\ell f}{\varepsilon_0}\;\Rightarrow\;E_r=\frac{\lambda f}{2\pi\varepsilon_0r}\quad(r>0)`
        : slab
          ? String.raw`E_{\perp}(2B)=\frac{2\rho B\min(r,a)}{\varepsilon_0}\;\Rightarrow\;E_{\perp}=\frac{\rho\min(r,a)}{\varepsilon_0}`
          : undefined,
    },
  ]
}

export default function ConceptualPrompts({ kind }: { kind: DistributionKind }) {
  return <>
    {promptsFor(kind).map(({ question, answer, equation }) => <section className="panel teaching-card prompt" key={`${kind}-${question}`}>
      <h3>{question}</h3>
      <details>
        <summary>Reveal the answer</summary>
        <p>{answer}</p>
        {equation && <div className="equation"><Tex tex={equation} display /></div>}
      </details>
    </section>)}
  </>
}
