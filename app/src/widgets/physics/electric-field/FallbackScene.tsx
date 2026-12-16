import { useId } from 'react'
import { calculate, type Distribution } from './physics'
import { fieldSamples } from './fieldSamples'
import type { SceneSettings } from './sphereGeometry'

type Props = { model: Distribution; distance: number; settings: SceneSettings }
const CX = 200, CY = 182

/** A true central cross-section, with one uniform scale for size and distance.
 * Infinite reference dimensions extend out of this plane; drawn slab edges are
 * display truncations. Full sections replace the 3D-only cutaway and camera.
 */
export default function FallbackScene({ model, distance, settings }: Props) {
  const id = useId()
  const size = model.kind === 'slab' ? model.halfThickness : model.radius
  const slab = model.kind === 'slab'
  const shell = model.kind === 'spherical-shell'
  const cylinder = model.kind === 'solid-cylinder'
  const scale = 125 / Math.max(size * 2.15, distance + size * 0.35)
  const radius = size * scale, observation = distance * scale
  const result = calculate(model, distance)
  const point = (length: number, angle: number) => [CX + length * Math.cos(angle), CY + length * Math.sin(angle)]
  const sizePoint = point(radius, -Math.PI / 4)
  const observationPoint = slab ? [CX + observation, CY + 36] : point(observation, -3 * Math.PI / 4)
  const samples = fieldSamples(model, distance)
  const direction = result.direction === 'none' ? 'Zero field at the observation.'
    : result.signedField > 0 ? `Field points ${slab ? 'away from the midplane' : 'radially outward'}.`
      : `Field points ${slab ? 'toward the midplane' : 'radially inward'}.`
  return <>
    <svg className="ef-fallback" viewBox="0 0 400 360" role="img" aria-labelledby={`${id}-title ${id}-description`}
      data-kind={model.kind} data-size={size} data-distance={distance} data-field={result.signedField}>
      <title id={`${id}-title`}>2D central cross-section of the charge and Gaussian surface</title>
      <desc id={`${id}-description`}>Material {slab ? 'half-thickness' : 'radius'} {size} m; observation distance {distance} m. {direction} Black outlines show material; gold dashes show the Gaussian boundary. Blue arrows sample the analytic field at several distances. {shell ? 'Only the shell surface carries charge; the interior is empty.' : ''}</desc>
      <defs>
        <marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 Z" fill="#539adc" />
        </marker>
      </defs>
      <text x="16" y="25" className="ef-fallback-heading">2D cross-section</text>
      <g className="ef-fallback-material" fill={shell ? 'none' : '#e4e4e4'} stroke="#000" strokeWidth="2">
        {slab ? <rect x={CX - radius} y="65" width={2 * radius} height="234" />
          : <circle cx={CX} cy={CY} r={radius} />}
      </g>
      {slab && <>
        <path d={`M ${CX} 98 V 48 m -5 6 l 5 -6 l 5 6 M ${CX} 270 V 316 m -5 -6 l 5 6 l 5 -6`} fill="none" stroke="#000" strokeWidth="2" />
        <path d={`M ${CX} 65 V 299`} stroke="#777" strokeDasharray="3 5" />
      </>}
      {settings.gaussian && distance > 0 && <g className="ef-fallback-gaussian" fill="none" stroke="#eda300" strokeWidth="3" strokeDasharray="7 5">
        {slab ? <rect x={CX - observation} y="126" width={2 * observation} height="112" />
          : <circle cx={CX} cy={CY} r={observation} />}
      </g>}
      {settings.signs && model.charge.value !== 0 && <g className="ef-fallback-signs">
        {(slab ? [[CX - radius * 0.55, 100], [CX + radius * 0.55, 264]]
          : [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4].map(angle => point(radius * (shell ? 1 : 0.62), angle)))
          .map(([x, y], i) => <text key={i} x={x} y={y} dominantBaseline="central" textAnchor="middle">{model.charge.value > 0 ? '+' : '−'}</text>)}
      </g>}
      {settings.arrows && <g className="ef-fallback-arrows" stroke="#539adc" strokeWidth="2.5" markerEnd={`url(#${id}-arrow)`}>
        {samples.flatMap(sample => (slab ? [0, Math.PI] : [0, Math.PI / 2, Math.PI, -Math.PI / 2]).map(angle => {
          const [x1, y1] = point(sample.distance * scale, angle)
          const [x2, y2] = point((sample.distance + sample.sign * sample.length) * scale, angle)
          return <line key={`${sample.distance}-${angle}`} x1={x1} y1={y1} x2={x2} y2={y2}
            data-distance={sample.distance} data-magnitude={sample.magnitude} data-sign={sample.sign} />
        }))}
      </g>}
      <g stroke="#da0016" strokeWidth="1.5" fill="none">
        <path d={`M ${CX} ${slab ? CY - 36 : CY} L ${slab ? CX + radius : sizePoint[0]} ${slab ? CY - 36 : sizePoint[1]}`} />
        <path d={`M ${CX} ${slab ? observationPoint[1] : CY} L ${observationPoint[0]} ${observationPoint[1]}`} />
      </g>
      <g className="ef-fallback-measurements">
        <text x={(slab ? CX + radius : sizePoint[0]) + 9} y={(slab ? CY - 36 : sizePoint[1]) - 9}>{slab ? 'a' : 'R'}</text>
        <text x={observationPoint[0] - 14} y={observationPoint[1] + (slab ? 23 : -10)}>r</text>
      </g>
      <circle cx={CX} cy={CY} r="3" fill="#000" />
      <circle className="ef-fallback-observation" cx={observationPoint[0]} cy={observationPoint[1]} r="5" fill="#eda300" stroke="#000" strokeWidth="1.5" />

    </svg>
    <p className="small">{direction} {slab ? `a = ${size} m` : `R = ${size} m`}; r = {distance} m. {cylinder ? 'Gaussian length: 1 m along the axis, out of this plane.' : slab ? 'Dashed pillbox faces are at ±r; each face has area 1 m². Displayed material edges are truncations.' : 'Circles are central sections of concentric spheres.'}</p>
    <p className="small">The 2D view shows the full cross-section. Camera rotation, zoom, and the 3D cutaway do not apply.</p>
  </>
}
