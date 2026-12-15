export type Quantity = 'L' | 'S' | 'E' | ''
export type Expected = Quantity | 'X'
export interface Syllable { text: string; wordEnd: boolean }
export interface Solution { quantities: Expected[]; breaks: number[] }
export interface Verse { text: string; syllables: Syllable[]; solutions: Solution[]; note?: string }
export interface Exercise { id: string; meter: string; author: string; title: string; reference: string; source: string; edition: string; lines: Verse[]; explanation: string; advanced?: boolean; lineForm?: boolean }
export interface Annotation { quantities: Quantity[]; breaks: number[] }
export interface Round { hint: number; attempts: number; assisted: boolean; completed: boolean; result?: 'unassisted' | 'assisted' | 'revealed' }
export const emptyRound = (): Round => ({ hint: 0, attempts: 0, assisted: false, completed: false })
export function hint(round: Round, quantitiesOnly = false): Round {
  if (round.completed) return round
  return { ...round, assisted: true, hint: quantitiesOnly ? Math.max(1, round.hint) : Math.min(3, round.hint + 1) }
}
export function guess(round: Round, correct: boolean): Round {
  if (round.completed) return round
  const next = { ...round, attempts: round.attempts + 1 }
  if (!correct) return hint(next)
  return { ...next, completed: true, result: round.hint === 3 ? 'revealed' : round.assisted ? 'assisted' : 'unassisted' }
}
export function blank(line: Verse): Annotation { return { quantities: line.syllables.map(() => ''), breaks: [] } }
export function quantityMatches(actual: Quantity, expected: Expected) {
  return expected === 'X' ? actual === 'L' || actual === 'S' : actual === expected
}
export function grade(line: Verse, annotation: Annotation) {
  // Compare complete solutions, never a union of mutually incompatible variants.
  const candidates = line.solutions.map(solution => {
    const quantities = solution.quantities.map((q, i) => quantityMatches(annotation.quantities[i], q))
    // A divider before or after an elided syllable denotes the same metrical edge.
    // Accept either notation, but not two dividers at that single edge.
    const normalize = (position: number) => {
      while (position > 0 && solution.quantities[position] === 'E') position--
      return position
    }
    const expectedEdges = new Set(solution.breaks.map(normalize))
    const actualEdges = new Map<number, number[]>()
    for (const position of annotation.breaks) {
      const edge = normalize(position)
      actualEdges.set(edge, [...(actualEdges.get(edge) ?? []), position])
    }
    const boundaries = line.syllables.slice(0, -1).map(() => true)
    for (const edge of new Set([...expectedEdges, ...actualEdges.keys()])) {
      const positions = actualEdges.get(edge) ?? []
      if (expectedEdges.has(edge)) {
        if (!positions.length) boundaries[edge] = false
        positions.slice(1).forEach(position => { boundaries[position] = false })
      } else positions.forEach(position => { boundaries[position] = false })
    }
    const errors = quantities.filter(x => !x).length + boundaries.filter(x => !x).length
    return { quantities, boundaries, solution, errors }
  })
  return candidates.reduce((a, b) => a.errors <= b.errors ? a : b)
}
/** A readable edition transcript. Hyphens split syllables; [brackets] mark an elided syllable. */
export function verse(transcript: string, pattern: string, note?: string): Verse {
  const words = transcript.split(' ')
  const parts = words.flatMap(word => word.split('-').map((text, i, all) => ({ text: text.replace(/[[\]]/g, ''), wordEnd: i === all.length - 1, elided: text.includes('[') })))
  const feet = pattern.split('|')
  const active = feet.join('').split('') as Expected[]
  let index = 0
  const quantities = parts.map(part => part.elided ? 'E' as const : active[index++])
  if (index !== active.length || quantities.some(q => !q)) throw new Error(`Invalid scansion: ${transcript} (${index} syllables, ${active.length} marks)`)
  const activeEnds = new Set<number>()
  let length = 0
  feet.slice(0, -1).forEach(foot => { length += foot.length; activeEnds.add(length) })
  let seen = 0
  const breaks: number[] = []
  parts.forEach((part, i) => {
    if (!part.elided) { seen++; if (activeEnds.has(seen)) breaks.push(i) }
  })
  return {
    text: words.map(w => w.replace(/[-[\]]/g, '')).join(' '),
    syllables: parts.map(({ text, wordEnd }) => ({ text, wordEnd })),
    solutions: [{ quantities, breaks }], note,
  }
}
export function annotateText(exercise: Exercise) {
  return `${exercise.author} — ${exercise.title} (${exercise.reference})\n${exercise.lines.map(l => l.text).join('\n')}\n\nSource: ${exercise.source}\nEdition: ${exercise.edition}\nOriginal Latin is public domain. Digital transcriptions: Perseus Digital Library / Latin Wikisource contributors, as applicable; CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Display adaptations: syllable separation removed, punctuation and capitalization normalized. See the linked edition for additional source details.\n`
}
