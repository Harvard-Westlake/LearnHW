import { matchCatalog } from './catalog'

export type Element = { atomicNumber: number; atomicMass: string; symbol: string; name: string; capacity: number; charge?: number }
export type Atom = { id: string; symbol: string; x: number; y: number }
export type Bond = { id: string; a: string; b: string; order: number; kind: 'covalent' | 'ionic' }
export type Workspace = { atoms: Atom[]; bonds: Bond[] }
export const BOND_SPACING = 108

// This teaching model supports common neutral covalent patterns and simple ions.
// Period-four and period-five transition metals use one representative oxidation state each;
// the fixed node count does not describe their full range of chemistry.
// Display masses are CIAAW's 2024 abridged standard atomic weights (without uncertainties):
// https://www.ciaaw.org/abridged-atomic-weights.htm
// Technetium has no standard atomic weight, so its display uses a dash.
export const ELEMENTS: Element[] = [
  { atomicNumber: 1, atomicMass: '1.0080', symbol: 'H', name: 'Hydrogen', capacity: 1 },
  { atomicNumber: 2, atomicMass: '4.0026', symbol: 'He', name: 'Helium', capacity: 0 },
  { atomicNumber: 3, atomicMass: '6.94', symbol: 'Li', name: 'Lithium', capacity: 1, charge: 1 },
  { atomicNumber: 4, atomicMass: '9.0122', symbol: 'Be', name: 'Beryllium', capacity: 2, charge: 2 },
  { atomicNumber: 5, atomicMass: '10.81', symbol: 'B', name: 'Boron', capacity: 3 },
  { atomicNumber: 6, atomicMass: '12.011', symbol: 'C', name: 'Carbon', capacity: 4 },
  { atomicNumber: 7, atomicMass: '14.007', symbol: 'N', name: 'Nitrogen', capacity: 3, charge: -3 },
  { atomicNumber: 8, atomicMass: '15.999', symbol: 'O', name: 'Oxygen', capacity: 2, charge: -2 },
  { atomicNumber: 9, atomicMass: '18.998', symbol: 'F', name: 'Fluorine', capacity: 1, charge: -1 },
  { atomicNumber: 10, atomicMass: '20.180', symbol: 'Ne', name: 'Neon', capacity: 0 },
  { atomicNumber: 11, atomicMass: '22.990', symbol: 'Na', name: 'Sodium', capacity: 1, charge: 1 },
  { atomicNumber: 12, atomicMass: '24.305', symbol: 'Mg', name: 'Magnesium', capacity: 2, charge: 2 },
  { atomicNumber: 13, atomicMass: '26.982', symbol: 'Al', name: 'Aluminum', capacity: 3, charge: 3 },
  { atomicNumber: 14, atomicMass: '28.085', symbol: 'Si', name: 'Silicon', capacity: 4 },
  { atomicNumber: 15, atomicMass: '30.974', symbol: 'P', name: 'Phosphorus', capacity: 3, charge: -3 },
  { atomicNumber: 16, atomicMass: '32.06', symbol: 'S', name: 'Sulfur', capacity: 2, charge: -2 },
  { atomicNumber: 17, atomicMass: '35.45', symbol: 'Cl', name: 'Chlorine', capacity: 1, charge: -1 },
  { atomicNumber: 18, atomicMass: '39.95', symbol: 'Ar', name: 'Argon', capacity: 0 },
  { atomicNumber: 19, atomicMass: '39.098', symbol: 'K', name: 'Potassium', capacity: 1, charge: 1 },
  { atomicNumber: 20, atomicMass: '40.078', symbol: 'Ca', name: 'Calcium', capacity: 2, charge: 2 },
  { atomicNumber: 21, atomicMass: '44.956', symbol: 'Sc', name: 'Scandium', capacity: 3, charge: 3 },
  { atomicNumber: 22, atomicMass: '47.867', symbol: 'Ti', name: 'Titanium', capacity: 4, charge: 4 },
  { atomicNumber: 23, atomicMass: '50.942', symbol: 'V', name: 'Vanadium', capacity: 5, charge: 5 },
  { atomicNumber: 24, atomicMass: '51.996', symbol: 'Cr', name: 'Chromium', capacity: 3, charge: 3 },
  { atomicNumber: 25, atomicMass: '54.938', symbol: 'Mn', name: 'Manganese', capacity: 2, charge: 2 },
  { atomicNumber: 26, atomicMass: '55.845', symbol: 'Fe', name: 'Iron', capacity: 2, charge: 2 },
  { atomicNumber: 27, atomicMass: '58.933', symbol: 'Co', name: 'Cobalt', capacity: 2, charge: 2 },
  { atomicNumber: 28, atomicMass: '58.693', symbol: 'Ni', name: 'Nickel', capacity: 2, charge: 2 },
  { atomicNumber: 29, atomicMass: '63.546', symbol: 'Cu', name: 'Copper', capacity: 2, charge: 2 },
  { atomicNumber: 30, atomicMass: '65.38', symbol: 'Zn', name: 'Zinc', capacity: 2, charge: 2 },
  { atomicNumber: 31, atomicMass: '69.723', symbol: 'Ga', name: 'Gallium', capacity: 3, charge: 3 },
  { atomicNumber: 32, atomicMass: '72.630', symbol: 'Ge', name: 'Germanium', capacity: 4 },
  { atomicNumber: 33, atomicMass: '74.922', symbol: 'As', name: 'Arsenic', capacity: 3, charge: -3 },
  { atomicNumber: 34, atomicMass: '78.971', symbol: 'Se', name: 'Selenium', capacity: 2, charge: -2 },
  { atomicNumber: 35, atomicMass: '79.904', symbol: 'Br', name: 'Bromine', capacity: 1, charge: -1 },
  { atomicNumber: 36, atomicMass: '83.798', symbol: 'Kr', name: 'Krypton', capacity: 0 },
  { atomicNumber: 37, atomicMass: '85.468', symbol: 'Rb', name: 'Rubidium', capacity: 1, charge: 1 },
  { atomicNumber: 38, atomicMass: '87.62', symbol: 'Sr', name: 'Strontium', capacity: 2, charge: 2 },
  { atomicNumber: 39, atomicMass: '88.906', symbol: 'Y', name: 'Yttrium', capacity: 3, charge: 3 },
  { atomicNumber: 40, atomicMass: '91.222', symbol: 'Zr', name: 'Zirconium', capacity: 4, charge: 4 },
  { atomicNumber: 41, atomicMass: '92.906', symbol: 'Nb', name: 'Niobium', capacity: 5, charge: 5 },
  { atomicNumber: 42, atomicMass: '95.95', symbol: 'Mo', name: 'Molybdenum', capacity: 6, charge: 6 },
  { atomicNumber: 43, atomicMass: '—', symbol: 'Tc', name: 'Technetium', capacity: 7, charge: 7 },
  { atomicNumber: 44, atomicMass: '101.07', symbol: 'Ru', name: 'Ruthenium', capacity: 3, charge: 3 },
  { atomicNumber: 45, atomicMass: '102.91', symbol: 'Rh', name: 'Rhodium', capacity: 3, charge: 3 },
  { atomicNumber: 46, atomicMass: '106.42', symbol: 'Pd', name: 'Palladium', capacity: 2, charge: 2 },
  { atomicNumber: 47, atomicMass: '107.87', symbol: 'Ag', name: 'Silver', capacity: 1, charge: 1 },
  { atomicNumber: 48, atomicMass: '112.41', symbol: 'Cd', name: 'Cadmium', capacity: 2, charge: 2 },
  { atomicNumber: 49, atomicMass: '114.82', symbol: 'In', name: 'Indium', capacity: 3, charge: 3 },
  { atomicNumber: 50, atomicMass: '118.71', symbol: 'Sn', name: 'Tin', capacity: 4, charge: 4 },
  { atomicNumber: 51, atomicMass: '121.76', symbol: 'Sb', name: 'Antimony', capacity: 3, charge: -3 },
  { atomicNumber: 52, atomicMass: '127.60', symbol: 'Te', name: 'Tellurium', capacity: 2, charge: -2 },
  { atomicNumber: 53, atomicMass: '126.90', symbol: 'I', name: 'Iodine', capacity: 1, charge: -1 },
  { atomicNumber: 54, atomicMass: '131.29', symbol: 'Xe', name: 'Xenon', capacity: 0 },
]

