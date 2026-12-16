import { describe, expect, it } from 'vitest'
import { CATALOG, matchCatalog } from './catalog'
import { BOND_SPACING, ELEMENTS, canExtendIonicGroup, components, connect, connectOverlappingAtoms, connectionKind, element, formula, ionicCharge, ionicFormulaUnit, ionicGroupCharge, knownCompound, knownName, removeMolecule, restoreWorkspace, usedCapacity, type Atom, type Workspace } from './model'

const atom = (id: string, symbol: string): Atom => ({ id, symbol, x: 100, y: 100 })
const empty = (atoms: Atom[]): Workspace => ({ atoms, bonds: [] })

describe('molecule builder chemistry boundaries', () => {
  it('bonds overlapping atoms at the normal spacing and skips unsupported overlaps', () => {
    const workspace: Workspace = { atoms: [
      { id: 'h', symbol: 'H', x: 300, y: 300 },
      { id: 'he', symbol: 'He', x: 301, y: 300 },
      { id: 'o', symbol: 'O', x: 320, y: 300 },
    ], bonds: [] }
    const result = connectOverlappingAtoms(workspace, new Set(['h']), 60)
    expect(result?.workspace.bonds).toMatchObject([{ a: 'h', b: 'o', kind: 'covalent' }])
    const h = result!.workspace.atoms.find(atom => atom.id === 'h')!
    const o = result!.workspace.atoms.find(atom => atom.id === 'o')!
    expect(Math.hypot(h.x - o.x, h.y - o.y)).toBeGreaterThanOrEqual(BOND_SPACING - 0.01)
    expect(connectOverlappingAtoms(workspace, new Set(['h']), 10)?.workspace).toBe(workspace)
    expect(connectOverlappingAtoms(workspace, new Set(['h']), 0)).toBeNull()
  })

  it('supports the complete fourth row and restores its atoms', () => {
    expect(ELEMENTS.slice(0, 36).map(item => item.atomicNumber)).toEqual(Array.from({ length: 36 }, (_, index) => index + 1))
    expect(ELEMENTS.every(item => item.atomicMass.length > 0)).toBe(true)
    const atoms = [atom('fe', 'Fe'), atom('br1', 'Br'), atom('br2', 'Br'), atom('kr', 'Kr')]
    expect(restoreWorkspace(JSON.stringify(empty(atoms))).atoms).toEqual(atoms)
    const first = connect(empty(atoms), 'fe', 'br1').workspace
    const second = connect(first, 'fe', 'br2').workspace
    expect(second.bonds.map(bond => bond.kind)).toEqual(['ionic', 'ionic'])
    expect(formula(atoms.slice(0, 3))).toBe('FeBr₂')
    expect(connect(second, 'kr', 'br1').workspace).toBe(second)
  })

  it('supports the fifth row while keeping xenon unbonded', () => {
    expect(ELEMENTS.map(item => item.atomicNumber)).toEqual(Array.from({ length: 54 }, (_, index) => index + 1))
    expect(element('Tc').atomicMass).toBe('—')
    const atoms = [atom('rb', 'Rb'), atom('i', 'I'), atom('xe', 'Xe')]
    expect(restoreWorkspace(JSON.stringify(empty(atoms))).atoms).toEqual(atoms)
    const bonded = connect(empty(atoms), 'rb', 'i').workspace
    expect(bonded.bonds[0].kind).toBe('ionic')
    expect(connect(bonded, 'xe', 'i').workspace).toBe(bonded)
  })

  it('recognizes connected water, but does not name an incomplete structure', () => {
    const atoms = [atom('o', 'O'), atom('h1', 'H'), atom('h2', 'H')]
    const first = connect(empty(atoms), 'o', 'h1').workspace
    expect(knownName(atoms, first.bonds)).toBeNull()
    const finished = connect(first, 'o', 'h2').workspace
    expect(formula(atoms)).toBe('H₂O')
    expect(knownName(atoms, finished.bonds)).toBe('Water')
    expect(connect(finished, 'o', 'h1').workspace).toBe(finished)
  })

  it('distinguishes ionic connections and names a neutral formula unit', () => {
    const atoms = [atom('ca', 'Ca'), atom('cl1', 'Cl'), atom('cl2', 'Cl')]
    const first = connect(empty(atoms), 'ca', 'cl1').workspace
    expect(first.bonds[0].kind).toBe('ionic')
    const finished = connect(first, 'ca', 'cl2').workspace
    expect(formula(atoms)).toBe('CaCl₂')
    expect(knownName(atoms, finished.bonds)).toBe('Calcium chloride')
    expect(connect(finished, 'cl1', 'cl2').workspace).toBe(finished)
  })

  it('shows charge balance for an ionic formula unit and an unfinished group', () => {
    const atoms = [atom('be', 'Be'), atom('o', 'O'), atom('cl', 'Cl')]
    const first = connect(empty(atoms), 'be', 'o').workspace
    expect(ionicGroupCharge(atoms.slice(0, 2), first.bonds)).toBe(0)
    expect(ionicFormulaUnit(atoms.slice(0, 2), first.bonds)).toBe('BeO')
    expect(canExtendIonicGroup(atoms.slice(0, 2), first.bonds)).toBe(true)
    const extra = connect(first, 'be', 'cl').workspace
    expect(ionicGroupCharge(atoms, extra.bonds)).toBe(-1)
    expect(ionicFormulaUnit(atoms, extra.bonds)).toBeNull()
    const repeated = [atom('be1', 'Be'), atom('be2', 'Be'), atom('o1', 'O'), atom('o2', 'O')]
    const cluster: Workspace = { atoms: repeated, bonds: [
      { id: 'a', a: 'be1', b: 'o1', kind: 'ionic', order: 1 },
      { id: 'b', a: 'be2', b: 'o2', kind: 'ionic', order: 1 },
      { id: 'c', a: 'be1', b: 'o2', kind: 'ionic', order: 1 },
    ] }
    expect(ionicFormulaUnit(cluster.atoms, cluster.bonds)).toBe('BeO')
    const saltAtoms = [atom('mg', 'Mg'), atom('cl1', 'Cl'), atom('cl2', 'Cl')]
    const salt = connect(connect(empty(saltAtoms), 'mg', 'cl1').workspace, 'mg', 'cl2').workspace
    expect(ionicGroupCharge(saltAtoms, salt.bonds)).toBe(0)
    expect(canExtendIonicGroup(saltAtoms, salt.bonds)).toBe(false)
  })

  it('keeps separate models separate and rejects noble gas bonds', () => {
    const atoms = [atom('he', 'He'), atom('h1', 'H'), atom('h2', 'H')]
    const initial = empty(atoms)
    expect(connect(initial, 'he', 'h1').workspace).toBe(initial)
    const joined = connect(initial, 'h1', 'h2').workspace
    expect(components(joined).map(group => group.length).sort()).toEqual([1, 2])
  })

  it('moves the new atom beside the larger structure regardless of bond direction', () => {
    const initial: Workspace = {
      atoms: [
        { id: 'a', symbol: 'C', x: 100, y: 200 },
        { id: 'b', symbol: 'O', x: 620, y: 200 },
        { id: 'c', symbol: 'H', x: 700, y: 200 },
        { id: 'other', symbol: 'He', x: 800, y: 450 },
      ],
      bonds: [{ id: 'old', a: 'b', b: 'c', kind: 'covalent', order: 1 }],
    }
    const joined = connect(initial, 'a', 'b').workspace
    const [a, b, c, other] = joined.atoms
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(BOND_SPACING)
    expect(a).not.toEqual(initial.atoms[0])
    expect(b).toEqual(initial.atoms[1])
    expect(c).toEqual(initial.atoms[2])
    expect(other).toEqual(initial.atoms[3])
    const reversed = connect(initial, 'b', 'a').workspace
    expect(reversed.atoms[0]).toEqual(a)
    expect(reversed.atoms.slice(1)).toEqual(initial.atoms.slice(1))
    const upgraded = connect(joined, 'a', 'b').workspace
    expect(upgraded.atoms).toEqual(joined.atoms)
  })

  it('discards malformed saved workspaces', () => {
    expect(restoreWorkspace('{')).toEqual({ atoms: [], bonds: [] })
    const saved = JSON.stringify({ atoms: [atom('h', 'H')], bonds: [{ id: 'x', a: 'h', b: 'missing', kind: 'covalent', order: 1 }] })
    expect(restoreWorkspace(saved)).toEqual({ atoms: [atom('h', 'H')], bonds: [] })
  })

  it('recognizes aluminum hydroxide only after all three hydroxide groups are attached', () => {
    const atoms = [atom('al', 'Al'), ...Array.from({ length: 3 }, (_, i) => [atom(`o${i}`, 'O'), atom(`h${i}`, 'H')]).flat()]
    let workspace = empty(atoms)
    for (let i = 0; i < 3; i++) workspace = connect(workspace, `o${i}`, `h${i}`).workspace
    for (let i = 0; i < 2; i++) workspace = connect(workspace, 'al', `o${i}`).workspace
    expect(knownName(atoms, workspace.bonds)).toBeNull()
    expect(formula(atoms.slice(0, 5), workspace.bonds)).toBe('Al(OH)₂')
    workspace = connect(workspace, 'al', 'o2').workspace
    expect(knownCompound(atoms, workspace.bonds)).toMatchObject({ name: 'Aluminum hydroxide', formula: 'Al(OH)₃' })
    expect(formula(atoms, workspace.bonds)).toBe('Al(OH)₃')
    expect(ionicCharge(atoms[1], workspace.bonds)).toBe(-1)
  })

  it('formats one connected hydroxide group without grouping water or an unbonded H and O', () => {
    const atoms = [atom('na', 'Na'), atom('o', 'O'), atom('h', 'H')]
    const joined = connect(connect(empty(atoms), 'o', 'h').workspace, 'na', 'o').workspace
    expect(formula(atoms, joined.bonds)).toBe('NaOH')
    expect(formula(atoms, [])).toBe('NaHO')
    const water = [atom('o', 'O'), atom('h1', 'H'), atom('h2', 'H')]
    const bondedWater = connect(connect(empty(water), 'o', 'h1').workspace, 'o', 'h2').workspace
    expect(formula(water, bondedWater.bonds)).toBe('H₂O')
  })

  it('groups only −1 oxygens singly bonded to hydrogen', () => {
    const atoms = [atom('mn', 'Mn'), atom('o1', 'O'), atom('h1', 'H'), atom('o2', 'O'), atom('h2', 'H')]
    let workspace = empty(atoms)
    for (const [a, b] of [['o1', 'h1'], ['o2', 'h2'], ['mn', 'o1'], ['mn', 'o2']]) {
      workspace = connect(workspace, a, b).workspace
    }
    expect(formula(atoms, workspace.bonds)).toBe('Mn(OH)₂')
    expect(ionicCharge(atoms[1], workspace.bonds)).toBe(-1)
    const ruthenium = [atom('ru', 'Ru'), ...Array.from({ length: 3 }, (_, i) => [atom(`ro${i}`, 'O'), atom(`rh${i}`, 'H')]).flat()]
    let rutheniumWorkspace = empty(ruthenium)
    for (let i = 0; i < 3; i++) {
      rutheniumWorkspace = connect(rutheniumWorkspace, `ro${i}`, `rh${i}`).workspace
      rutheniumWorkspace = connect(rutheniumWorkspace, 'ru', `ro${i}`).workspace
    }
    expect(formula(ruthenium, rutheniumWorkspace.bonds)).toBe('Ru(OH)₃')
    const zinc = [atom('zn', 'Zn'), ...Array.from({ length: 2 }, (_, i) => [atom(`zo${i}`, 'O'), atom(`zh${i}`, 'H')]).flat()]
    let zincWorkspace = empty(zinc)
    for (let i = 0; i < 2; i++) {
      zincWorkspace = connect(zincWorkspace, `zo${i}`, `zh${i}`).workspace
      zincWorkspace = connect(zincWorkspace, 'zn', `zo${i}`).workspace
    }
    expect(formula(zinc, zincWorkspace.bonds)).toBe('Zn(OH)₂')
    const peroxide = [atom('p1', 'O'), atom('p2', 'O'), atom('ph1', 'H'), atom('ph2', 'H')]
    const peroxideBonds = [['p1', 'p2'], ['p1', 'ph1'], ['p2', 'ph2']].reduce(
      (current, [a, b]) => connect(current, a, b).workspace, empty(peroxide),
    )
    expect(formula(peroxide, peroxideBonds.bonds)).toBe('H₂O₂')
    const neutralOH = [atom('c', 'C'), atom('co', 'O'), atom('ch', 'H')]
    const neutralBonds = connect(connect(empty(neutralOH), 'c', 'co').workspace, 'co', 'ch').workspace.bonds
    expect(ionicCharge(neutralOH[1], neutralBonds)).toBeNull()
    expect(formula(neutralOH, neutralBonds)).toBe('CHO')
  })

  it('matches every catalog structure without exceeding the teaching model capacities', () => {
    expect(CATALOG.length).toBeGreaterThanOrEqual(100)
    expect(new Set(CATALOG.map(item => item.name)).size).toBe(CATALOG.length)
    for (const item of CATALOG) {
      const atoms = item.symbols.map((symbol, index) => atom(String(index), symbol))
      const bonds = item.bonds.map((bond, index) => ({ id: String(index), a: String(bond.a), b: String(bond.b), kind: bond.kind, order: bond.order }))
      expect(components({ atoms, bonds }), item.name).toHaveLength(1)
      expect(matchCatalog(atoms, bonds)?.name, item.name).toBe(item.name)
      for (const current of atoms) expect(usedCapacity(current.id, bonds), item.name).toBeLessThanOrEqual(element(current.symbol).capacity)
      for (const bond of item.bonds) expect(connectionKind(atoms[bond.a], atoms[bond.b]), item.name).toBe(bond.kind)
    }
  })

  it('distinguishes the two structures with formula C₂H₆O', () => {
    const isomers = CATALOG.filter(item => item.name === 'Ethanol' || item.name === 'Dimethyl ether')
    expect(isomers).toHaveLength(2)
    for (const item of isomers) {
      const atoms = item.symbols.map((symbol, index) => atom(String(index), symbol))
      const bonds = item.bonds.map((bond, index) => ({ id: String(index), a: String(bond.a), b: String(bond.b), kind: bond.kind, order: bond.order }))
      expect(matchCatalog(atoms, bonds)?.name).toBe(item.name)
    }
  })

  it('removes just the selected connected model and all of its bonds', () => {
    const workspace: Workspace = {
      atoms: [atom('o', 'O'), atom('h1', 'H'), atom('h2', 'H'), atom('na', 'Na'), atom('cl', 'Cl')],
      bonds: [
        { id: 'w1', a: 'o', b: 'h1', kind: 'covalent', order: 1 },
        { id: 'w2', a: 'o', b: 'h2', kind: 'covalent', order: 1 },
        { id: 'salt', a: 'na', b: 'cl', kind: 'ionic', order: 1 },
      ],
    }
    const remaining = removeMolecule(workspace, 'h1')
    expect(remaining.atoms.map(item => item.id)).toEqual(['na', 'cl'])
    expect(remaining.bonds.map(item => item.id)).toEqual(['salt'])
    expect(removeMolecule(remaining, 'missing')).toBe(remaining)
  })
})
