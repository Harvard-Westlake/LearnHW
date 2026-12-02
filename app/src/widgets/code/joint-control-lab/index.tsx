import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MetricsDisplay, WidgetShell } from '../../../components/widget'
import { JointGraphs, type PlotEvent } from './graphs'
import { createSimulation, DEFAULT_SETTINGS, readSample, stepSimulation, type Sample, type Settings, type Simulation, type TargetPattern } from './model'
import { STEP_SECONDS } from './physics'
import { loadSettings, parseTargetDegrees, saveSettings, sliders } from './settings'
import './joint-control-lab.css'

const PLOT_INTERVAL_SECONDS = 1 / 25

/** Build a display snapshot from the same state and settings. */
function snapshot(state: Simulation, settings: Settings) {
  return { sample: readSample(state, settings), length: settings.length, lastResult: state.lastResult,
    plotStart: state.previousTargetStep * STEP_SECONDS,
    pulsing: state.arrivalStep !== null && (state.step - state.arrivalStep) * STEP_SECONDS < 0.6 }
}

/** Start a new display history with the initial target marker. */
function initialView(state: Simulation, settings: Settings) {
  const view = snapshot(state, settings)
  return { ...view, samples: [view.sample], events: [{ time: 0, label: `New target ${view.sample.target.toFixed(0)}°` }] }
}

/** Draw the actual arm and target around a common pivot. */
function JointArm({ angle, target, length, pulsing, paused }: {
  angle: number; target: number; length: number; pulsing: boolean; paused: boolean
}) {
  const reach = length * 87.5
  return (
    <svg className="joint-lab__arm" viewBox="0 0 360 240" aria-hidden="true">
      <g transform="translate(180 120)">
        <circle className="joint-lab__guide" r="108" />
        <path className="joint-lab__guide" d="M0 -108V108M-108 0H108" />
        <text x="6" y="-100">0°</text>
        <g transform={`rotate(${target})`} className="joint-lab__target"
          data-pulsing={pulsing} data-paused={paused}>
          <line y2={-(reach + 9)} />
          <circle cy={-(reach + 9)} r="4" />
        </g>
        <g transform={`rotate(${angle % 360})`}>
          <line className="joint-lab__link" y2={-reach} />
        </g>
        <circle className="joint-lab__pivot" r="8" />
      </g>
    </svg>
  )
}