export const element = (symbol: string) => ELEMENTS.find(item => item.symbol === symbol)!
export const isMetal = (symbol: string) => (element(symbol).charge ?? 0) > 0
export const usedCapacity = (atomId: string, bonds: Bond[]) => bonds.reduce(
  (sum, bond) => sum + (bond.a === atomId || bond.b === atomId ? bond.kind === 'ionic' ? 1 : bond.order : 0), 0,
)

// Ionic connectors are schematic neighbors, not shared electron pairs. A
// completed formula unit can still be extended by dragging in more ions.
export function ionicGroupCharge(atoms: Atom[], bonds: Bond[]): number | null {
  if (!bonds.some(bond => bond.kind === 'ionic' && atoms.some(atom => atom.id === bond.a || atom.id === bond.b))) return null
  return atoms.reduce((total, atom) => {
    if (isMetal(atom.symbol)) return total + (element(atom.symbol).charge ?? 0)
    return total + (ionicCharge(atom, bonds) ?? 0)
  }, 0)
}

export function canExtendIonicGroup(atoms: Atom[], bonds: Bond[]): boolean {
  return atoms.some(atom =>
    bonds.some(bond => bond.kind === 'ionic' && (bond.a === atom.id || bond.b === atom.id))
    && usedCapacity(atom.id, bonds) < element(atom.symbol).capacity
    && ELEMENTS.some(candidate => connectionKind(atom, candidate) === 'ionic'),
  )
}

