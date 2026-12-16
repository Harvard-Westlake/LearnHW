import { Tex } from '../../../components/tex'
import type { DistributionKind } from './physics'

// Q is the UI's total/reference-slice charge. Keep the fixed reference length
// and face area explicit so infinite models never imply a finite total charge.
const EQUATIONS: Record<DistributionKind, string> = {
  'solid-sphere': String.raw`E(r)=\frac{|Q|}{4\pi\varepsilon_0}\begin{cases}\dfrac{r}{R^3},&0\le r<R\\[4pt]\dfrac{1}{r^2},&r\ge R\end{cases}`,
  'spherical-shell': String.raw`E(r)=\frac{|Q|}{4\pi\varepsilon_0}\begin{cases}0,&0\le r<R\\[4pt]\dfrac{1}{r^2},&r>R\end{cases}`,
  'solid-cylinder': String.raw`E(r)=\frac{|Q|}{2\pi\varepsilon_0 L}\begin{cases}\dfrac{r}{R^2},&0\le r<R\\[4pt]\dfrac{1}{r},&r\ge R\end{cases}`,
  slab: String.raw`E(r)=\frac{|Q|}{2\varepsilon_0 A}\begin{cases}\dfrac{r}{a},&0\le r<a\\[4pt]1,&r\ge a\end{cases}`,
}

export default function SceneEquation({ kind }: { kind: DistributionKind }) {
  return <div className="ef-scene-equation" aria-label="Electric field equation">
    <p><strong>Field magnitude</strong></p>
    <div className="equation"><Tex tex={EQUATIONS[kind]} display /></div>
    {kind === 'spherical-shell' && <p className="small">Outside the shell, the field is the same as for a solid sphere with the same total charge. When the Gaussian sphere lies entirely inside the shell (r &lt; R), it encloses no charge and E = 0. At r = R the field is discontinuous; choose a distance inside or outside.</p>}
    {kind === 'solid-cylinder' && <p className="small">Q is the charge in L = 1 m of the infinite cylinder.</p>}
    {kind === 'slab' && <p className="small">Q is the charge in a column of area A = 1 m² through the full slab thickness 2a.</p>}
    <p className="small">Use Q in coulombs and lengths in metres; E is in N/C. The magnitude uses |Q|; the field direction reverses for negative charge.</p>
  </div>
}