/** Run the simulation independently of slider edits and render its current state. */
export default function JointControlLab() {
  const [settings, setSettings] = useState(loadSettings)
  const [paused, setPaused] = useState(false)
  const [initial] = useState(() => createSimulation('pid', Math.random, settings))
  const [angleInput, setAngleInput] = useState(() => String(settings.targetDegrees))
  const desired = useRef(settings)
  const simulation = useRef(initial)
  const [view, setView] = useState(() => initialView(initial, settings))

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
      if (previous !== undefined) remaining += Math.min((now - previous) / 1000, 0.05)
      previous = now
      while (remaining >= STEP_SECONDS) {
        const { targetStep, lastResult } = next
        next = stepSimulation(next, inputs)
        remaining -= STEP_SECONDS
        if (next.targetStep !== targetStep || next.lastResult !== lastResult) {
          const changed = readSample(next, inputs)
          if (next.lastResult && next.lastResult !== lastResult) {
            const result = next.lastResult.reached ? 'Target reached' : 'Target not reached'
            events.push({ time: changed.time, label: `${result} (${next.lastResult.angle.toFixed(0)}°)` })
          }
          if (next.targetStep !== targetStep) events.push({ time: changed.time, label: `New target ${changed.target.toFixed(0)}°` })
          samples.push(changed)
        }
      }
      simulation.current = next
      const current = snapshot(next, inputs)
      const cutoff = current.plotStart
      setView(previous => {
        const plotTime = previous.samples[previous.samples.length - 1].time
        const updatePlot = events.length > 0 || current.sample.time - plotTime >= PLOT_INTERVAL_SECONDS - STEP_SECONDS / 2
        if (!updatePlot) return { ...previous, ...current }
        return {
          ...current,
          samples: [...previous.samples.filter(sample => sample.time >= cutoff && sample.time < current.sample.time),
            ...samples.filter(sample => sample.time >= cutoff && sample.time < current.sample.time), current.sample],
          events: events.length === 0 ? previous.events : [...previous.events.filter(event => event.time >= cutoff), ...events],
        }
      })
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
    saveSettings(next)
    return next
  }

  /** Start the selected target pattern at vertical with a fresh graph. */
  function startPattern(changes: Partial<Settings>) {
    const next = updateSettings(changes)
    const start = createSimulation('pid', Math.random, next)
    simulation.current = start
    setView(initialView(start, next))
  }

  /** Open a target pattern without resetting gains or the arm parameters. */
  function selectPattern(pattern: TargetPattern) {
    if (pattern === settings.targetPattern) return
    setAngleInput(String(settings.targetDegrees))
    startPattern({ targetPattern: pattern })
  }

  /** Apply the requested clockwise travel and start the outbound move. */
  function setPosition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const degrees = angleInput.trim() === '' ? null : parseTargetDegrees(Number(angleInput))
    if (degrees === null) return
    startPattern({ targetDegrees: degrees })
  }

  /** Restore defaults and immediately restart the simulation. */
  function reset() {
    setAngleInput(String(DEFAULT_SETTINGS.targetDegrees))
    startPattern(DEFAULT_SETTINGS)
    setPaused(false)
  }

  /** Freeze the plots at the same sample shown by the arm when pausing. */
  function togglePaused() {
    if (!paused) {
      setView(previous => ({
        ...previous,
        samples: [...previous.samples.filter(sample => sample.time < previous.sample.time), previous.sample],
      }))
    }
    setPaused(!paused)
  }

  const { sample, length, lastResult, pulsing } = view
  return (
    <main className="page joint-lab">
      <div className="container container--wide">
        <h1 className="h2">Robot Joint Control Lab</h1>
        <p className="lead">Tune the controller and see how motor torque changes the arm’s motion.</p>
        <section className="panel joint-lab__target-controls" aria-label="Target positions">
          <div className="joint-lab__buttons" role="group" aria-label="Target pattern">
            <button type="button" className={`btn${settings.targetPattern === 'random' ? '' : ' btn--outline'}`}
              aria-pressed={settings.targetPattern === 'random'} onClick={() => selectPattern('random')}>Random Positions</button>
            <button type="button" className={`btn${settings.targetPattern === 'set' ? '' : ' btn--outline'}`}
              aria-pressed={settings.targetPattern === 'set'} onClick={() => selectPattern('set')}>Set Position</button>
          </div>
          {settings.targetPattern === 'set' && (
            <form className="joint-lab__position-form" onSubmit={setPosition}>
              <label className="label" htmlFor="joint-target-degrees">Degrees clockwise from vertical</label>
              <input className="input" id="joint-target-degrees" type="number" min="0" max="360" step="1" required
                value={angleInput} onChange={event => setAngleInput(event.currentTarget.value)} />
              <button type="submit" className="btn btn--outline">Apply</button>
            </form>
          )}
        </section>
        <WidgetShell
          className="joint-lab__shell"
          controls={
            <section className="panel joint-lab__controls" aria-label="Simulation controls">
              <div className="joint-lab__sliders">
                {sliders.map(({ key, label, unit, ...range }) => (
                  <div key={key} className="joint-lab__slider">
                    <div className="joint-lab__slider-label">
                      <label className="label" htmlFor={`joint-${key}`}>{label}</label>
                      <span>{settings[key]}{unit && ` ${unit}`}</span>
                    </div>
                    <input id={`joint-${key}`} className="range" type="range" {...range}
                      value={settings[key]}
                      aria-valuetext={unit ? `${settings[key]} ${unit}` : undefined}
                      list={key === 'gravity' ? 'joint-gravity-reference' : undefined}
                      onChange={event => updateSettings({ [key]: event.currentTarget.valueAsNumber })} />
                    {key === 'gravity' && <span className="helper-text">Earth gravity is 9.81 m/s²</span>}
                  </div>
                ))}
                <datalist id="joint-gravity-reference"><option value="9.81" label="Earth gravity" /></datalist>
              </div>
              <div className="joint-lab__buttons">
                <button type="button" className="btn btn--outline" onClick={togglePaused}>
                  {paused ? 'Resume' : 'Pause'}
                </button>
                <button type="button" className="btn btn--outline" onClick={reset}>Reset Inputs</button>
              </div>
            </section>
          }
        >
          <section className="panel joint-lab__stage" aria-label="Joint motion">
            <div className="joint-lab__motion">
              <JointArm angle={sample.angle} target={sample.target} length={length} pulsing={pulsing} paused={paused} />
              <div className="joint-lab__result" role="status">
                {lastResult && (
                  <p>
                    <strong>{lastResult.reached ? 'Target reached' : 'Target not reached'}</strong>
                    <span>{lastResult.reached ? `${lastResult.angle.toFixed(0)}° in ${lastResult.elapsed.toFixed(2)} s` : `${lastResult.angle.toFixed(0)}° timed out`}</span>
                  </p>
                )}
              </div>
            </div>
            <div className="joint-lab__arm-legend"><span>Arm</span><span>Target</span></div>
            <MetricsDisplay className="joint-lab__metrics" metrics={[
              { label: 'Target angle', value: `${sample.target.toFixed(0)}°` },
              { label: 'Actual angle', value: `${sample.angle.toFixed(1)}°` },
              { label: 'Angle error', value: `${sample.error.toFixed(1)}°` },
            ]} />
            <p className="helper-text joint-lab__status">
              {paused ? 'Paused' : `Moving toward ${sample.target.toFixed(0)}°`}
            </p>
          </section>
        </WidgetShell>
        <JointGraphs samples={view.samples} events={view.events} start={view.plotStart} />
      </div>
    </main>
  )
}
