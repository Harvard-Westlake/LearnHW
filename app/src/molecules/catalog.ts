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
  // Neutral acid structures from PubChem CIDs 1032, 757, and 971.
  entry('Propionic acid', 'CH₃CH₂COOH', 'C C C O O H H H H H H', '0-1 1-2 2=3 2-4 0-5 0-6 0-7 1-8 1-9 4-10'),
  entry('Glycolic acid', 'HOCH₂COOH', 'C C O O O H H H H', '0-1 0-2 1=3 1-4 0-5 0-6 2-7 4-8'),
  entry('Oxalic acid', '(COOH)₂', 'C C O O O O H H', '0-1 0=2 0-3 1=4 1-5 3-6 5-7'),
  // Three covalent As connections fit the current teaching model. PubChem CIDs 23969, 24570, and 24571.
  entry('Arsine', 'AsH₃', 'As H H H', '0-1 0-2 0-3'),
  entry('Arsenic trichloride', 'AsCl₃', 'As Cl Cl Cl', '0-1 0-2 0-3'),
  entry('Arsenic trifluoride', 'AsF₃', 'As F F F', '0-1 0-2 0-3'),
  // Reviewed neutral structures represented with the current single, double, and triple bond rules.
  // Alkanes.
  entry('Propane', 'C₃H₈', 'C C C H H H H H H H H', '0-1 1-2 0-3 0-4 0-5 1-6 1-7 2-8 2-9 2-10'),
  entry('Butane', 'C₄H₁₀', 'C C C C H H H H H H H H H H', '0-1 1-2 2-3 0-4 0-5 0-6 1-7 1-8 2-9 2-10 3-11 3-12 3-13'),
  entry('2-Methylpropane', 'C₄H₁₀', 'C C C C H H H H H H H H H H', '0-1 1-2 1-3 0-4 0-5 0-6 1-7 2-8 2-9 2-10 3-11 3-12 3-13'),
  entry('Pentane', 'C₅H₁₂', 'C C C C C H H H H H H H H H H H H', '0-1 1-2 2-3 3-4 0-5 0-6 0-7 1-8 1-9 2-10 2-11 3-12 3-13 4-14 4-15 4-16'),
  entry('2-Methylbutane', 'C₅H₁₂', 'C C C C C H H H H H H H H H H H H', '0-1 1-2 1-3 3-4 0-5 0-6 0-7 1-8 2-9 2-10 2-11 3-12 3-13 4-14 4-15 4-16'),
  // Alkenes.
  entry('Propene', 'C₃H₆', 'C C C H H H H H H', '0-1 1=2 0-3 0-4 0-5 1-6 2-7 2-8'),
  entry('1-Butene', 'C₄H₈', 'C C C C H H H H H H H H', '0-1 1-2 2=3 0-4 0-5 0-6 1-7 1-8 2-9 3-10 3-11'),
  entry('2-Methylpropene', 'C₄H₈', 'C C C C H H H H H H H H', '0=1 1-2 1-3 0-4 0-5 2-6 2-7 2-8 3-9 3-10 3-11'),
  entry('1-Pentene', 'C₅H₁₀', 'C C C C C H H H H H H H H H H', '0-1 1-2 2-3 3=4 0-5 0-6 0-7 1-8 1-9 2-10 2-11 3-12 4-13 4-14'),
  // Alkynes.
  entry('Propyne', 'C₃H₄', 'C C C H H H H', '0-1 1#2 0-3 0-4 0-5 2-6'),
  entry('1-Butyne', 'C₄H₆', 'C C C C H H H H H H', '0-1 1-2 2#3 0-4 0-5 0-6 1-7 1-8 3-9'),
  entry('2-Butyne', 'C₄H₆', 'C C C C H H H H H H', '0-1 1#2 2-3 0-4 0-5 0-6 3-7 3-8 3-9'),
  // Alcohols.
  entry('1-Propanol', 'C₃H₈O', 'C C C O H H H H H H H H', '0-1 1-2 2-3 0-4 0-5 0-6 1-7 1-8 2-9 2-10 3-11'),
  entry('2-Propanol', 'C₃H₈O', 'C C O C H H H H H H H H', '0-1 1-2 1-3 0-4 0-5 0-6 1-7 2-8 3-9 3-10 3-11'),
  entry('1-Butanol', 'C₄H₁₀O', 'C C C C O H H H H H H H H H H', '0-1 1-2 2-3 3-4 0-5 0-6 0-7 1-8 1-9 2-10 2-11 3-12 3-13 4-14'),
  entry('2-Butanol', 'C₄H₁₀O', 'C C C O C H H H H H H H H H H', '0-1 1-2 2-3 2-4 0-5 0-6 0-7 1-8 1-9 2-10 3-11 4-12 4-13 4-14'),
  entry('tert-Butanol', 'C₄H₁₀O', 'C C C C O H H H H H H H H H H', '0-1 1-2 1-3 1-4 0-5 0-6 0-7 2-8 2-9 2-10 3-11 3-12 3-13 4-14'),
  entry('Ethylene glycol', 'C₂H₆O₂', 'O C C O H H H H H H', '0-1 1-2 2-3 0-4 1-5 1-6 2-7 2-8 3-9'),
  entry('Glycerol', 'C₃H₈O₃', 'O C C O C O H H H H H H H H', '0-1 1-2 2-3 2-4 4-5 0-6 1-7 1-8 2-9 3-10 4-11 4-12 5-13'),
  // Aldehydes and ketones.
  entry('Acetaldehyde', 'C₂H₄O', 'C C O H H H H', '0-1 1=2 0-3 0-4 0-5 1-6'),
  entry('Propanal', 'C₃H₆O', 'C C C O H H H H H H', '0-1 1-2 2=3 0-4 0-5 0-6 1-7 1-8 2-9'),
  entry('Butanal', 'C₄H₈O', 'C C C C O H H H H H H H H', '0-1 1-2 2-3 3=4 0-5 0-6 0-7 1-8 1-9 2-10 2-11 3-12'),
  entry('Acetone', 'C₃H₆O', 'C C O C H H H H H H', '0-1 1=2 1-3 0-4 0-5 0-6 3-7 3-8 3-9'),
  entry('2-Butanone', 'C₄H₈O', 'C C O C C H H H H H H H H', '0-1 1=2 1-3 3-4 0-5 0-6 0-7 3-8 3-9 4-10 4-11 4-12'),
  // Acids.
  entry('Butyric acid', 'C₄H₈O₂', 'C C C C O O H H H H H H H H', '0-1 1-2 2-3 3=4 3-5 0-6 0-7 0-8 1-9 1-10 2-11 2-12 5-13'),
  entry('Lactic acid', 'C₃H₆O₃', 'C C O C O O H H H H H H', '0-1 1-2 1-3 3=4 3-5 0-6 0-7 0-8 1-9 2-10 5-11'),
  entry('Pyruvic acid', 'C₃H₄O₃', 'C C O C O O H H H H', '0-1 1=2 1-3 3=4 3-5 0-6 0-7 0-8 5-9'),
  entry('Malonic acid', 'C₃H₄O₄', 'O C O C C O O H H H H', '0-1 1=2 1-3 3-4 4=5 4-6 0-7 3-8 3-9 6-10'),
  entry('Succinic acid', 'C₄H₆O₄', 'O C O C C C O O H H H H H H', '0-1 1=2 1-3 3-4 4-5 5=6 5-7 0-8 3-9 3-10 4-11 4-12 7-13'),
  // Amines.
  entry('Methylamine', 'CH₅N', 'C N H H H H H', '0-1 0-2 0-3 0-4 1-5 1-6'),
  entry('Ethylamine', 'C₂H₇N', 'C C N H H H H H H H', '0-1 1-2 0-3 0-4 0-5 1-6 1-7 2-8 2-9'),
  entry('Dimethylamine', 'C₂H₇N', 'C N C H H H H H H H', '0-1 1-2 0-3 0-4 0-5 1-6 2-7 2-8 2-9'),
  entry('Trimethylamine', 'C₃H₉N', 'C N C C H H H H H H H H H', '0-1 1-2 1-3 0-4 0-5 0-6 2-7 2-8 2-9 3-10 3-11 3-12'),
  entry('1-Propylamine', 'C₃H₉N', 'C C C N H H H H H H H H H', '0-1 1-2 2-3 0-4 0-5 0-6 1-7 1-8 2-9 2-10 3-11 3-12'),
  entry('Ethylenediamine', 'C₂H₈N₂', 'N C C N H H H H H H H H', '0-1 1-2 2-3 0-4 0-5 1-6 1-7 2-8 2-9 3-10 3-11'),
  // Halomethanes.
  entry('Fluoromethane', 'CH₃F', 'C F H H H', '0-1 0-2 0-3 0-4'),
  entry('Chloromethane', 'CH₃Cl', 'C Cl H H H', '0-1 0-2 0-3 0-4'),
  entry('Bromomethane', 'CH₃Br', 'C Br H H H', '0-1 0-2 0-3 0-4'),
  entry('Iodomethane', 'CH₃I', 'C I H H H', '0-1 0-2 0-3 0-4'),
  entry('Dichloromethane', 'CH₂Cl₂', 'Cl C Cl H H', '0-1 1-2 1-3 1-4'),
  entry('Chloroform', 'CHCl₃', 'Cl C Cl Cl H', '0-1 1-2 1-3 1-4'),
  entry('Carbon tetrachloride', 'CCl₄', 'Cl C Cl Cl Cl', '0-1 1-2 1-3 1-4'),
  // Other covalent molecules.
  entry('Phosphorus trichloride', 'PCl₃', 'P Cl Cl Cl', '0-1 0-2 0-3'),
  entry('Phosphorus trifluoride', 'PF₃', 'P F F F', '0-1 0-2 0-3'),
  entry('Boron trifluoride', 'BF₃', 'B F F F', '0-1 0-2 0-3'),
  entry('Silicon tetrachloride', 'SiCl₄', 'Si Cl Cl Cl Cl', '0-1 0-2 0-3 0-4'),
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
