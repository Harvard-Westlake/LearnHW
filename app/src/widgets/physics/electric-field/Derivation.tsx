import { Tex } from '../../../components/tex'
import { MODEL_LABELS, sizeOf } from './exploration'
import { formatNumber } from './graph'
import { calculate, VACUUM_PERMITTIVITY, type Distribution, type DistributionKind } from './physics'

type DerivationContent = {
  introduction: string
  symmetry: string
  enclosed: string
  enclosedEquation: string
  flux: string
  fluxEquation: string
  solveEquation: string
  fieldEquation: string
  limits: string
  boundaryEquation: string
  resizing: string
}

// Derive signed field components from the same total/reference-slice Q used by
// the controls. Keep geometric cancellation explicit for the infinite models.
const CONTENT: Record<DistributionKind, DerivationContent> = {
  'solid-sphere': {
    introduction: 'Start with signed total charge Q, distributed uniformly throughout a solid sphere of radius R. Find the field a distance r from its center.',
    symmetry: 'Rotating the uniform sphere leaves its charge distribution unchanged. The field must be radial, with magnitude depending only on distance from the center. Choose a concentric Gaussian sphere of radius r; the signed radial field component Eᵣ is constant over its surface.',
    enclosed: 'For r ≥ R the Gaussian sphere encloses all of Q. Inside, uniform charge means that the enclosed fraction equals the volume fraction: (4πr³/3)/(4πR³/3) = (r/R)³. This gives an enclosed-charge formula that also holds for Q = 0:',
    enclosedEquation: String.raw`Q_{\mathrm{enc}}(r)=\begin{cases}Q\,r^3/R^3,&0\le r<R,\\Q,&r\ge R.\end{cases}`,
    flux: 'The outward area vector is radial, so E · dA = Eᵣ dA. Take the constant signed field outside the integral; the remaining integral is the area of the Gaussian sphere:',
    fluxEquation: String.raw`\Phi_E=\oiint_S\mathbf E\cdot d\mathbf A=E_r\,4\pi r^2`,
    solveEquation: String.raw`\begin{gathered}E_r\,4\pi r^2=\frac{Q_{\mathrm{enc}}}{\varepsilon_0}\\[6pt]\Longrightarrow\quad E_r=\frac{Q_{\mathrm{enc}}}{4\pi\varepsilon_0 r^2}\quad(r>0)\end{gathered}`,
    fieldEquation: String.raw`E_r(r)=\begin{cases}\dfrac{Qr}{4\pi\varepsilon_0 R^3},&0\le r<R,\\[6pt]\dfrac{Q}{4\pi\varepsilon_0 r^2},&r\ge R.\end{cases}`,
    limits: 'Inside the material the field grows linearly with r; outside it follows an inverse-square law. At the center, symmetry gives E = 0 without dividing by the area of a collapsed Gaussian sphere. The interior and exterior limits agree at the material boundary:',
    boundaryEquation: String.raw`E_r(R^-)=E_r(R^+)=\frac{Q}{4\pi\varepsilon_0 R^2}`,
    resizing: 'At fixed Q and fixed observation distance, resizing leaves the exterior field unchanged while the point stays outside. Inside, changing R changes the enclosed fraction Q(r/R)³ and the field scales as 1/R³.',
  },
  'spherical-shell': {
    introduction: 'Start with signed total charge Q, distributed uniformly over a thin spherical shell of radius R. Its interior is empty. Find the field a distance r from the center.',
    symmetry: 'Rotational symmetry makes the field radial and constant in magnitude on any concentric Gaussian sphere. Choose one of radius r. Symmetry is essential: zero enclosed charge alone would not guarantee zero field for an arbitrary charge distribution.',
    enclosed: 'When r < R, the Gaussian sphere lies entirely inside the shell and encloses no charge. When r > R, it encloses the entire shell. There is no uniformly charged volume to take a fraction of:',
    enclosedEquation: String.raw`Q_{\mathrm{enc}}(r)=\begin{cases}0,&0\le r<R,\\Q,&r>R.\end{cases}`,
    flux: 'The signed radial field Eᵣ is constant on the Gaussian sphere and parallel to its outward normal. The flux integral reduces to field times spherical area:',
    fluxEquation: String.raw`\Phi_E=\oiint_S\mathbf E\cdot d\mathbf A=E_r\,4\pi r^2`,
    solveEquation: String.raw`\begin{gathered}E_r\,4\pi r^2=\frac{Q_{\mathrm{enc}}}{\varepsilon_0}\\[6pt]\Longrightarrow\quad E_r=\frac{Q_{\mathrm{enc}}}{4\pi\varepsilon_0 r^2}\quad(r>0)\end{gathered}`,
    fieldEquation: String.raw`E_r(r)=\begin{cases}0,&0\le r<R,\\[6pt]\dfrac{Q}{4\pi\varepsilon_0 r^2},&r>R.\end{cases}`,
    limits: 'The field is zero everywhere inside, including the center. Outside, the field is the same as that of a solid sphere with the same Q. For nonzero Q the ideal surface charge causes a jump at r = R; the widget requires a distance on either side, even when Q = 0. No single boundary field is assigned:',
    boundaryEquation: String.raw`E_r(R^-)=0,\qquad E_r(R^+)=\frac{Q}{4\pi\varepsilon_0 R^2}`,
    resizing: 'At fixed Q and fixed observation distance, the exterior field is independent of R while the point remains outside. Inside it stays zero. Moving the shell across the observation point changes branches; exact coincidence is rejected.',
  },
  'solid-cylinder': {
    introduction: 'Start with an infinite solid cylinder of radius R. Q is the signed uniform charge in a fixed reference length L = 1 m, so its charge per unit length is λ = Q/L. Find the field a distance r from the axis.',
    symmetry: 'Translation along the axis and rotation about it leave the charge distribution unchanged. Reflection symmetry rules out an axial field. The field is radial from the axis and constant on a coaxial Gaussian cylinder. Center its ends at ±L/2; the reference length is L = 1 m.',
    enclosed: 'Uniform charge fills the material volume. For r < R, the enclosed volume fraction within the same length is (πr²L)/(πR²L) = (r/R)². For r ≥ R, all of the reference-slice charge is enclosed:',
    enclosedEquation: String.raw`Q_{\mathrm{enc}}(r)=\begin{cases}Q\,r^2/R^2,&0\le r<R,\\Q,&r\ge R.\end{cases}`,
    flux: 'The field is tangent to both flat end caps, so their flux is zero. On the curved side it is normal and constant. Only the lateral area 2πrL contributes:',
    fluxEquation: String.raw`\Phi_E=E_r\,(2\pi rL)+0+0`,
    solveEquation: String.raw`\begin{gathered}E_r\,2\pi rL=\frac{Q_{\mathrm{enc}}}{\varepsilon_0}\\[6pt]\Longrightarrow\quad E_r=\frac{Q_{\mathrm{enc}}}{2\pi\varepsilon_0 rL}\quad(r>0)\end{gathered}`,
    fieldEquation: String.raw`E_r(r)=\begin{cases}\dfrac{Qr}{2\pi\varepsilon_0 LR^2},&0\le r<R,\\[6pt]\dfrac{Q}{2\pi\varepsilon_0 Lr},&r\ge R.\end{cases}`,
    limits: 'At the axis, symmetry gives E = 0. The interior field grows linearly; the exterior field decays as 1/r. For any Gaussian length ℓ, enclosed charge is λℓ times the radial fraction, and the contributing area is 2πrℓ: ℓ cancels. The rendered material ends are display truncations and create no physical end effects. Both boundary limits agree:',
    boundaryEquation: String.raw`E_r(R^-)=E_r(R^+)=\frac{Q}{2\pi\varepsilon_0 LR}`,
    resizing: 'Resizing preserves the charge Q in the fixed length L, and hence λ. At fixed exterior r the field stays unchanged. At an interior point the enclosed fraction changes and the field scales as 1/R².',
  },
  slab: {
    introduction: 'Start with an infinite uniformly charged slab of half-thickness a, occupying −a ≤ x ≤ a. Q is the signed charge in a column of fixed area A = 1 m² through the full thickness 2a. The volume density is ρ = Q/(2aA). Distance r is measured from the midplane.',
    symmetry: 'Translation within the slab plane rules out position dependence along that plane. Reflection symmetry makes the field perpendicular to the slab, with equal magnitudes and opposite directions on its two sides. Choose a pillbox centered on the midplane, with faces at ±r and area A = 1 m² each.',
    enclosed: 'For r < a, the pillbox encloses thickness 2r out of the material thickness 2a, so the charge fraction is (2rA)/(2aA) = r/a. For r ≥ a, it encloses the full column charge Q:',
    enclosedEquation: String.raw`Q_{\mathrm{enc}}(r)=\begin{cases}Q\,r/a,&0\le r<a,\\Q,&r\ge a.\end{cases}`,
    flux: 'Write E⊥ for the signed component away from the midplane. On the two faces, both the field and outward normal reverse, so their dot products have the same sign. Each face contributes E⊥A. The field is tangent to the side walls, which contribute no flux:',
    fluxEquation: String.raw`\Phi_E=E_{\perp}A+E_{\perp}A+0=2AE_{\perp}`,
    solveEquation: String.raw`\begin{gathered}2AE_{\perp}=\frac{Q_{\mathrm{enc}}}{\varepsilon_0}\\[6pt]\Longrightarrow\quad E_{\perp}=\frac{Q_{\mathrm{enc}}}{2\varepsilon_0 A}\end{gathered}`,
    fieldEquation: String.raw`E_{\perp}(r)=\begin{cases}\dfrac{Qr}{2\varepsilon_0 Aa},&0\le r<a,\\[6pt]\dfrac{Q}{2\varepsilon_0 A},&r\ge a.\end{cases}`,
    limits: 'At the midplane, symmetry gives E = 0. The field grows linearly inside and is constant outside. For another pillbox face area B, enclosed charge is 2ρB min(r,a); its factor B cancels against the flux area 2B. The rendered slab edges are display truncations, with no physical edge effects. The field is continuous at each material face:',
    boundaryEquation: String.raw`E_{\perp}(a^-)=E_{\perp}(a^+)=\frac{Q}{2\varepsilon_0 A}`,
    resizing: 'Resizing preserves Q in the fixed column area A. At an exterior point the field stays unchanged. At an interior point, changing a changes the enclosed fraction and the field scales as 1/a.',
  },
}

