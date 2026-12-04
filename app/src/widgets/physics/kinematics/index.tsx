import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ControlSection, ParamControl } from '../../../components/explorer'
import { MetricsDisplay, WidgetShell } from '../../../components/widget'
import { Tex } from '../../../components/tex'
import { Cart, Graphs } from './Graphs'
import { displacement, distance, EQUATIONS, format, matchingEquation, motionDescription, position, turnaround, VARIABLE_LABELS, VARIABLES, velocity, zeroCrossings, type Variable } from './physics'
import { defaults, loadState, PRESETS, saveState, STORAGE_KEY, type State, type Toggles } from './state'

const TOGGLES: { key: keyof Toggles; label: string }[] = [
  { key: 'tangent', label: 'Tangent line on x–t' }, { key: 'area', label: 'Signed area under v–t' },
  { key: 'average', label: 'Average velocity and rectangle' }, { key: 'trail', label: 'Motion trail dots' },
  { key: 'arrows', label: 'Velocity and acceleration arrows' },
]
const n = (value: number) => String(Number(value.toFixed(3)))
function Info({ label, children }: { label: string; children: ReactNode }) {
  return <div className="xp-info-row"><span className="xp-info-row__label">{label}</span><span className="xp-info-row__value">{children}</span></div>
}
export default function Kinematics() {
  const [state, setState] = useState<State>(loadState)
  const [storageOk, setStorageOk] = useState(true)
  const [params] = useSearchParams()
  const fullscreen = params.get('fullscreen') === '1'
  const skipSave = useRef(false)
  const update = (patch: Partial<State>) => setState(current => ({ ...current, ...patch }))

  useEffect(() => {
    const previous = document.title
    document.title = 'Kinematics Explorer · Class Resources'
    return () => { document.title = previous }
  }, [])

  useEffect(() => {
    if (skipSave.current) { skipSave.current = false; return }
    setStorageOk(saveState(state))
  }, [state])

  useEffect(() => {
    if (!state.playing) return
    let frame = 0, previous = performance.now()
    const tick = (now: number) => {
      // A queued frame's timestamp can precede the effect's performance.now().
      const elapsed = Math.max(0, (now - previous) / 1000)
      previous = now
      setState(current => {
        if (!current.playing) return current
        const t = Math.max(0, Math.min(10, current.t + elapsed * current.speed))
        return { ...current, t, playing: t < 10 }
      })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [state.playing])

  const changeMotion = (key: 'x0' | 'v0' | 'a' | 't', value: number) => setState(current => ({ ...current, [key]: value, playing: false, preset: key === 't' ? current.preset : 'Custom' }))
  const restart = () => update({ t: 0, playing: false })
  const reset = () => {
    skipSave.current = true
    try { localStorage.removeItem(STORAGE_KEY); setStorageOk(true) } catch { setStorageOk(false) }
    setState(defaults())
  }
  const v = velocity(state, state.t), dx = displacement(state, state.t), x = position(state, state.t)
  const turn = turnaround(state), crossings = zeroCrossings(state)
  const match = matchingEquation(state.known, state.unknown)
  const equationValues = [
    { sub: `${n(v)} \\approx (${n(state.v0)}) + (${n(state.a)})(${n(state.t)})`, left: v, right: state.v0 + state.a * state.t, unit: 'm/s' },
    { sub: `${n(dx)} \\approx (${n(state.v0)})(${n(state.t)}) + \\tfrac12(${n(state.a)})(${n(state.t)})^2`, left: dx, right: state.v0 * state.t + 0.5 * state.a * state.t ** 2, unit: 'm' },
    { sub: `(${n(v)})^2 \\approx (${n(state.v0)})^2 + 2(${n(state.a)})(${n(dx)})`, left: v * v, right: state.v0 * state.v0 + 2 * state.a * dx, unit: 'm²/s²' },
    { sub: `${n(dx)} \\approx \\tfrac12[(${n(state.v0)}) + (${n(v)})](${n(state.t)})`, left: dx, right: 0.5 * (state.v0 + v) * state.t, unit: 'm' },
  ]

  const controls = <section className="panel xp-controls-panel">
    <div className="tabs xp-tabs xp-side-panel__head"><span className="tab active">Controls</span><span className="badge badge--neutral">{state.preset}</span></div>
    <ControlSection title="Initial conditions">
      {([{ key: 'x0', term: 'x₀', label: 'Position (m)', min: -10, max: 10, step: 0.1 }, { key: 'v0', term: 'v₀', label: 'Velocity (m/s)', min: -10, max: 10, step: 0.1 }, { key: 'a', term: 'a', label: 'Acceleration (m/s²)', min: -10, max: 10, step: 0.1 }] as const).map(control => <ParamControl key={control.key} id={`kn-${control.key}`} term={control.term} label={control.label} min={control.min} max={control.max} step={control.step} typedMin={control.min} typedMax={control.max} value={state[control.key]} onChange={value => changeMotion(control.key, value)} />)}
    </ControlSection>
    <ControlSection title="Time & playback">
      <ParamControl id="kn-t" term="t" label="Time (s)" min={0} max={10} step={0.01} typedMin={0} typedMax={10} negativeAsMagnitude={false} value={state.t} format={value => format(value)} onChange={value => changeMotion('t', value)} />
      <div className="kn-actions"><button className="btn" disabled={state.playing} onClick={() => update({ playing: true, t: state.t >= 10 ? 0 : state.t })}>Play</button><button className="btn btn--outline" disabled={!state.playing} onClick={() => update({ playing: false })}>Pause</button><button className="btn btn--outline" onClick={restart}>Restart</button></div>
      <label htmlFor="kn-speed" className="label">Playback speed</label><select id="kn-speed" value={state.speed} onChange={e => update({ speed: Number(e.target.value) })}>{[0.5, 1, 2].map(speed => <option key={speed} value={speed}>{speed}×</option>)}</select>
    </ControlSection>
    <ControlSection title="Show on the graphs">
      {TOGGLES.map(toggle => <label className="checkbox kn-toggle" key={toggle.key}><input type="checkbox" checked={state.toggles[toggle.key]} onChange={e => update({ toggles: { ...state.toggles, [toggle.key]: e.target.checked } })} /><span>{toggle.label}</span></label>)}
    </ControlSection>
    <ControlSection title="Presets">
      <label htmlFor="kn-preset" className="sr-only">Motion preset</label><select id="kn-preset" value={state.preset} onChange={e => { const preset = PRESETS.find(p => p.label === e.target.value); if (preset) update({ x0: preset.x0, v0: preset.v0, a: preset.a, t: 0, playing: false, preset: preset.label }) }}><option value="Custom" disabled>Custom</option>{PRESETS.map(p => <option key={p.label}>{p.label}</option>)}</select>
    </ControlSection>
    <button className="btn btn--outline" onClick={reset}>Reset all & clear saved settings</button>
    <p className="kn-note" role="status">{storageOk ? 'Settings save automatically in this browser.' : 'Browser storage is unavailable. You can explore, but progress will not survive a reload.'}</p>
  </section>

  const info = <section className="panel xp-insights-panel">
    <div className="tabs xp-tabs" role="tablist" aria-label="Kinematics information">
      {(['equations', 'values'] as const).map(tab => <button key={tab} id={`kn-tab-${tab}`} role="tab" aria-selected={state.tab === tab} aria-controls={`kn-panel-${tab}`} tabIndex={state.tab === tab ? 0 : -1} className={`tab${state.tab === tab ? ' active' : ''}`} onClick={() => update({ tab })} onKeyDown={e => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) { e.preventDefault(); const next = e.key === 'Home' ? 'equations' : e.key === 'End' ? 'values' : state.tab === 'equations' ? 'values' : 'equations'; update({ tab: next }); document.getElementById(`kn-tab-${next}`)?.focus() } }}>{tab === 'equations' ? 'Equations' : 'Values'}</button>)}
    </div>
    {state.tab === 'equations' ? <div id="kn-panel-equations" role="tabpanel" aria-labelledby="kn-tab-equations">
      <div className="xp-info-section__title">The four kinematic equations</div>
      <p className="kn-note">Live simulation values in SI units. Substitutions are rounded for display; results use full precision.</p>
      {EQUATIONS.map((eq, i) => <section className={`kn-equation${match === i ? ' kn-equation--matched' : ''}`} key={eq.omitted} data-equation={i + 1} aria-label={`Equation ${i + 1}${match === i ? ', matching equation' : ''}`}><div className="kn-equation-head"><span>Equation {i + 1}</span><span>Leaves out {VARIABLE_LABELS[eq.omitted]}</span></div><Tex tex={eq.tex} /><div className="kn-substitution"><Tex tex={equationValues[i].sub} /></div><div className="kn-result">{format(equationValues[i].left)} = {format(equationValues[i].right)} {equationValues[i].unit}</div></section>)}
      <div className="xp-info-section__title">Pick the equation</div>
      <p className="kn-note">Select the three variables you know and the one you want to find.</p>
      <div className="kn-knowns" role="group" aria-label="Known variables">{VARIABLES.map(variable => <label key={variable} className="checkbox"><input type="checkbox" aria-label={`Know ${VARIABLE_LABELS[variable]}`} checked={state.known.includes(variable)} disabled={variable === state.unknown || (!state.known.includes(variable) && state.known.length >= 3)} onChange={e => update({ known: e.target.checked ? [...state.known, variable] : state.known.filter(v => v !== variable) })} /><span>{VARIABLE_LABELS[variable]}</span></label>)}</div>
      <label htmlFor="kn-unknown">Find</label><select id="kn-unknown" value={state.unknown} onChange={e => { const unknown = e.target.value as Variable; update({ unknown, known: state.known.filter(v => v !== unknown) }) }}>{VARIABLES.map(variable => <option value={variable} key={variable}>{VARIABLE_LABELS[variable]}</option>)}</select>
      <p className="kn-note" role="status">{match >= 0 ? `Use equation ${match + 1}. It leaves out ${VARIABLE_LABELS[EQUATIONS[match].omitted]}.` : 'Choose three known variables to highlight a matching equation.'}</p>
      <p className="kn-note">Equation 3 determines v². Choose the sign of v from the direction of motion.</p>
    </div> : <div id="kn-panel-values" role="tabpanel" aria-labelledby="kn-tab-values">
      <MetricsDisplay metrics={[{ label: 'Position x', value: `${format(x)} m` }, { label: 'Velocity v', value: `${format(v)} m/s` }, { label: 'Acceleration a', value: `${format(state.a)} m/s²` }, { label: 'Time t', value: `${format(state.t)} s` }]} />
      <div className="xp-info-section kn-value-section"><div className="xp-info-section__title">Motion at this time</div>
        <Info label="Displacement">{format(dx)} m</Info><Info label="Distance traveled">{format(distance(state, state.t))} m</Info>
        <Info label="Average velocity">{state.t === 0 ? 'Undefined at t = 0' : `${format(dx / state.t)} m/s`}</Info>
        <Info label="Motion">{motionDescription(state, state.t)}</Info>
      </div>
      <div className="xp-info-section"><div className="xp-info-section__title">Events (t ≥ 0)</div>
        <Info label="Turnaround">{turn === null ? 'Never' : `${format(turn)} s${turn > 10 ? ' (after this run)' : turn < state.t ? ' (already passed)' : ''}`}</Info>
        <Info label="At x = 0">{crossings === 'always' ? 'Always at x = 0' : crossings.length === 0 ? 'Never' : crossings.map(t => `${format(t)} s${t > 10 ? ' (after this run)' : ''}`).join(', ')}</Info>
      </div>
      <div className="callout kn-value-section"><strong>Distance vs. displacement</strong><p className="kn-note">Displacement is x − x₀ and can be negative. Distance adds the length of every part of the journey, even after a turnaround.</p></div>
    </div>}
  </section>

  return <main className={`page xp-page kn-page${fullscreen ? ' kn-fullscreen' : ''}`}>
    <div className="container container--wide">
      <section className="panel xp-hero"><div className="eyebrow">Honors Physics 1 · Constant acceleration</div><div className="xp-hero__row"><div className="xp-hero__copy"><h1 className="h2 xp-hero__title">Kinematics Explorer</h1><p className="lead xp-hero__lead">Connect motion to graphs: position’s slope is velocity, velocity’s slope is acceleration, and signed area under velocity is displacement.</p></div><div className="kn-actions"><a className="btn btn--outline btn--sm" href="/physics/kinematics/" target="_blank" rel="noreferrer">Open in new tab</a><Link className="btn btn--outline btn--sm" to={fullscreen ? '/physics/kinematics/' : '/physics/kinematics/?fullscreen=1'}>{fullscreen ? 'Exit Fullscreen' : 'Mobile Fullscreen'}</Link></div></div></section>
      <WidgetShell className="kn-layout" controls={controls} info={info}>
        <Cart state={state} />
        <Graphs state={state} />
      </WidgetShell>
    </div>
  </main>
}
