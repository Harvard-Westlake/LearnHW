import type { Atom, Bond } from './model'

type PatternBond = { a: number; b: number; kind: Bond['kind']; order: number }
export type CatalogEntry = { name: string; formula: string; symbols: string[]; bonds: PatternBond[]; signature: string }

// Each entry describes one complete connection graph. - is a single covalent
// bond, = a double bond, # a triple bond, and ~ a schematic ionic connection.
// Ionic entries are formula-unit teaching diagrams, not isolated molecules.
function entry(name: string, formula: string, symbols: string, edges: string): CatalogEntry {
  const atomSymbols = symbols.split(' ')
  const bonds = edges.split(' ').filter(Boolean).map(edge => {
    const match = edge.match(/^(\d+)([-=#~])(\d+)$/)
    if (!match) throw new Error(`Invalid catalog bond: ${edge}`)
    const [, a, type, b] = match
    return { a: Number(a), b: Number(b), kind: type === '~' ? 'ionic' as const : 'covalent' as const, order: type === '=' ? 2 : type === '#' ? 3 : 1 }
  })
  return { name, formula, symbols: atomSymbols, bonds, signature: atomSymbols.slice().sort().join(',') }
}

function hydroxide(metal: string, name: string, count: number): CatalogEntry {
  const symbols = [metal, ...Array.from({ length: count }, () => ['O', 'H']).flat()]
  const bonds = Array.from({ length: count }, (_, i) => `0~${1 + i * 2} ${1 + i * 2}-${2 + i * 2}`).join(' ')
  const formula = count === 1 ? `${metal}OH` : `${metal}(OH)${'₀₁₂₃₄₅₆₇₈₉'[count]}`
  return entry(name, formula, symbols.join(' '), bonds)
}

function salt(metal: string, nonmetal: string, name: string, metalCount: number, nonmetalCount: number): CatalogEntry {
  const symbols = [...Array(metalCount).fill(metal), ...Array(nonmetalCount).fill(nonmetal)]
  const bonds = metalCount === 2 && nonmetalCount === 3
    ? '0~2 0~3 0~4 1~2 1~3 1~4'
    : metalCount === 1
      ? Array.from({ length: nonmetalCount }, (_, i) => `0~${i + 1}`).join(' ')
      : Array.from({ length: metalCount }, (_, i) => `${i}~${metalCount}`).join(' ')
  const sub = (n: number) => n > 1 ? '₀₁₂₃₄₅₆₇₈₉'[n] : ''
  return entry(name, `${metal}${sub(metalCount)}${nonmetal}${sub(nonmetalCount)}`, symbols.join(' '), bonds)
}

// Keep this catalog deliberately finite until additional bonding states are
// modeled. Hydroxide formulas and names follow PubChem compound records.
export const CATALOG: CatalogEntry[] = [
  entry('Hydrogen gas', 'H₂', 'H H', '0-1'),
  entry('Oxygen gas', 'O₂', 'O O', '0=1'),
  entry('Nitrogen gas', 'N₂', 'N N', '0#1'),
  entry('Fluorine gas', 'F₂', 'F F', '0-1'),
  entry('Chlorine gas', 'Cl₂', 'Cl Cl', '0-1'),
  entry('Water', 'H₂O', 'O H H', '0-1 0-2'),
  entry('Hydrogen peroxide', 'H₂O₂', 'O O H H', '0-1 0-2 1-3'),
  entry('Methane', 'CH₄', 'C H H H H', '0-1 0-2 0-3 0-4'),
  entry('Ammonia', 'NH₃', 'N H H H', '0-1 0-2 0-3'),
  entry('Carbon dioxide', 'CO₂', 'C O O', '0=1 0=2'),
  entry('Hydrogen chloride', 'HCl', 'H Cl', '0-1'),
  entry('Hydrogen fluoride', 'HF', 'H F', '0-1'),
  entry('Hydrogen sulfide', 'H₂S', 'S H H', '0-1 0-2'),
  entry('Phosphine', 'PH₃', 'P H H H', '0-1 0-2 0-3'),
  entry('Silane', 'SiH₄', 'Si H H H H', '0-1 0-2 0-3 0-4'),
  entry('Hydrogen cyanide', 'HCN', 'H C N', '0-1 1#2'),
  entry('Formaldehyde', 'CH₂O', 'C O H H', '0=1 0-2 0-3'),
  entry('Methanol', 'CH₃OH', 'C O H H H H', '0-1 0-2 0-3 0-4 1-5'),
  entry('Ethane', 'C₂H₆', 'C C H H H H H H', '0-1 0-2 0-3 0-4 1-5 1-6 1-7'),
  entry('Ethene', 'C₂H₄', 'C C H H H H', '0=1 0-2 0-3 1-4 1-5'),
  entry('Ethyne', 'C₂H₂', 'C C H H', '0#1 0-2 1-3'),
  entry('Ethanol', 'C₂H₅OH', 'C C O H H H H H H', '0-1 1-2 0-3 0-4 0-5 1-6 1-7 2-8'),
  entry('Dimethyl ether', 'CH₃OCH₃', 'C O C H H H H H H', '0-1 1-2 0-3 0-4 0-5 2-6 2-7 2-8'),
  entry('Formic acid', 'HCOOH', 'C O O H H', '0=1 0-2 0-3 2-4'),
  entry('Acetic acid', 'CH₃COOH', 'C C O O H H H H', '0-1 1=2 1-3 0-4 0-5 0-6 3-7'),
  hydroxide('Li', 'Lithium hydroxide', 1),
  hydroxide('Na', 'Sodium hydroxide', 1),
  hydroxide('K', 'Potassium hydroxide', 1),
  hydroxide('Mg', 'Magnesium hydroxide', 2),
  hydroxide('Ca', 'Calcium hydroxide', 2),
  hydroxide('Al', 'Aluminum hydroxide', 3),
  salt('Li', 'F', 'Lithium fluoride', 1, 1),
  salt('Na', 'F', 'Sodium fluoride', 1, 1),
  salt('K', 'F', 'Potassium fluoride', 1, 1),
  salt('Li', 'Cl', 'Lithium chloride', 1, 1),
  salt('Na', 'Cl', 'Sodium chloride', 1, 1),
  salt('K', 'Cl', 'Potassium chloride', 1, 1),
  salt('Mg', 'F', 'Magnesium fluoride', 1, 2),
  salt('Ca', 'F', 'Calcium fluoride', 1, 2),
  salt('Mg', 'Cl', 'Magnesium chloride', 1, 2),
  salt('Ca', 'Cl', 'Calcium chloride', 1, 2),
  salt('Li', 'O', 'Lithium oxide', 2, 1),
  salt('Na', 'O', 'Sodium oxide', 2, 1),
  salt('K', 'O', 'Potassium oxide', 2, 1),
  salt('Be', 'O', 'Beryllium oxide', 1, 1),
  salt('Mg', 'O', 'Magnesium oxide', 1, 1),
  salt('Ca', 'O', 'Calcium oxide', 1, 1),
  salt('Al', 'O', 'Aluminum oxide', 2, 3),
]

function edgeKey(a: number, b: number) { return a < b ? `${a}:${b}` : `${b}:${a}` }

export function matchCatalog(atoms: Atom[], allBonds: Bond[]): CatalogEntry | null {
  const ids = new Map(atoms.map((atom, index) => [atom.id, index]))
  const bonds = allBonds.filter(bond => ids.has(bond.a) && ids.has(bond.b))
  const signature = atoms.map(atom => atom.symbol).sort().join(',')
  const actualEdges = new Map(bonds.map(bond => [edgeKey(ids.get(bond.a)!, ids.get(bond.b)!), `${bond.kind}:${bond.order}`]))
  for (const candidate of CATALOG) {
    if (candidate.signature !== signature || candidate.bonds.length !== bonds.length) continue
    const expectedEdges = new Map(candidate.bonds.map(bond => [edgeKey(bond.a, bond.b), `${bond.kind}:${bond.order}`]))
    const degree = (index: number, edges: Map<string, string>) => [...edges.keys()].filter(key => key.split(':').includes(String(index))).length
    const choices = candidate.symbols.map((symbol, index) => atoms.flatMap((atom, actualIndex) => atom.symbol === symbol && degree(index, expectedEdges) === degree(actualIndex, actualEdges) ? [actualIndex] : []))
    const order = candidate.symbols.map((_, index) => index).sort((a, b) => choices[a].length - choices[b].length)
    const assigned = new Map<number, number>(), used = new Set<number>()
    const search = (depth: number): boolean => {
      if (depth === order.length) return true
      const expected = order[depth]
      for (const actual of choices[expected]) {
        if (used.has(actual)) continue
        if ([...assigned].some(([otherExpected, otherActual]) => expectedEdges.get(edgeKey(expected, otherExpected)) !== actualEdges.get(edgeKey(actual, otherActual)))) continue
        assigned.set(expected, actual); used.add(actual)
        if (search(depth + 1)) return true
        assigned.delete(expected); used.delete(actual)
      }
      return false
    }
    if (search(0)) return candidate
  }
  return null
}
