import { useEffect, useRef, useState } from 'react'
import { MetricsDisplay, WidgetShell } from '../../../components/widget'
import { JointGraphs, type PlotEvent } from './graphs'
import { createSimulation, DEFAULT_SETTINGS, HISTORY_SECONDS, readSample, stepSimulation, switchMode, type Mode, type Sample, type Settings } from './model'
import { STEP_SECONDS } from './physics'
import './joint-control-lab.css'

type SliderKey = Exclude<keyof Settings, 'mode'>

const sliders: { key: SliderKey; label: string; unit: string; min: number; max: number; step: number }[] = [
  { key: 'mass', label: 'Arm mass', unit: 'kg', min: 0.5, max: 3, step: 0.1 },
  { key: 'length', label: 'Arm length', unit: 'm', min: 0.4, max: 1.2, step: 0.05 },
  { key: 'gravity', label: 'Gravity', unit: 'm/s²', min: 0, max: 15, step: 0.01 },
  { key: 'kp', label: 'P gain', unit: '', min: 0, max: 24, step: 0.1 },
  { key: 'ki', label: 'I gain', unit: '', min: 0, max: 8, step: 0.1 },
  { key: 'kd', label: 'D gain', unit: '', min: 0, max: 6, step: 0.1 },
]

const modes: { value: Mode; label: string }[] = [
  { value: 'open', label: 'Open Loop' },
  { value: 'pid', label: 'PID' },
]

/** Build a display snapshot from the same state and settings. */
function snapshot(state: ReturnType<typeof createSimulation>, settings: Settings) {
  return { sample: readSample(state, settings), length: settings.length, lastResult: state.lastResult }
}

/** Start a new display history with the initial target marker. */
function initialView(settings: Settings) {
  const view = snapshot(createSimulation(settings.mode), settings)
  return { ...view, samples: [view.sample], events: [{ time: 0, label: 'New target 45°' }] }
}

/** Draw the actual arm and target around a common pivot. */
function JointArm({ angle, target, length }: { angle: number; target: number; length: number }) {
  const reach = length * 87.5
  return (
    <svg className="joint-lab__arm" viewBox="0 0 360 240" aria-hidden="true">
      <g transform="translate(180 120)">
        <circle className="joint-lab__guide" r="108" />
        <path className="joint-lab__guide" d="M0 -108V108M-108 0H108" />
        <text x="6" y="107">0°</text>
        <g transform={`rotate(${-target})`} className="joint-lab__target">
          <line y2={reach} />
          <circle cy={reach} r="5" />
        </g>
        <g transform={`rotate(${-(angle % 360)})`}>
          <line className="joint-lab__link" y2={reach} />
        </g>
        <circle className="joint-lab__pivot" r="8" />
      </g>
    </svg>
  )
}