function Equation({ tex }: { tex: string }) {
  return <div className="equation"><Tex tex={tex} display /></div>
}

// Scientific notation keeps SI substitutions readable even for tiny charges.
function siNumber(value: number): string {
  if (value === 0) return '0'
  const [coefficient, exponent] = value.toExponential(3).split('e')
  return `${coefficient}\\times10^{${Number(exponent)}}`
}

function CurrentExample({ model, distance }: { model: Distribution; distance: number }) {
  const result = calculate(model, distance)
  const size = sizeOf(model)
  const fraction = model.kind === 'spherical-shell' ? (distance < size ? '0' : '1')
    : distance >= size ? '1'
      : String.raw`\left(\frac{${siNumber(distance)}}{${siNumber(size)}}\right)^{${model.kind === 'solid-sphere' ? 3 : model.kind === 'solid-cylinder' ? 2 : 1}}`
  const component = model.kind === 'slab' ? 'E_{\\perp}' : 'E_r'
  const region = distance === 0 ? model.kind === 'slab' ? 'at the midplane' : model.kind === 'solid-cylinder' ? 'on the axis' : 'at the center'
    : distance < size ? 'inside' : distance === size ? 'at the material boundary' : 'outside'
  return <>
    <h4>6. Check your current setup</h4>
    <p>For {MODEL_LABELS[model.kind].toLowerCase()}, Q = {formatNumber(model.charge.value / 1e-9, true)} nC,
      {' '}{model.kind === 'slab' ? 'a' : 'R'} = {formatNumber(size)} m, and r = {formatNumber(distance)} m,
      {' '}the observation is {region}. {model.kind === 'solid-cylinder' ? 'Use L = 1 m.' : model.kind === 'slab' ? 'Use A = 1 m² per face.' : ''}</p>
    <p>Substitute SI values: <Tex tex={String.raw`Q=${siNumber(model.charge.value)}\,\mathrm C`} />,
      {' '}<Tex tex={String.raw`\varepsilon_0\approx ${siNumber(VACUUM_PERMITTIVITY)}\,\mathrm{F/m}`} />.
      {' '}The charge fraction f is dimensionless; distances in the ratio below are in meters. Rounded substitutions give:</p>
    <Equation tex={String.raw`\begin{gathered}f=${fraction}\\[6pt]Q_{\mathrm{enc}}=(${siNumber(model.charge.value)}\,\mathrm C)f\\[6pt]\approx ${siNumber(result.enclosedCharge)}\,\mathrm C\end{gathered}`} />
    {distance === 0
      ? <p>At zero distance use symmetry: E = 0 and Φ_E = 0. Use this limit rather than a degenerate Gaussian surface.</p>
      : <Equation tex={String.raw`\begin{gathered}${component}=\frac{Q_{\mathrm{enc}}}{\varepsilon_0 A_{\mathrm{flux}}}\\[6pt]\approx\frac{${siNumber(result.enclosedCharge)}}{(${siNumber(VACUUM_PERMITTIVITY)})(${siNumber(result.gaussianFluxArea)})}\,\mathrm{N/C}\\[6pt]\approx ${siNumber(result.signedField)}\,\mathrm{N/C}\end{gathered}`} />}
    <Equation tex={String.raw`\begin{gathered}\Phi_E=\frac{Q_{\mathrm{enc}}}{\varepsilon_0}\\[6pt]\approx\frac{${siNumber(result.enclosedCharge)}}{${siNumber(VACUUM_PERMITTIVITY)}}\,\mathrm{N\,m^2/C}\\[6pt]\approx ${siNumber(result.flux)}\,\mathrm{N\,m^2/C}\end{gathered}`} />
    <p><Tex tex={String.raw`A_{\mathrm{flux}}`} /> is the contributing Gaussian area in m²: {model.kind === 'solid-cylinder' ? '2πrL; end caps contribute zero.' : model.kind === 'slab' ? '2A, the sum of the two faces; side walls contribute zero.' : '4πr².'}</p>
    <p>The enclosed charge is {formatNumber(result.enclosedCharge / 1e-9, true)} nC.
      {' '}The field magnitude is {formatNumber(result.fieldMagnitude)} N/C;
      {' '}its signed {model.kind === 'slab' ? 'normal' : 'radial'} component is {formatNumber(result.signedField, true)} N/C.
      {' '}Gauss’s law gives a signed flux of {formatNumber(result.flux, true)} N·m²/C.</p>
  </>
}