export function ionicFormulaUnit(atoms: Atom[], bonds: Bond[]): string | null {
  const ids = new Set(atoms.map(atom => atom.id))
  const internal = bonds.filter(bond => ids.has(bond.a) && ids.has(bond.b))
  if (!internal.length || internal.some(bond => bond.kind !== 'ionic') || ionicGroupCharge(atoms, internal) !== 0) return null
  const counts = new Map<string, number>()
  atoms.forEach(atom => counts.set(atom.symbol, (counts.get(atom.symbol) ?? 0) + 1))
  const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a
  const divisor = [...counts.values()].reduce(gcd)
  const taken = new Map<string, number>()
  const reduced = atoms.filter(atom => {
    const current = taken.get(atom.symbol) ?? 0
    taken.set(atom.symbol, current + 1)
    return current < counts.get(atom.symbol)! / divisor
  })
  return formula(reduced)
}

export function connectionKind(a: Pick<Atom, 'symbol'>, b: Pick<Atom, 'symbol'>): Bond['kind'] | null {
  const ea = element(a.symbol), eb = element(b.symbol)
  if (!ea.capacity || !eb.capacity) return null
  if (isMetal(a.symbol) && (eb.charge ?? 0) < 0) return 'ionic'
  if (isMetal(b.symbol) && (ea.charge ?? 0) < 0) return 'ionic'
  if (isMetal(a.symbol) || isMetal(b.symbol)) return null
  return 'covalent'
}

export function connect(workspace: Workspace, aId: string, bId: string): { workspace: Workspace; message: string } {
  const a = workspace.atoms.find(atom => atom.id === aId)
  const b = workspace.atoms.find(atom => atom.id === bId)
  if (!a || !b || aId === bId) return { workspace, message: 'Choose two different atoms.' }
  const kind = connectionKind(a, b)
  if (!kind) return { workspace, message: 'Those atoms do not make a supported bond in this teaching model.' }
  if (usedCapacity(aId, workspace.bonds) >= element(a.symbol).capacity || usedCapacity(bId, workspace.bonds) >= element(b.symbol).capacity) {
    return { workspace, message: 'One of those atoms has no open bond positions.' }
  }
  const existing = workspace.bonds.find(bond => [bond.a, bond.b].includes(aId) && [bond.a, bond.b].includes(bId))
  if (existing && kind === 'ionic') return { workspace, message: 'This ionic connection is already shown.' }
  if (existing && existing.order >= 3) return { workspace, message: 'Triple bonds are the highest order shown here.' }
  if (existing) return {
    workspace: { ...workspace, bonds: workspace.bonds.map(bond => bond.id === existing.id ? { ...bond, order: bond.order + 1 } : bond) },
    message: `Bond increased to ${existing.order + 1}.`,
  }
  const arranged = arrangeNewBond(workspace, aId, bId)
  return {
    workspace: { ...arranged, bonds: [...arranged.bonds, { id: crypto.randomUUID(), a: aId, b: bId, kind, order: 1 }] },
    message: kind === 'ionic' ? 'Ionic connection added. Dashed line and charges show electron transfer.' : 'Covalent bond added.',
  }
}

