import { useState } from 'react'
import { CoordinatePlane, PlotFrame } from '../../../components/explorer'
import { createPlane, curvePath, niceStep } from '../../../utils/plane'
import { format, position, turnaround, velocity, type Motion } from './physics'
import type { State } from './state'

const BASE = { width: 700, height: 188, margin: { left: 62, right: 24, top: 18, bottom: 32 } }
const initialView = () => ({ min: 0, max: 10, offsets: [0, 0, 0], scales: [1, 1, 1] })
function range(values: number[]) {
  const low = Math.min(0, ...values), high = Math.max(0, ...values)
  const padding = Math.max(1, (high - low) * 0.15)
  return [low - padding, high + padding]
}
function positions(motion: Motion) {
  const turn = turnaround(motion)
  return [position(motion, 0), position(motion, 10), ...(turn !== null && turn < 10 ? [position(motion, turn)] : [])]
}

export function Cart({ state }: { state: State }) {
  const [low, high] = range(positions(state))
  const padding = (high - low) * 0.12
  const min = low - padding, max = high + padding
  const step = niceStep(max - min, 6)
  const ticks = Array.from({ length: Math.floor(max / step) - Math.ceil(min / step) + 1 }, (_, i) => (Math.ceil(min / step) + i) * step)
  const map = (x: number) => 48 + (x - min) / (max - min) * 604
  const x = map(position(state, state.t))
  const v = velocity(state, state.t)
  const arrow = (amount: number, y: number, color: string, label: string) => {
    if (Math.abs(amount) < 1e-8) return null
    const end = x + Math.sign(amount) * Math.min(70, 15 + Math.abs(amount) * 4)
    return <g style={{ color }}><line x1={x} y1={y} x2={end} y2={y} stroke="currentColor" strokeWidth="3" markerEnd={`url(#cart-${label})`} /><text x={(x + end) / 2} y={y - 7} textAnchor="middle" fill="currentColor" fontSize="13">{label}</text></g>
  }
  return (
    <section className="panel kn-motion">
      <div className="kn-section-head"><span className="xp-control-section__title">Motion on a number line</span><output>t = {format(state.t)} s · x = {format(position(state, state.t))} m</output></div>
      <svg viewBox="0 0 700 150" role="img" aria-label={`Cart at ${format(position(state, state.t))} meters; velocity ${format(v)} meters per second; acceleration ${format(state.a)} meters per second squared.`}>
        <defs>{['v', 'a'].map((label, i) => <marker key={label} id={`cart-${label}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill={i === 0 ? 'var(--hw-secondary-blue)' : 'var(--hw-red)'} /></marker>)}</defs>
        <line x1="40" y1="111" x2="660" y2="111" className="xp-graph__axis" />
        {ticks.map((tick, i) => <g key={i}><line x1={map(tick)} x2={map(tick)} y1="106" y2="116" className="xp-graph__axis" /><text x={map(tick)} y="134" textAnchor="middle" className="xp-graph__tick">{format(tick, 1)}</text></g>)}
        <text x="680" y="134" className="xp-graph__tick">m</text>
        {state.toggles.trail && Array.from({ length: Math.floor(state.t / 0.5) + 1 }, (_, i) => i * 0.5).map(time => <circle key={time} cx={map(position(state, time))} cy="98" r="3" className="kn-trail" />)}
        {state.toggles.arrows && <>{arrow(v, 28, 'var(--hw-secondary-blue)', 'v')}{arrow(state.a, 57, 'var(--hw-red)', 'a')}</>}
        <g transform={`translate(${x}, 91)`}><path d="M-18 5 L-18 -10 L-9 -18 L10 -18 L18 -10 L18 5 Z" fill="var(--hw-brand-black)" /><rect x="-8" y="-14" width="15" height="8" fill="var(--hw-secondary-khaki)" /><circle cx="-11" cy="7" r="5" fill="var(--hw-brand-black)" /><circle cx="11" cy="7" r="5" fill="var(--hw-brand-black)" /></g>
      </svg>
      <p className="kn-note">Positive is to the right (upward for the thrown-upward preset). Dots mark equal 0.5 s intervals. Arrow lengths show direction and relative size.</p>
    </section>
  )
}

export function Graphs({ state }: { state: State }) {
  const [view, setView] = useState(initialView)
  const ranges = [range(positions(state)), range([state.v0, velocity(state, 10)]), range([state.a])]
  const names = ['Position x (m)', 'Velocity v (m/s)', 'Acceleration a (m/s²)']
  const colors = ['var(--hw-brand-black)', 'var(--hw-secondary-blue)', 'var(--hw-red)']
  const functions = [(t: number) => position(state, t), (t: number) => velocity(state, t), () => state.a]
  const start = Math.max(0, view.min), end = Math.min(10, view.max)
  return (
    <PlotFrame label="Position · Velocity · Acceleration">
      <div className="kn-graphs">
        {functions.map((fn, index) => {
          const [lo, hi] = ranges[index]
          const center = (lo + hi) / 2 + view.offsets[index]
          const span = (hi - lo) * view.scales[index]
          const plane = createPlane({ ...BASE, xMin: view.min, xMax: view.max, yMin: center - span / 2, yMax: center + span / 2, xStep: niceStep(view.max - view.min, 5), yStep: niceStep(span, 4) })
          const { mapX, mapY } = plane
          const samples = end > start ? Array.from({ length: 161 }, (_, i) => { const x = start + i * (end - start) / 160; return { x, y: fn(x) } }) : []
          const turn = turnaround(state)
          const split = [0, ...(turn !== null && turn < state.t ? [turn] : []), state.t]
          const avg = (state.v0 + velocity(state, state.t)) / 2
          return (
            <div key={index} className="kn-graph" data-graph={['x', 'v', 'a'][index]}>
              <div className="kn-graph-label" style={{ color: colors[index] }}>{names[index]}<span>{index === 0 ? `Slope = v = ${format(velocity(state, state.t))} m/s` : index === 1 ? `Slope = a = ${format(state.a)} m/s²` : 'Constant acceleration'}</span></div>
              <CoordinatePlane plane={plane} id={`kn-graph-${index}`} title={names[index]} desc="Time in seconds on the horizontal axis. Drag to pan. Scroll to zoom. The dashed vertical line marks current time." xAxisLabel="t (s)" yAxisLabel=""
                onResetView={() => setView(initialView())}
                onPan={(dx, dy) => setView(current => ({ ...current, min: current.min + dx, max: current.max + dx, offsets: current.offsets.map((v, i) => i === index ? v + dy : v) }))}
                onZoom={(factor, anchor, axis) => setView(current => {
                  const scale = Math.max(0.25 / (current.max - current.min), Math.min(40 / (current.max - current.min), factor))
                  const yFactor = Math.max(0.05 / current.scales[index], Math.min(10 / current.scales[index], factor))
                  return {
                    min: axis === 'y' ? current.min : anchor.x - (anchor.x - current.min) * scale,
                    max: axis === 'y' ? current.max : anchor.x + (current.max - anchor.x) * scale,
                    offsets: current.offsets.map((v, i) => i === index && axis !== 'x' ? anchor.y + (center - anchor.y) * yFactor - (lo + hi) / 2 : v),
                    scales: current.scales.map((v, i) => i === index && axis !== 'x' ? v * yFactor : v),
                  }
                })}>
                {index === 1 && state.toggles.area && split.slice(0, -1).map((from, i) => {
                  const to = split[i + 1]
                  const positive = velocity(state, (from + to) / 2) >= 0
                  return <path key={i} d={`M${mapX(from)} ${mapY(0)} L${mapX(from)} ${mapY(velocity(state, from))} L${mapX(to)} ${mapY(velocity(state, to))} L${mapX(to)} ${mapY(0)} Z`} className={positive ? 'kn-area-positive' : 'kn-area-negative'} />
                })}
                {index === 1 && state.toggles.average && <><rect x={mapX(0)} y={Math.min(mapY(avg), mapY(0))} width={Math.max(0, mapX(state.t) - mapX(0))} height={Math.abs(mapY(avg) - mapY(0))} className="kn-average-box" /><line x1={mapX(0)} x2={mapX(state.t)} y1={mapY(avg)} y2={mapY(avg)} className="kn-average" /></>}
                <path d={curvePath(samples, plane)} className="xp-graph__curve" style={{ stroke: colors[index] }} />
                {index === 0 && state.toggles.tangent && <path d={curvePath([view.min, view.max].map(x => ({ x, y: position(state, state.t) + velocity(state, state.t) * (x - state.t) })), plane)} className="kn-tangent" />}
                <line x1={mapX(state.t)} x2={mapX(state.t)} y1={BASE.margin.top} y2={BASE.height - BASE.margin.bottom} className="kn-time" />
                <circle cx={mapX(state.t)} cy={mapY(fn(state.t))} r="4.5" fill={colors[index]} stroke="white" strokeWidth="1.5" />
              </CoordinatePlane>
            </div>
          )
        })}
      </div>
      <div className="kn-graph-foot"><p className="kn-note">Shared time axis · drag to pan · scroll to zoom · Shift: time only · Alt: vertical only</p><button type="button" className="btn btn--outline btn--sm" onClick={() => setView(initialView())}>Reset view</button></div>
      {state.toggles.area && <p className="kn-note"><span className="kn-blue">Blue area is positive</span>; <span className="kn-orange">orange area is negative</span>. Signed area under v–t equals displacement.</p>}
      {state.toggles.average && <p className="kn-note">{state.t === 0 ? 'Average velocity over an interval is undefined at t = 0. Move the time slider to see the gold average-velocity rectangle.' : `Gold rectangle: v̄ = ½(v₀ + v) = ${format((state.v0 + velocity(state, state.t)) / 2)} m/s. Its signed area equals the shaded area.`}</p>}
    </PlotFrame>
  )
}
