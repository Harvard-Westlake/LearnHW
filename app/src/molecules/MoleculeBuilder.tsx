import { useEffect, useRef, useState, type DragEvent, type PointerEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { CATALOG } from './catalog'
import { ELEMENTS, canExtendIonicGroup, components, connect, connectOverlappingAtoms, connectionKind, element, formula, ionicCharge, ionicFormulaUnit, ionicGroupCharge, isMetal, knownCompound, removeMolecule, restoreWorkspace, usedCapacity, type Atom, type Bond, type Element, type Workspace } from './model'
import './molecules.css'

const STORAGE_KEY = 'learnhwmolecules.workspace.v1'
const ATOM_OVERLAP_DISTANCE = 60
const TABLE_COLUMNS = [1, 18, 1, 2, 13, 14, 15, 16, 17, 18, 1, 2, 13, 14, 15, 16, 17, 18, ...Array.from({ length: 36 }, (_, index) => index % 18 + 1)]
const DIRECTIONS = [
  [1, 0], [0.71, 0.71], [0, 1], [-0.71, 0.71],
  [-1, 0], [-0.71, -0.71], [0, -1], [0.71, -0.71],
]
type Selection = { type: 'atom' | 'bond'; id: string } | null
type Gesture =
  | { type: 'bond'; from: string; x: number; y: number }
  | { type: 'move'; x: number; y: number; positions: Map<string, { x: number; y: number }> }
  | null

function ElementTileContent({ item }: { item: Element }) {
  return <>
    <span className="mb-element-number">{item.atomicNumber}</span>
    <span className="mb-element-mass">{item.atomicMass}</span>
    <strong className="mb-element-symbol">{item.symbol}</strong>
    <span className="mb-element-name">{item.name}</span>
  </>
}

function endpoint(atom: Atom, index: number) {
  const [dx, dy] = DIRECTIONS[index % DIRECTIONS.length]
  return { x: atom.x + dx * 38, y: atom.y + dy * 38 }
}

function bondLines(a: Atom, b: Atom, bond: Bond) {
  const dx = b.x - a.x, dy = b.y - a.y
  const length = Math.hypot(dx, dy) || 1
  const ux = dx / length, uy = dy / length, px = -uy, py = ux
  const offsets = bond.kind === 'ionic' || bond.order === 1 ? [0] : bond.order === 2 ? [-5, 5] : [-7, 0, 7]
  return offsets.map(offset => ({ x1: a.x + ux * 30 + px * offset, y1: a.y + uy * 30 + py * offset, x2: b.x - ux * 30 + px * offset, y2: b.y - uy * 30 + py * offset }))
}

export default function MoleculeBuilder() {
  const standalone = useLocation().pathname === '/molecule-builder'
  const [workspace, setWorkspace] = useState<Workspace>(() => restoreWorkspace(localStorage.getItem(STORAGE_KEY)))
  const [selected, setSelected] = useState<Selection>(null)
  const [gesture, setGesture] = useState<Gesture>(null)
  const [pendingBond, setPendingBond] = useState<string | null>(null)
  const [notice, setNotice] = useState('Place an element, then drag a small open node to another atom to bond them.')
  const svgRef = useRef<SVGSVGElement>(null)
  const workspaceRef = useRef(workspace)
  const dragFrame = useRef<number | null>(null)
  const latestMove = useRef<{ gesture: Extract<Gesture, { type: 'move' }>; x: number; y: number } | null>(null)
  workspaceRef.current = workspace

  // Save after movement settles, so writing storage cannot interrupt each drag frame.
  useEffect(() => {
    const timer = window.setTimeout(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace)), 180)
    return () => window.clearTimeout(timer)
  }, [workspace])
  useEffect(() => {
    const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaceRef.current))
    window.addEventListener('pagehide', save)
    return () => { window.removeEventListener('pagehide', save); if (dragFrame.current !== null) cancelAnimationFrame(dragFrame.current) }
  }, [])
  useEffect(() => {
    const previous = document.title
    document.title = 'Molecule Builder · Class Resources'
    return () => { document.title = previous }
  }, [])

  function point(event: { clientX: number; clientY: number }) {
    const matrix = svgRef.current?.getScreenCTM()
    return matrix ? new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()) : { x: 500, y: 300 }
  }

  function addAtom(symbol: string, x = 490, y = 280) {
    const offset = (workspaceRef.current.atoms.length % 5) * 18
    setWorkspace(current => ({ ...current, atoms: [...current.atoms, { id: crypto.randomUUID(), symbol, x: Math.max(45, Math.min(955, x + offset)), y: Math.max(45, Math.min(535, y + offset)) }] }))
    setNotice(`${element(symbol).name} placed. Drag an open node to form a supported bond.`)
  }

  function onDrop(event: DragEvent<SVGSVGElement>) {
    event.preventDefault()
    const symbol = event.dataTransfer.getData('text/element')
    if (ELEMENTS.some(item => item.symbol === symbol)) { const p = point(event); addAtom(symbol, p.x, p.y) }
  }

  function beginBond(event: PointerEvent<SVGCircleElement>, atom: Atom) {
    event.stopPropagation()
    event.preventDefault()
    const p = point(event)
    setGesture({ type: 'bond', from: atom.id, x: p.x, y: p.y })
    svgRef.current?.setPointerCapture(event.pointerId)
  }

  function beginMove(event: PointerEvent<SVGGElement>, atom: Atom) {
    event.stopPropagation()
    event.preventDefault()
    if (pendingBond && pendingBond !== atom.id) {
      const result = connect(workspaceRef.current, pendingBond, atom.id)
      setWorkspace(result.workspace)
      setNotice(result.message)
      setPendingBond(null)
      return
    }
    const group = components(workspaceRef.current).find(items => items.some(item => item.id === atom.id)) ?? [atom]
    const positions = new Map(group.map(item => [item.id, { x: item.x, y: item.y }]))
    const p = point(event)
    setSelected({ type: 'atom', id: atom.id })
    setGesture({ type: 'move', x: p.x, y: p.y, positions })
    svgRef.current?.setPointerCapture(event.pointerId)
  }

  function moveGroup(current: Workspace, move: Extract<Gesture, { type: 'move' }>, x: number, y: number): Workspace {
    const positions = [...move.positions.values()]
    const dx = Math.max(40 - Math.min(...positions.map(item => item.x)), Math.min(960 - Math.max(...positions.map(item => item.x)), x - move.x))
    const dy = Math.max(40 - Math.min(...positions.map(item => item.y)), Math.min(530 - Math.max(...positions.map(item => item.y)), y - move.y))
    return { ...current, atoms: current.atoms.map(atom => {
      const initial = move.positions.get(atom.id)
      return initial ? { ...atom, x: initial.x + dx, y: initial.y + dy } : atom
    }) }
  }

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    if (!gesture) return
    const p = point(event)
    if (gesture.type === 'bond') setGesture({ ...gesture, x: p.x, y: p.y })
    else {
      latestMove.current = { gesture, x: p.x, y: p.y }
      if (dragFrame.current === null) dragFrame.current = requestAnimationFrame(() => {
        dragFrame.current = null
        const move = latestMove.current
        if (move) setWorkspace(current => moveGroup(current, move.gesture, move.x, move.y))
      })
    }
  }

  function onPointerUp(event: PointerEvent<SVGSVGElement>) {
    if (gesture?.type === 'move') {
      if (dragFrame.current !== null) cancelAnimationFrame(dragFrame.current)
      dragFrame.current = null
      latestMove.current = null
      const p = point(event)
      const moved = moveGroup(workspaceRef.current, gesture, p.x, p.y)
      const dragged = Math.hypot(p.x - gesture.x, p.y - gesture.y) >= 8
      const result = event.type !== 'pointercancel' && dragged
        ? connectOverlappingAtoms(moved, new Set(gesture.positions.keys()), ATOM_OVERLAP_DISTANCE)
        : null
      setWorkspace(result?.workspace ?? moved)
      if (result) {
        setNotice(result.message)
        if (result.workspace !== moved) setPendingBond(null)
      }
    }
    if (gesture?.type === 'bond') {
      const p = point(event)
      const target = workspaceRef.current.atoms.find(atom => atom.id !== gesture.from && Math.hypot(atom.x - p.x, atom.y - p.y) < 42)
      if (target) {
        const result = connect(workspaceRef.current, gesture.from, target.id)
        setWorkspace(result.workspace)
        setNotice(result.message)
        setPendingBond(null)
      } else {
        setPendingBond(gesture.from)
        setNotice('Bond node selected. Tap another atom to connect it, or drag the node there.')
      }
    }
    setGesture(null)
    if (svgRef.current?.hasPointerCapture(event.pointerId)) svgRef.current.releasePointerCapture(event.pointerId)
  }

  function removeAtom() {
    if (selected?.type !== 'atom') return
    const id = selected.id
    setWorkspace(current => ({ atoms: current.atoms.filter(atom => atom.id !== id), bonds: current.bonds.filter(bond => bond.a !== id && bond.b !== id) }))
    setSelected(null)
    setPendingBond(null)
    setNotice('Atom removed. Your workspace saves automatically.')
  }

  function removeSelectedMolecule() {
    if (selected?.type !== 'atom') return
    const id = selected.id
    setWorkspace(current => removeMolecule(current, id))
    setSelected(null)
    setPendingBond(null)
    setNotice('Molecule removed. Other models remain in the workspace.')
  }

  function unbond() {
    if (selected?.type !== 'bond') return
    const id = selected.id
    setWorkspace(current => ({ ...current, bonds: current.bonds.filter(bond => bond.id !== id) }))
    setSelected(null)
    setPendingBond(null)
    setNotice('Bond removed. Both atoms remain in the workspace.')
  }

  const selectedAtom = selected?.type === 'atom' ? workspace.atoms.find(atom => atom.id === selected.id) : null
  const selectedBond = selected?.type === 'bond' ? workspace.bonds.find(bond => bond.id === selected.id) : null
  const selectedIsIon = !!selectedAtom && workspace.bonds.some(bond => bond.kind === 'ionic' && (bond.a === selectedAtom.id || bond.b === selectedAtom.id))
  const selectedIonCanExtend = !!selectedAtom && selectedIsIon && usedCapacity(selectedAtom.id, workspace.bonds) < element(selectedAtom.symbol).capacity && ELEMENTS.some(item => connectionKind(selectedAtom, item) === 'ionic')
  const hasOpenBond = !!selectedAtom && usedCapacity(selectedAtom.id, workspace.bonds) < element(selectedAtom.symbol).capacity
  const compatibleSymbols = new Set(hasOpenBond && selectedAtom ? ELEMENTS.filter(item => connectionKind(selectedAtom, item)).map(item => item.symbol) : [])
  const groups = components(workspace)

  return <main className="page mb-page">
    <div className="container container--wide mb-layout">
      <header className="mb-intro">
        <div className="mb-intro-heading">
          <h1 className="h1">Molecule Builder</h1>
          {!standalone && <a className="btn" href="/molecule-builder" target="_blank" rel="noopener noreferrer">Open in new tab</a>}
        </div>
      </header>

      <div className="mb-sidebar">
      <aside className="panel mb-guide" aria-label="How to build instructions">
        <details className="mb-guide-details">
          <summary>How to build</summary>
          <ol><li>Drag an element from the table into the workspace, or tap it to add it near the center.</li><li>Drag one atom onto another to connect them, or drag an open node to another atom. Repeat a node connection for a double or triple covalent bond. Ionic connections use charge balance instead of bond order.</li><li>Select an atom to remove it or its whole model. Select a bond and use Unbond to remove that connection while keeping both atoms.</li></ol>
          <div className="mb-legend"><span className="mb-legend-line" /> Covalent bond</div>
          <div className="mb-legend"><span className="mb-legend-line mb-legend-line--ionic" /> Ionic connection with charge markers</div>
          <p>Ionic formulas give the simplest ratio of ions in a crystal. Where an ionic connection is available, drag another ion onto the model to extend this teaching diagram.</p>
        </details>
      </aside>
      <aside className="panel mb-selection" aria-label="Selection">
        <h2 className="h5">Selection</h2>
        {!selectedAtom && <p>Select an atom to reveal all possible connections in the Elements table.</p>}
        {selectedAtom ? <div className={`mb-element mb-element--selected ${isMetal(selectedAtom.symbol) ? 'mb-element--metal' : ''}`} title={selectedAtom.symbol === 'Tc' ? 'Technetium has no standard atomic weight' : undefined}>
          <ElementTileContent item={element(selectedAtom.symbol)} />
        </div> : selectedBond ? <>
          <p>{selectedBond.kind === 'ionic' ? 'Ionic connection' : `${selectedBond.order === 1 ? 'Single' : selectedBond.order === 2 ? 'Double' : 'Triple'} covalent bond`}</p>
        </> : <p>No atom or bond selected.</p>}
        {selectedAtom && <p className="mb-compatibility-note">{selectedIsIon ? selectedIonCanExtend ? 'This ion has no covalent bond nodes. Drag another compatible atom onto it to extend the ionic diagram.' : 'This ion has no available connections in this builder.' : hasOpenBond ? 'Highlighted elements can bond with this atom in this builder.' : 'This atom has no open bond positions in this builder.'}</p>}
      </aside>
      </div>

      <div className="mb-main">
      <aside className="panel mb-palette" aria-label="Element palette">
        <div className="mb-table-scroll">
        <div className="mb-elements">
          {ELEMENTS.map(item => {
            const compatible = compatibleSymbols.has(item.symbol)
            return <button key={item.symbol} type="button" className={`mb-element ${isMetal(item.symbol) ? 'mb-element--metal' : ''} ${compatible ? 'mb-element--compatible' : ''}`} style={{ gridColumn: TABLE_COLUMNS[item.atomicNumber - 1], gridRow: item.atomicNumber <= 2 ? 1 : item.atomicNumber <= 10 ? 2 : item.atomicNumber <= 18 ? 3 : item.atomicNumber <= 36 ? 4 : 5 }} draggable onDragStart={event => event.dataTransfer.setData('text/element', item.symbol)} onClick={() => addAtom(item.symbol)} title={`Add ${item.name}, atomic number ${item.atomicNumber}${item.atomicMass === '—' ? ', no standard atomic weight' : `, atomic weight ${item.atomicMass}`}${compatible ? '; can bond with selected atom in this builder' : ''}`} aria-label={`Add ${item.name}, atomic number ${item.atomicNumber}${compatible ? ', can bond with selected atom in this builder' : ''}`}>
              <span className="mb-element-number">{item.atomicNumber}</span>
              <strong className="mb-element-symbol">{item.symbol}</strong>
            </button>
          })}
        </div>
        </div>
      </aside>

      <section className="panel mb-workspace-panel" aria-label="Molecule workspace">
        <div className="mb-panel-heading mb-workspace-top">
          <div><h2 className="h5">Workspace</h2><p className="muted">Drag an atom to move its model. Select a bond to unbond its atoms.</p></div>
          <div className="mb-actions">
            {selectedBond ? <button type="button" className="btn btn--outline btn--sm" onClick={unbond}>Unbond</button> : <>
              <button type="button" className="btn btn--outline btn--sm" disabled={!selectedAtom} onClick={removeAtom}>Remove atom</button>
              <button type="button" className="btn btn--outline btn--sm" disabled={!selectedAtom} onClick={removeSelectedMolecule}>Remove molecule</button>
            </>}
            <button type="button" className="btn btn--ghost btn--sm" disabled={!workspace.atoms.length} onClick={() => { if (window.confirm('Clear every model from this workspace?')) { setWorkspace({ atoms: [], bonds: [] }); setSelected(null); setNotice('Workspace cleared.') } }}>Clear all</button>
          </div>
        </div>
        <svg ref={svgRef} className="mb-canvas" viewBox="0 0 1000 600" role="img" aria-label="Interactive molecule workspace" onDragOver={event => event.preventDefault()} onDrop={onDrop} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onPointerDown={() => setSelected(null)}>
          <defs><pattern id="mb-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="#e8e8e8" strokeWidth="1" /></pattern></defs>
          <rect width="1000" height="600" fill="url(#mb-grid)" />
          {!workspace.atoms.length && <g className="mb-empty"><text x="500" y="275" textAnchor="middle">Your workspace starts here</text><text x="500" y="308" textAnchor="middle">Add an element to begin building.</text></g>}
          {workspace.bonds.map(bond => {
            const a = workspace.atoms.find(atom => atom.id === bond.a)!, b = workspace.atoms.find(atom => atom.id === bond.b)!
            return <g key={bond.id} onPointerDown={event => { event.stopPropagation(); setSelected({ type: 'bond', id: bond.id }) }} className={`mb-bond ${bond.kind === 'ionic' ? 'mb-bond--ionic' : ''} ${selected?.id === bond.id ? 'is-selected' : ''}`}>
              {bondLines(a, b, bond).map((line, index) => <line key={index} {...line} />)}
              <line className="mb-bond-hit" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
              {bond.kind === 'ionic' && <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 12} textAnchor="middle">ionic</text>}
            </g>
          })}
          {groups.map(group => {
            const center = group.reduce((sum, atom) => sum + atom.x, 0) / group.length
            const bottom = Math.max(...group.map(atom => atom.y)) + 78
            const recognized = knownCompound(group, workspace.bonds)
            const charge = ionicGroupCharge(group, workspace.bonds)
            const canExtend = canExtendIonicGroup(group, workspace.bonds)
            const ionicUnit = ionicFormulaUnit(group, workspace.bonds)
            const label = ionicUnit ?? recognized?.formula ?? formula(group, workspace.bonds)
            const name = recognized?.name ?? (ionicUnit && CATALOG.find(entry => entry.formula === ionicUnit && entry.bonds.every(bond => bond.kind === 'ionic'))?.name)
            return <g key={group[0].id} className="mb-model-label"><text x={center} y={Math.min(585, bottom)} textAnchor="middle">{label}{name ? ` · ${name}` : ''}</text>{charge !== null && (charge !== 0 || canExtend) && <text className="mb-model-detail" x={center} y={Math.min(598, bottom + 21)} textAnchor="middle">{charge === 0 ? 'Formula unit complete · Drag on ions to extend' : `Net charge ${charge > 0 ? '+' : '−'}${Math.abs(charge)} · add ions to balance`}</text>}</g>
          })}
          {workspace.atoms.map(atom => {
            const info = element(atom.symbol), open = Math.max(0, info.capacity - usedCapacity(atom.id, workspace.bonds))
            const charge = ionicCharge(atom, workspace.bonds)
            const isIon = workspace.bonds.some(bond => bond.kind === 'ionic' && (bond.a === atom.id || bond.b === atom.id))
            return <g key={atom.id} className={`mb-atom ${selected?.id === atom.id ? 'is-selected' : ''}`} onPointerDown={event => beginMove(event, atom)}>
              <circle className={`mb-atom-body ${isMetal(atom.symbol) ? 'mb-atom-body--metal' : ''}`} cx={atom.x} cy={atom.y} r="30" />
              <text className="mb-atom-symbol" x={atom.x} y={atom.y + 7} textAnchor="middle">{atom.symbol}</text>
              <text className="mb-atom-name" x={atom.x} y={atom.y + 51} textAnchor="middle">{info.name}</text>
              {info.charge && isMetal(atom.symbol) && <text className="mb-charge" x={atom.x + 22} y={atom.y - 19}>+{info.charge}</text>}
              {charge !== null && charge < 0 && <text className="mb-charge" x={atom.x + 22} y={atom.y - 19}>−{Math.abs(charge)}</text>}
              {!isIon && Array.from({ length: open }, (_, index) => { const pos = endpoint(atom, index); return <g key={index} className="mb-node"><line x1={atom.x + (pos.x - atom.x) * .79} y1={atom.y + (pos.y - atom.y) * .79} x2={pos.x} y2={pos.y} /><circle cx={pos.x} cy={pos.y} r="10" onPointerDown={event => beginBond(event, atom)} /></g> })}
            </g>
          })}
          {gesture?.type === 'bond' && (() => { const atom = workspace.atoms.find(item => item.id === gesture.from)!; return <line className="mb-drag-line" x1={atom.x} y1={atom.y} x2={gesture.x} y2={gesture.y} /> })()}
        </svg>
        <div className="mb-status" role="status">{notice}</div>
      </section>
      </div>
    </div>
  </main>
}