/** Run the simulation independently of slider edits and render its current state. */
export default function JointControlLab() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [paused, setPaused] = useState(false)
  const desired = useRef(settings)
  const simulation = useRef(createSimulation(settings.mode))
  const [view, setView] = useState(() => initialView(settings))

  useEffect(() => {
    if (paused) return
    let frame: number
    let previous: number | undefined
    let remaining = 0

    /** Advance in fixed steps and refresh the display once per animation frame. */
    function animate(now: number) {
      const inputs = desired.current
      let next = simulation.current
      const events: PlotEvent[] = []
      const samples: Sample[] = []
      if (next.mode !== inputs.mode) {
        next = switchMode(next, inputs.mode)
        const changed = readSample(next, inputs)
        events.push({ time: changed.time, label: `Switched to ${inputs.mode === 'pid' ? 'PID' : 'Open Loop'}` })
        samples.push(changed)
      }
      if (previous !== undefined) remaining += Math.min((now - previous) / 1000, 0.05)
      previous = now
      while (remaining >= STEP_SECONDS) {
        const target = next.targetIndex
        next = stepSimulation(next, inputs)
        remaining -= STEP_SECONDS
        if (next.targetIndex !== target && next.lastResult) {
          const changed = readSample(next, inputs)
          const { reached, angle } = next.lastResult
          const result = reached ? 'Target reached' : 'Target not reached'
          events.push({ time: changed.time, label: `${result} (${angle.toFixed(0)}°) · New target ${changed.target.toFixed(0)}°` })
          samples.push(changed)
        }
      }
      simulation.current = next
      const current = snapshot(next, inputs)
      const cutoff = current.sample.time - HISTORY_SECONDS
      setView(previous => ({
        ...current,
        samples: [...previous.samples.filter(sample => sample.time >= cutoff - 0.05 && sample.time < current.sample.time),
          ...samples.filter(sample => sample.time < current.sample.time), current.sample],
        events: [...previous.events.filter(event => event.time >= cutoff), ...events],
      }))
      frame = requestAnimationFrame(animate)
    }

    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [paused])

  /** Apply an edit without restarting the clock or replacing the arm state. */
  function updateSettings(changes: Partial<Settings>) {
    const next = { ...desired.current, ...changes }
    desired.current = next
    setSettings(next)
  }

  /** Restore defaults and immediately restart the simulation. */
  function reset() {
    updateSettings(DEFAULT_SETTINGS)
    const start = createSimulation(DEFAULT_SETTINGS.mode)
    simulation.current = start
    setView(initialView(DEFAULT_SETTINGS))
    setPaused(false)
  }

  const { sample, length, lastResult } = view
  return (
    <main className="page joint-lab">
      <div className="container container--wide">
        <h1 className="h2">Robot Joint Control Lab</h1>
        <p className="lead">Tune the controller and see how motor torque changes the arm’s motion.</p>
        <WidgetShell
          className="joint-lab__shell"
          controls={
            <section className="panel joint-lab__controls" aria-label="Simulation controls">
              <div className="joint-lab__buttons" role="group" aria-label="Control mode">
                {modes.map(mode => (
                  <button key={mode.value} type="button"
                    className={`btn${settings.mode === mode.value ? '' : ' btn--outline'}`}
                    aria-pressed={settings.mode === mode.value}
                    onClick={() => updateSettings({ mode: mode.value })}>
                    {mode.label}
                  </button>
                ))}
              </div>
              <p className="helper-text joint-lab__status">
                {settings.mode === 'open' ? 'The motor plays preset torque pulses for each move.' : 'The motor adjusts its torque using the measured angle and speed.'}
              </p>
              <div className="joint-lab__sliders">
                {sliders.map(({ key, label, unit, ...range }) => (
                  <div key={key} className="joint-lab__slider">
                    <div className="joint-lab__slider-label">
                      <label className="label" htmlFor={`joint-${key}`}>{label}</label>
                      <span>{settings[key]}{unit && ` ${unit}`}</span>
                    </div>
                    <input id={`joint-${key}`} className="range" type="range" {...range}
                      value={settings[key]} disabled={settings.mode === 'open' && key.startsWith('k')}
                      aria-valuetext={unit ? `${settings[key]} ${unit}` : undefined}
                      list={key === 'gravity' ? 'joint-gravity-reference' : undefined}
                      onChange={event => updateSettings({ [key]: event.currentTarget.valueAsNumber })} />
                    {key === 'gravity' && <span className="helper-text">Earth gravity is 9.81 m/s²</span>}
                  </div>
                ))}
                <datalist id="joint-gravity-reference"><option value="9.81" label="Earth gravity" /></datalist>
              </div>
              <div className="joint-lab__buttons">
                <button type="button" className="btn btn--outline" onClick={() => setPaused(value => !value)}>
                  {paused ? 'Resume' : 'Pause'}
                </button>
                <button type="button" className="btn btn--outline" onClick={reset}>Reset Inputs</button>
              </div>
            </section>
          }
        >
          <section className="panel joint-lab__stage" aria-label="Joint motion">
            <JointArm angle={sample.angle} target={sample.target} length={length} />
            <div className="joint-lab__arm-legend"><span>Arm</span><span>Target</span></div>
            <MetricsDisplay className="joint-lab__metrics" metrics={[
              { label: 'Target angle', value: `${sample.target.toFixed(0)}°` },
              { label: 'Actual angle', value: `${sample.angle.toFixed(1)}°` },
              { label: 'Angle error', value: `${(sample.target - sample.angle).toFixed(1)}°` },
            ]} />
            <p className="helper-text joint-lab__status">
              {paused ? 'Paused' : `Moving toward ${sample.target.toFixed(0)}°`}
              {lastResult && ` · ${lastResult.reached ? 'Target reached' : 'Target not reached'} (${lastResult.angle.toFixed(0)}°)`}
            </p>
          </section>
        </WidgetShell>
        <JointGraphs samples={view.samples} events={view.events} />
      </div>
    </main>
  )
}
