import { describe, expect, it } from 'vitest'
import { exercises } from './corpus'
import { blank, emptyRound, grade, guess, hint, verse } from './model'

describe('Latin practice corpus', () => {
  it('has unique identifiers and internally consistent keys', () => {
    expect(new Set(exercises.map(e => e.id)).size).toBe(exercises.length)
    for (const exercise of exercises) {
      expect(exercise.source).toMatch(/^https:\/\//)
      for (const line of exercise.lines) {
        for (const solution of line.solutions) {
          expect(solution.quantities).toHaveLength(line.syllables.length)
          expect(solution.quantities.every(q => ['L', 'S', 'E', 'X'].includes(q))).toBe(true)
          expect(new Set(solution.breaks).size).toBe(solution.breaks.length)
          expect(solution.breaks.every(i => i >= 0 && i < line.syllables.length - 1)).toBe(true)
          const answer = { quantities: solution.quantities.map(q => q === 'X' ? 'S' as const : q), breaks: solution.breaks }
          expect(grade(line, answer).errors, `${exercise.id}: ${line.text}`).toBe(0)
        }
      }
    }
  })
  it('uses whole couplets and stanzas', () => {
    for (const exercise of exercises) {
      if (['sapphic', 'alcaic'].includes(exercise.meter)) expect(exercise.lines.length).toBe(4)
      if (['elegiac', 'alcmanian'].includes(exercise.meter)) expect(exercise.lines.length % 2).toBe(0)
      if (exercise.meter === 'adonic') expect(exercise.lineForm).toBe(true)
    }
  })
})
describe('grading', () => {
  it('accepts either final quantity and identifies missing boundaries', () => {
    const line = verse('ter-ru-it ur-bem', 'LSS|LX')
    expect(grade(line, { quantities: ['L', 'S', 'S', 'L', 'S'], breaks: [2] }).errors).toBe(0)
    expect(grade(line, blank(line)).quantities.filter(Boolean)).toHaveLength(0)
    expect(grade(line, blank(line)).boundaries[2]).toBe(false)
  })
  it('accepts divisions on either side of an elided syllable, but rejects duplicates', () => {
    const line = verse('ad-ve-ni-[o] has mi-se-ras', 'LSS|LSSL')
    const quantities = ['L', 'S', 'S', 'E', 'L', 'S', 'S', 'L'] as const
    expect(grade(line, { quantities: [...quantities], breaks: [2] }).errors).toBe(0)
    expect(grade(line, { quantities: [...quantities], breaks: [3] }).errors).toBe(0)
    expect(grade(line, { quantities: [...quantities], breaks: [2, 3] }).errors).toBe(1)
  })
  it('rejects a collage of incompatible solutions', () => {
    const line = verse('a-b-c-d', 'LS|LX')
    line.solutions.push({ quantities: ['S', 'L', 'L', 'X'], breaks: [2] })
    expect(grade(line, { quantities: ['L', 'L', 'L', 'S'], breaks: [1, 2] }).errors).toBeGreaterThan(0)
  })
  it('accepts both elision treatments in Catullus 22', () => {
    const line = exercises.find(e => e.id === 'catullus-22')!.lines[1]
    expect(line.solutions.length).toBe(2)
    for (const solution of line.solutions) {
      expect(grade(line, { quantities: solution.quantities.map(q => q === 'X' ? 'L' : q), breaks: solution.breaks }).errors).toBe(0)
    }
  })
})
describe('hints and scores', () => {
  it('wrong guesses stay on the passage and reveal in order', () => {
    let round = emptyRound()
    for (const stage of [1, 2, 3, 3]) {
      round = guess(round, false)
      expect(round.hint).toBe(stage)
      expect(round.completed).toBe(false)
    }
    expect(guess(round, true).result).toBe('revealed')
  })
  it('awards completion once and preserves assistance', () => {
    const correct = guess(emptyRound(), true)
    expect(correct.result).toBe('unassisted')
    expect(guess(correct, true)).toBe(correct)
    expect(hint(correct)).toBe(correct)
    expect(guess(hint(emptyRound()), true).result).toBe('assisted')
  })
  it('show-scansion does not skip or lower the stage', () => {
    expect(hint(emptyRound(), true).hint).toBe(1)
    expect(hint({ ...emptyRound(), hint: 2 }, true).hint).toBe(2)
  })
})
