import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { exercises, referenceOnly } from './corpus'
import { annotateText, blank, emptyRound, grade, guess, hint, type Annotation, type Exercise, type Quantity, type Round } from './model'
import { meterName, meters, quantityNames, symbols } from './meters'
import Guide from './Guide'
import './latin.css'

type Collection = 'core' | 'all' | 'lines'
type RecordEntry = { round: Round; annotations: Annotation[]; checked: boolean; selection: string }
type Progress = Record<string, RecordEntry>
const STORAGE = 'learnhw-latin-v1'
const entry = (e: Exercise): RecordEntry => ({ round: emptyRound(), annotations: e.lines.map(blank), checked: false, selection: '' })
const poolFor = (c: Collection) => exercises.filter(e => c === 'lines' ? e.lineForm : !e.lineForm && (c === 'all' || !e.advanced))
function load(): Progress {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE) || '{}') as Progress
    const valid: Progress = {}
    for (const exercise of exercises) {
      const saved = parsed[exercise.id]
      if (!saved || !saved.round || !Array.isArray(saved.annotations)) continue
      const r = saved.round
      if (!r.completed && r.result) continue
      if (!Number.isInteger(r.hint) || r.hint < 0 || r.hint > 3 || !Number.isInteger(r.attempts) || r.attempts < 0 || typeof r.assisted !== 'boolean' || typeof r.completed !== 'boolean') continue
      if (r.completed && !['unassisted', 'assisted', 'revealed'].includes(r.result || '')) continue
      if (saved.annotations.length !== exercise.lines.length || saved.annotations.some((a, i) => !Array.isArray(a.quantities) || a.quantities.length !== exercise.lines[i].syllables.length || a.quantities.some(q => !['L', 'S', 'E', ''].includes(q)) || !Array.isArray(a.breaks) || a.breaks.some(b => !Number.isInteger(b) || b < 0 || b >= a.quantities.length - 1))) continue
      valid[exercise.id] = { round: r, annotations: saved.annotations, checked: !!saved.checked, selection: typeof saved.selection === 'string' ? saved.selection : '' }
    }
    return valid
  } catch { return {} }
}
function download(exercise: Exercise) {
  const url = URL.createObjectURL(new Blob([annotateText(exercise)], { type: 'text/plain;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${exercise.id}.txt`
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function Emblem() {
  return <svg className="latin-emblem" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M10 7v26h22M10 7h8M7 33h28" stroke="currentColor" strokeWidth="3"/><path d="M25 7v15M19 14h13M19 18h13" stroke="currentColor" strokeWidth="2"/></svg>
}
export default function LatinApp() {
  const [progress, setProgress] = useState<Progress>(load)
  const [currentId, setCurrentId] = useState(exercises[0].id)
  const [collection, setCollection] = useState<Collection>('core')
  const [screen, setScreen] = useState<'practice' | 'library'>('practice')
  const [guide, setGuide] = useState(false)
  const [manual, setManual] = useState(false)
  const [tool, setTool] = useState<Quantity>('L')
  const [history, setHistory] = useState<Annotation[][]>([])
  const [message, setMessage] = useState('')
  const [resetting, setResetting] = useState(false)
  const [libraryMeter, setLibraryMeter] = useState('all')
  const [search, setSearch] = useState('')
  const passageHeading = useRef<HTMLHeadingElement>(null)
  const exercise = exercises.find(e => e.id === currentId)!
  const record = progress[exercise.id] ?? entry(exercise)
  const round = record.round
  const pool = poolFor(collection)
  const results = Object.values(progress).map(p => p.round)
  const unassisted = results.filter(r => r.result === 'unassisted').length
  const assisted = results.filter(r => r.result === 'assisted').length
  const revealed = results.filter(r => r.result === 'revealed').length
  const attempted = results.filter(r => r.attempts > 0).length
  const first = results.filter(r => r.completed && r.attempts === 1 && r.result !== 'revealed').length
  const completed = pool.filter(e => progress[e.id]?.round.completed).length
  const grading = exercise.lines.map((line, i) => grade(line, record.annotations[i]))
  const quantityCorrect = grading.reduce((n, g) => n + g.quantities.filter(Boolean).length, 0)
  const quantityTotal = exercise.lines.reduce((n, l) => n + l.syllables.length, 0)
  const divisionErrors = grading.reduce((n, g) => n + g.boundaries.filter(x => !x).length, 0)
  const options = exercise.lineForm ? [
    { id: 'adonic', name: 'Adonic line' }, { id: 'sapphic-line', name: 'Lesser Sapphic line' },
    { id: 'asclepiad-line', name: 'Lesser Asclepiad line' }, { id: 'alcaic-line', name: 'Alcaic hendecasyllable' },
  ] : meters.filter(m => m.id !== 'adonic')
  useEffect(() => { try { localStorage.setItem(STORAGE, JSON.stringify(progress)) } catch { /* Session remains usable without storage. */ } }, [progress])
  useEffect(() => { document.title = 'Latin Scansion · LearnHW' }, [])
  function update(change: (current: RecordEntry) => RecordEntry) {
    setProgress(old => ({ ...old, [exercise.id]: change(old[exercise.id] ?? entry(exercise)) }))
  }
  function choose(e: Exercise) {
    setCurrentId(e.id); setHistory([]); setMessage(''); setScreen('practice')
    passageHeading.current?.focus()
  }
  function switchCollection(next: Collection) {
    setCollection(next)
    const candidates = poolFor(next)
    choose(candidates.find(e => !progress[e.id]?.round.completed) ?? candidates[0])
  }
  function edit(line: number, change: (a: Annotation) => Annotation) {
    if (round.completed) return
    setHistory(old => [...old.slice(-49), record.annotations])
    update(old => ({ ...old, checked: false, annotations: old.annotations.map((a, i) => i === line ? change(a) : a) }))
    setMessage('')
  }
  function mark(line: number, syllable: number, value = tool) {
    edit(line, a => ({ ...a, quantities: a.quantities.map((q, i) => i === syllable ? value : q) }))
  }
  function keyMark(e: KeyboardEvent<HTMLButtonElement>, line: number, syllable: number) {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const keys: Record<string, Quantity> = { l: 'L', s: 'S', e: 'E', Backspace: '', Delete: '' }
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
    if (key in keys) { e.preventDefault(); mark(line, syllable, keys[key]) }
  }
  function reveal(onlyQuantities = false) {
    update(old => ({ ...old, round: hint(old.round, onlyQuantities) }))
    const stage = onlyQuantities ? Math.max(1, round.hint) : Math.min(3, round.hint + 1)
    setMessage(stage === 1 ? 'Hint 1: syllable quantities are shown.' : stage === 2 ? 'Hint 2: metrical divisions are shown.' : `Hint 3: ${meterName(exercise.meter)}. Select the correct answer to finish.`)
  }
  function submit() {
    if (!record.selection || round.completed) return
    const correct = record.selection === exercise.meter
    update(old => ({ ...old, round: guess(old.round, correct) }))
    if (correct) setMessage(round.hint === 3 ? 'Answer confirmed. Recorded as revealed; no point awarded.' : `Correct! ${round.assisted ? 'Assisted' : 'Unassisted'} answer recorded.`)
    else {
      const next = Math.min(3, round.hint + 1)
      setMessage(`Try again. ${next === 1 ? 'Hint 1 shows the quantities.' : next === 2 ? 'Hint 2 adds the divisions.' : `The answer is ${meterName(exercise.meter)}. Select it to finish.`}`)
    }
  }
  function check() {
    update(old => ({ ...old, checked: true, round: old.round.completed ? old.round : { ...old.round, assisted: true } }))
    setMessage(`${quantityCorrect} of ${quantityTotal} quantities correct. ${divisionErrors} missing or extra divisions. ${grading.every(g => g.errors === 0) ? 'All displayed lines scan correctly.' : 'Review the marked syllables and divisions.'}`)
  }
  function undo() {
    const previous = history.at(-1)
    if (!previous) return
    update(old => ({ ...old, annotations: previous, checked: false }))
    setHistory(old => old.slice(0, -1)); setMessage('Previous annotation restored.')
  }
  function reset() {
    setProgress({}); setCurrentId(pool[0].id); setHistory([]); setResetting(false); setMessage('Progress reset. Ready for a fresh start.')
  }
  const remaining = pool.filter(e => !progress[e.id]?.round.completed)
  const library = exercises.filter(e => (libraryMeter === 'all' || e.meter === libraryMeter) && `${e.author} ${e.title} ${meterName(e.meter)}`.toLowerCase().includes(search.toLowerCase()))
  return <div className="latin-app">
    <a className="latin-skip" href="#latin-main">Skip to content</a>
    <header className="latin-topbar"><div className="latin-topbar-inner"><a className="latin-brand" href="/" aria-label="LearnHW Latin Scansion home"><Emblem/><span>LEARN<span className="brand-red">HW</span><small>THE LATIN WORKBENCH</small></span></a><nav aria-label="Main navigation"><button aria-current={screen === 'practice' ? 'page' : undefined} onClick={() => setScreen('practice')}>Practice</button><button aria-current={screen === 'library' ? 'page' : undefined} onClick={() => setScreen('library')}>Poem library</button><button className="guide-trigger" onClick={() => setGuide(true)}><span aria-hidden="true">?</span> How-To</button></nav></div></header>
    <main id="latin-main" className="latin-main" tabIndex={-1}>
      <section className="latin-intro"><div><p className="latin-kicker"><span className="pixel-star" aria-hidden="true">✦</span> LATIN / POETRY / PRACTICE</p><h1>Find the rhythm.<br/><em>Name the meter.</em></h1><p className="latin-intro-copy">A little Latin. A closer listen.<br/>Scan the verse, follow its feet, and discover the pattern.</p></div><div className="latin-intro-art" aria-hidden="true"><div>– ⏑ ⏑ <span>|</span> – –</div><div>– ⏑ ⏑ <span>|</span> – x</div><p>ARS LONGA · DISCIPLINA BREVIS</p></div></section>
      <section className="latin-scoreboard" aria-label="Practice score"><div><span className="score-label">METERS CORRECT</span><strong>{unassisted + assisted}<small> / {results.filter(r => r.completed).length} completed</small></strong></div><div><span className="score-label">UNASSISTED</span><strong>{unassisted}</strong></div><div><span className="score-label">WITH HELP</span><strong>{assisted}</strong></div><div><span className="score-label">REVEALED</span><strong>{revealed}</strong></div><div><span className="score-label">FIRST-GUESS ACCURACY</span><strong>{attempted ? `${Math.round(first / attempted * 100)}%` : '—'}</strong></div></section>
      {screen === 'library' ? <section className="latin-library"><div className="section-heading"><div><p className="latin-kicker">READ / DOWNLOAD / STUDY</p><h2>The poem library</h2></div><span>{exercises.length} curated passages · {meters.length} forms</span></div><p>Every playable passage includes an explicit scansion key. Download the displayed Latin as a text file, or open its source edition for the complete poem and available XML, PDF, or EPUB downloads.</p><div className="library-filters"><label>Find a poem<input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Author, poem, or meter…"/></label><label>Meter<select value={libraryMeter} onChange={e => setLibraryMeter(e.target.value)}><option value="all">All meters</option>{meters.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label></div><div className="library-grid">{library.map(e => <article className="poem-card" key={e.id}><p className="latin-kicker">{e.author} / {e.reference}</p><h3>{e.title}</h3><p className="meter-tag">{meterName(e.meter)}{e.lineForm ? ' · single-line practice' : ''}</p><p lang="la" className="library-preview">{e.lines[0].text}</p><details><summary>Read passage & edition</summary><div lang="la">{e.lines.map((line, i) => <p key={i}>{line.text}</p>)}</div><p className="source-note">{e.edition}. Original Latin: public domain. Digital transcription attribution: Perseus / Latin Wikisource contributors, as applicable; CC BY-SA 4.0. See the source edition for details.</p></details><div className="card-actions"><button className="latin-button" onClick={() => download(e)}>↓ Text</button><a href={e.source} target="_blank" rel="noreferrer">Source edition ↗</a><button className="latin-text-button" onClick={() => { setCollection(e.lineForm ? 'lines' : e.advanced ? 'all' : 'core'); setManual(true); choose(e); setProgress(old => ({ ...old, [e.id]: { ...(old[e.id] ?? entry(e)), round: { ...(old[e.id]?.round ?? emptyRound()), assisted: true, hint: 3 } } })) }}>Study scansion →</button></div></article>)}</div>{!library.length && <p role="status">No matching poems. Try another author or meter.</p>}<div className="reference-panel"><h3>Further reading</h3>{referenceOnly.map(r => <p key={r.name}><strong>{r.name}:</strong> {r.poems}. {r.note} <a href={r.source} target="_blank" rel="noreferrer">Source ↗</a></p>)}<p>Virgil's complete <a href="https://github.com/PerseusDL/canonical-latinLit/tree/master/data/phi0690/phi001" target="_blank" rel="noreferrer">Eclogues, including Eclogue 6</a>, can be downloaded from Perseus. Digital texts and source links were selected for this collection; scansion keys are specific to the displayed readings. Punctuation and u/v capitalization are normalized for display.</p></div></section> : <>
        <div className="practice-heading"><div><span className="latin-kicker">YOUR DAILY DOSE OF VERSE</span><h2>Read. Scan. Recognize.</h2></div><label className="collection-select">Practice collection<select value={collection} onChange={e => switchCollection(e.target.value as Collection)}><option value="core">Core meters</option><option value="all">All stanza & verse forms</option><option value="lines">Adonic line practice</option></select></label></div>
        <div className="latin-workbench"><section className="verse-panel" aria-labelledby="passage-title"><div className="panel-topline"><span><span className="status-dot" aria-hidden="true"/> {exercise.lineForm ? 'LINE-FORM STUDY' : 'MYSTERY PASSAGE'}</span><span>{completed} / {pool.length} completed</span></div><div className="verse-body"><div className="verse-title-row"><h3 id="passage-title" ref={passageHeading} tabIndex={-1}>{round.completed || round.hint === 3 ? `${exercise.author} · ${exercise.title}` : 'Let the verse speak.'}</h3><span className="passage-number">{String(pool.findIndex(e => e.id === exercise.id) + 1).padStart(2, '0')}</span></div><p className="passage-instruction">{exercise.lineForm ? 'Identify this individual line form.' : 'Identify the meter of the complete passage.'} {exercise.lines.length > 1 ? 'Read every line before deciding.' : ''}</p>
          <div className="latin-poem" lang="la">{exercise.lines.map((line, i) => <p key={i}><span className="verse-number" aria-hidden="true">{i + 1}</span>{line.text}</p>)}</div>
          <div className="scan-toggle-row"><label className="scan-toggle"><input type="checkbox" checked={manual} onChange={e => setManual(e.target.checked)}/><span>Scan it myself</span></label><span>Your annotations stay when tools are hidden.</span></div>
          {manual && <div className="annotation-toolbar"><fieldset disabled={round.completed}><legend>Choose a mark, then select a syllable</legend><div>{([['L', '–', 'Long'], ['S', '⏑', 'Short'], ['E', '⌁', 'Elided'], ['', '×', 'Erase']] as const).map(([value, symbol, label]) => <label key={label} className={tool === value ? 'active' : ''}><input type="radio" name="quantity-tool" value={value} checked={tool === value} onChange={() => setTool(value)}/><b aria-hidden="true">{symbol}</b>{label}</label>)}</div></fieldset><div className="annotation-actions"><button className="latin-text-button" onClick={undo} disabled={!history.length || round.completed}>↶ Undo</button><button className="latin-text-button" disabled={round.completed || !record.annotations.some(a => a.quantities.some(Boolean) || a.breaks.length)} onClick={() => { setHistory(old => [...old, record.annotations]); update(old => ({ ...old, annotations: exercise.lines.map(blank), checked: false })); setMessage('Annotations cleared. Undo is available.') }}>Clear marks</button></div><p className="tool-help">L = long · S = short · E = elided · Backspace = erase. Use the small buttons between syllables for divisions. <button onClick={() => setGuide(true)}>Division guide ↗</button></p></div>}
          {(manual || round.hint > 0 || round.completed) && <div className="scansion-workspace" aria-label="Scansion workbench">{exercise.lines.map((line, li) => {
            const answer = grading[li].solution
            return <div className="annotation-line" key={li}><span className="line-label">LINE {li + 1}{manual && record.checked ? ` · ${grading[li].errors === 0 ? '✓ Correct' : 'Review marked positions'}` : ''}</span><div className="syllable-row">{line.syllables.map((syllable, si) => {
              const actual = record.annotations[li].quantities[si]
              const wrong = manual && record.checked && !grading[li].quantities[si]
              const boundaryWrong = manual && record.checked && !grading[li].boundaries[si]
              const hasBreak = record.annotations[li].breaks.includes(si)
              return <div className={`syllable-pair${syllable.wordEnd ? ' word-end' : ''}`} key={si}>
                <div className="syllable-cell">{manual ? <button className={`syllable-button${wrong ? ' has-error' : ''}`} disabled={round.completed} onClick={() => mark(li, si)} onKeyDown={e => keyMark(e, li, si)} aria-label={`Line ${li + 1}, syllable ${si + 1}, ${syllable.text}: ${quantityNames[actual]}${wrong ? actual ? ', incorrect quantity' : ', missing mark' : ''}`}><span className="student-mark" aria-hidden="true">{symbols[actual]}{wrong && <sup>{actual ? '!' : '?'}</sup>}</span><span lang="la">{syllable.text}</span></button> : <span className="syllable-text" lang="la">{syllable.text}</span>}{(round.hint > 0 || round.completed) && <span className="answer-mark" aria-label={`Answer: ${quantityNames[answer.quantities[si]]}`}>{symbols[answer.quantities[si]]}</span>}</div>
                {si < line.syllables.length - 1 && <div className="division-cell">{manual && <button className={`division-button${hasBreak ? ' is-set' : ''}${boundaryWrong ? ' has-error' : ''}`} disabled={round.completed} aria-pressed={hasBreak} aria-label={`Line ${li + 1}: ${hasBreak ? 'remove' : 'add'} division after syllable ${si + 1}, ${syllable.text}${boundaryWrong ? ', missing or extra division' : ''}`} onClick={() => edit(li, a => ({ ...a, breaks: hasBreak ? a.breaks.filter(b => b !== si) : [...a.breaks, si].sort((a, b) => a - b) }))}>{hasBreak ? '|' : '·'}{boundaryWrong && <sup>!</sup>}</button>}{(round.hint >= 2 || round.completed) && <span className="answer-division" aria-label={answer.breaks.includes(si) ? 'Answer: division here' : undefined}>{answer.breaks.includes(si) ? '|' : ''}</span>}</div>}
              </div>
            })}</div>{manual && record.checked && grading[li].errors > 0 && <details className="error-details"><summary>Explain the marked positions</summary><ul>{grading[li].quantities.map((correct, si) => !correct && <li key={`q-${si}`}>Syllable {si + 1}, “{line.syllables[si].text}”: {record.annotations[li].quantities[si] ? `use ${quantityNames[answer.quantities[si]]}.` : 'add a quantity mark.'}</li>)}{grading[li].boundaries.map((correct, si) => !correct && <li key={`b-${si}`}>{answer.breaks.includes(si) ? 'Add' : 'Remove'} the division after syllable {si + 1}, “{line.syllables[si].text}”.</li>)}</ul></details>}{(record.checked || round.completed) && line.note && <p className="line-note">{line.note}</p>}</div>
          })}<p className="mark-key">{round.hint > 0 || round.completed ? 'Gold row = answer. ' : ''}– long · ⏑ short · ⌁ elided · x long or short{manual ? ' · ? missing · ! incorrect' : ''}</p>{manual && <button className="latin-button" onClick={check}>Check scansion <span aria-hidden="true">✓</span></button>}{manual && record.checked && <p className="check-summary">Quantities: {quantityCorrect}/{quantityTotal} correct · Divisions: {divisionErrors === 0 ? 'all correct' : `${divisionErrors} missing or extra`}. Checking counts as help.</p>}</div>}
        </div><div className="verse-bottom"><span>Take your time. The words aren’t going anywhere.</span><span aria-hidden="true">– ⏑ ⏑</span></div></section>
        <aside className="answer-panel" aria-labelledby="answer-title"><p className="latin-kicker">LISTEN FOR THE PATTERN</p><h3 id="answer-title">What’s the meter?</h3><p className="answer-description">{exercise.lineForm ? 'Choose the individual line form.' : 'Choose the form that fits all the lines.'}</p><form onSubmit={e => { e.preventDefault(); submit() }}><fieldset disabled={round.completed}><legend className="latin-sr">Choose a meter</legend>{options.map((option, i) => <label key={option.id} className={`meter-option${record.selection === option.id ? ' selected' : ''}`}><input type="radio" name="meter-answer" value={option.id} checked={record.selection === option.id} onChange={() => update(old => ({ ...old, selection: option.id }))}/><span>{option.name}</span><small aria-hidden="true">{String(i + 1).padStart(2, '0')}</small></label>)}</fieldset><button className="latin-button primary submit-meter" disabled={!record.selection || round.completed} type="submit">{round.completed ? 'Answer recorded ✓' : 'Check meter →'}</button></form><div className="hint-controls"><button className="latin-button" disabled={round.completed || round.hint === 3} onClick={() => reveal()}>Hint <span>{round.hint}/3</span></button><button className="latin-text-button" disabled={round.completed || round.hint >= 1} onClick={() => reveal(true)}>Show scansion</button></div><ol className="hint-ladder" aria-label="Hint sequence"><li className={round.hint >= 1 ? 'unlocked' : ''}>Syllable quantities</li><li className={round.hint >= 2 ? 'unlocked' : ''}>Metrical divisions</li><li className={round.hint >= 3 ? 'unlocked' : ''}>The meter</li></ol>{round.attempts > 0 && <p className="attempt-count">{round.attempts} {round.attempts === 1 ? 'guess' : 'guesses'} on this passage</p>}</aside></div>
        <div className="practice-message" role="status" aria-live="polite" aria-atomic="true">{message || (round.completed ? 'This passage is complete. Continue when you’re ready.' : 'A wrong guess stays on this passage and unlocks the next hint.')}</div>
        {(round.hint === 3 || round.completed) && <section className="reveal-panel"><div><p className="latin-kicker">THE PATTERN REVEALED</p><h3>{meterName(exercise.meter)}</h3><p>{exercise.explanation}</p><p className="source-note">{exercise.author}, {exercise.title}, {exercise.reference}. {exercise.edition}. <a href={exercise.source} target="_blank" rel="noreferrer">Source edition ↗</a> <button className="latin-text-button" onClick={() => download(exercise)}>Download passage ↓</button></p></div><div><span className="result-badge">{round.completed ? round.result === 'revealed' ? 'Revealed · no point' : round.result === 'assisted' ? '✓ With help' : '✓ Unassisted' : 'Select the answer to finish'}</span>{round.completed && remaining.length > 0 && <button className="latin-button primary" onClick={() => { const different = remaining.filter(e => e.meter !== exercise.meter); const candidates = different.length ? different : remaining; choose(candidates[Math.floor(Math.random() * candidates.length)]) }}>Next passage →</button>}{round.completed && !remaining.length && <p>Collection complete. Try another collection or reset your progress.</p>}</div></section>}
      </>}
      <section className="latin-bottom-note"><div><span aria-hidden="true">✦</span><p><strong>Every great reader starts with a closer look.</strong><br/>New to scansion? The How-To guide walks you through it, one syllable at a time.</p></div><button className="latin-button" onClick={() => setGuide(true)}>Open the guide ↗</button></section>
    </main><footer className="latin-footer"><span>LEARNHW <span className="footer-slash">/</span> LATIN SCANSION</span><div>{resetting ? <><span>Reset all saved scores and annotations?</span><button onClick={reset}>Confirm reset</button><button onClick={() => setResetting(false)}>Keep progress</button></> : <><span>Progress saved on this browser</span><button onClick={() => setResetting(true)}>Reset progress</button></>}</div></footer>{guide && <Guide close={() => setGuide(false)}/>}
  </div>
}