export default function Derivation({ model, distance }: { model: Distribution; distance: number }) {
  const content = CONTENT[model.kind]
  return <>
    <p>{content.introduction}</p>
    <details key={model.kind}>
      <summary>Show the step-by-step derivation</summary>
      <h4>1. Choose a surface using symmetry</h4>
      <p>{content.symmetry}</p>
      <h4>2. Find how much charge is enclosed</h4>
      <p>{content.enclosed}</p>
      <Equation tex={content.enclosedEquation} />
      <h4>3. Evaluate the flux integral</h4>
      <p>{content.flux}</p>
      <Equation tex={content.fluxEquation} />
      <h4>4. Apply Gauss’s law and solve</h4>
      <p>Set the outward flux equal to the signed enclosed charge divided by ε₀, then solve for the field component:</p>
      <Equation tex={content.solveEquation} />
      <p>Substitute the interior and exterior enclosed charges. The center value is supplied by symmetry:</p>
      <Equation tex={content.fieldEquation} />
      <h4>5. Interpret magnitude, direction, and limits</h4>
      <p>The graph and magnitude readout show the absolute value of the signed field component. Positive Q gives a field {model.kind === 'slab' ? 'away from the midplane' : 'radially outward'}; negative Q reverses it and makes enclosed charge and flux negative. At Q = 0, the field and flux vanish.</p>
      <p>{content.limits}</p>
      <Equation tex={content.boundaryEquation} />
      <p>{content.resizing}</p>
      <CurrentExample model={model} distance={distance} />
    </details>
  </>
}