// A dragged model can overlap several atoms. Try the closest pair first, but
// continue to another overlapping pair if the closest cannot form a bond.
export function connectOverlappingAtoms(workspace: Workspace, movingIds: Set<string>, maxDistance: number): ReturnType<typeof connect> | null {
  const pairs = workspace.atoms.filter(atom => movingIds.has(atom.id)).flatMap(moving =>
    workspace.atoms.filter(atom => !movingIds.has(atom.id)).map(stationary => ({
      moving, stationary, distance: Math.hypot(moving.x - stationary.x, moving.y - stationary.y),
    })),
  ).filter(pair => pair.distance <= maxDistance).sort((a, b) => a.distance - b.distance)
  let rejected: ReturnType<typeof connect> | null = null
  for (const pair of pairs) {
    const result = connect(workspace, pair.moving.id, pair.stationary.id)
    if (result.workspace !== workspace) return result
    rejected ??= result
  }
  return rejected
}

// Move the smaller model toward the larger one. This keeps an established
// structure in place when a newly added atom starts the connection gesture.
// Existing bonds within one model never rearrange it.
export function arrangeNewBond(workspace: Workspace, aId: string, bId: string): Workspace {
  const source = workspace.atoms.find(atom => atom.id === aId)
  const target = workspace.atoms.find(atom => atom.id === bId)
  if (!source || !target) return workspace
  const groups = components(workspace)
  const sourceGroup = groups.find(group => group.some(atom => atom.id === aId)) ?? [source]
  const targetGroup = groups.find(group => group.some(atom => atom.id === bId)) ?? [target]
  if (sourceGroup === targetGroup) return workspace
  const moveSource = sourceGroup.length < targetGroup.length
  const moving = moveSource ? sourceGroup : targetGroup
  const movingAtom = moveSource ? source : target
  const anchor = moveSource ? target : source
  const movingIds = new Set(moving.map(atom => atom.id))
  const stationary = workspace.atoms.filter(atom => !movingIds.has(atom.id))
  const angle = Math.atan2(movingAtom.y - anchor.y, movingAtom.x - anchor.x)
  const turns = [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2, 3 * Math.PI / 4, -3 * Math.PI / 4, Math.PI]
  let best = { dx: 0, dy: 0, score: Infinity }
  for (const radius of [BOND_SPACING, BOND_SPACING + 18, BOND_SPACING + 36]) {
    for (const turn of turns) {
      let dx = anchor.x + Math.cos(angle + turn) * radius - movingAtom.x
      let dy = anchor.y + Math.sin(angle + turn) * radius - movingAtom.y
      const minX = Math.min(...moving.map(atom => atom.x)), maxX = Math.max(...moving.map(atom => atom.x))
      const minY = Math.min(...moving.map(atom => atom.y)), maxY = Math.max(...moving.map(atom => atom.y))
      if (maxX - minX <= 910) dx = Math.max(45 - minX, Math.min(955 - maxX, dx))
      if (maxY - minY <= 480) dy = Math.max(45 - minY, Math.min(525 - maxY, dy))
      let score = Math.abs(turn) * 20 + (radius - BOND_SPACING) * 2
      for (const atom of moving) {
        for (const other of stationary) {
          const distance = Math.hypot(atom.x + dx - other.x, atom.y + dy - other.y)
          score += Math.max(0, 88 - distance) ** 2 * 20
        }
      }
      if (score < best.score) best = { dx, dy, score }
    }
  }
  return { ...workspace, atoms: workspace.atoms.map(atom => movingIds.has(atom.id) ? { ...atom, x: atom.x + best.dx, y: atom.y + best.dy } : atom) }
}

export function components(workspace: Workspace): Atom[][] {
  const seen = new Set<string>()
  return workspace.atoms.flatMap(start => {
    if (seen.has(start.id)) return []
    const queue = [start.id], group: Atom[] = []
    seen.add(start.id)
    for (let i = 0; i < queue.length; i++) {
      const id = queue[i]
      const atom = workspace.atoms.find(item => item.id === id)!
      group.push(atom)
      for (const bond of workspace.bonds) {
        const next = bond.a === id ? bond.b : bond.b === id ? bond.a : null
        if (next && !seen.has(next)) { seen.add(next); queue.push(next) }
      }
    }
    return [group]
  })
}

export function removeMolecule(workspace: Workspace, atomId: string): Workspace {
  const group = components(workspace).find(atoms => atoms.some(atom => atom.id === atomId))
  if (!group) return workspace
  const removed = new Set(group.map(atom => atom.id))
  return {
    atoms: workspace.atoms.filter(atom => !removed.has(atom.id)),
    bonds: workspace.bonds.filter(bond => !removed.has(bond.a) && !removed.has(bond.b)),
  }
}

export function formula(atoms: Atom[], bonds: Bond[] = []): string {
  const counts = new Map<string, number>()
  atoms.forEach(atom => counts.set(atom.symbol, (counts.get(atom.symbol) ?? 0) + 1))
  const atomById = new Map(atoms.map(atom => [atom.id, atom]))
  // Group only an O shown as −1 that has a single covalent bond to H.
  const hydroxideOxygens = new Set<string>()
  for (const oxygen of atoms.filter(atom => atom.symbol === 'O')) {
    if (ionicCharge(oxygen, bonds) !== -1) continue
    const attached = bonds.filter(bond => bond.a === oxygen.id || bond.b === oxygen.id)
    if (attached.some(bond => bond.kind === 'covalent' && bond.order === 1
      && atomById.get(bond.a === oxygen.id ? bond.b : bond.a)?.symbol === 'H')) {
      hydroxideOxygens.add(oxygen.id)
    }
  }
  const hydroxideCount = hydroxideOxygens.size
  if (hydroxideCount) {
    counts.set('O', counts.get('O')! - hydroxideCount)
    counts.set('H', counts.get('H')! - hydroxideCount)
  }
  const symbols = [...counts.keys()]
  const metals = symbols.filter(isMetal)
  const ordered = counts.has('C')
    ? ['C', 'H', ...symbols.filter(s => s !== 'C' && s !== 'H').sort()]
    : metals.length
      ? [...metals.sort(), ...symbols.filter(s => !isMetal(s)).sort()]
      : counts.has('N') && counts.has('H') && symbols.length === 2
        ? ['N', 'H']
        : counts.has('H') ? ['H', ...symbols.filter(s => s !== 'H').sort()] : symbols.sort()
  const subscript = (count: number) => String(count).replace(/\d/g, digit => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)])
  const rest = ordered.filter(s => counts.get(s)).map(s => s + (counts.get(s)! > 1 ? subscript(counts.get(s)!) : '')).join('')
  return rest + (hydroxideCount > 1 ? `(OH)${subscript(hydroxideCount)}` : hydroxideCount ? 'OH' : '')
}

export function knownCompound(atoms: Atom[], bonds: Bond[]) { return matchCatalog(atoms, bonds) }
export function knownName(atoms: Atom[], bonds: Bond[]): string | null { return knownCompound(atoms, bonds)?.name ?? null }

export function ionicCharge(atom: Atom, bonds: Bond[]): number | null {
  const base = element(atom.symbol).charge
  if (!base || base > 0 || !bonds.some(bond => bond.kind === 'ionic' && (bond.a === atom.id || bond.b === atom.id))) return null
  const covalentUsed = bonds.reduce((sum, bond) => sum + (bond.kind === 'covalent' && (bond.a === atom.id || bond.b === atom.id) ? bond.order : 0), 0)
  return Math.min(0, base + covalentUsed)
}

export function restoreWorkspace(raw: string | null): Workspace {
  if (!raw) return { atoms: [], bonds: [] }
  try {
    const value = JSON.parse(raw) as Workspace
    if (!Array.isArray(value.atoms) || !Array.isArray(value.bonds)) throw Error()
    const atoms = value.atoms.filter(a => typeof a.id === 'string' && ELEMENTS.some(e => e.symbol === a.symbol) && Number.isFinite(a.x) && Number.isFinite(a.y)).slice(0, 100)
    const ids = new Set(atoms.map(a => a.id))
    const bonds = value.bonds.filter(b => typeof b.id === 'string' && ids.has(b.a) && ids.has(b.b) && b.a !== b.b && ['ionic', 'covalent'].includes(b.kind) && Number.isInteger(b.order) && b.order >= 1 && b.order <= 3).slice(0, 150)
    return { atoms, bonds }
  } catch { return { atoms: [], bonds: [] } }
}

