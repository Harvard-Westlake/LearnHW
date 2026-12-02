export type Mode = 'series' | 'parallel'
export type Resistor = { id: number; resistance: number }

export function positiveValue(raw: string): number | null {
  const value = Number(raw)
  return raw.trim() && Number.isFinite(value) && value > 0 ? value : null
}

export function measure(mode: Mode, resistors: Resistor[], voltage: number) {
  if (!resistors.length) return { resistance: Infinity, current: 0, components: [] }
  // Scaling by the smallest resistance avoids overflowing reciprocal sums.
  const minimum = Math.min(...resistors.map(r => r.resistance))
  const resistance = mode === 'series'
    ? resistors.reduce((sum, r) => sum + r.resistance, 0)
    : minimum / resistors.reduce((sum, r) => sum + minimum / r.resistance, 0)
  const current = voltage / resistance
  return {
    resistance, current,
    components: resistors.map(r => ({
      ...r,
      voltage: mode === 'series' ? voltage * (r.resistance / resistance) : voltage,
      current: mode === 'series' ? current : voltage / r.resistance,
    })),
  }
}

export function format(value: number): string {
  if (value === Infinity) return '∞'
  if (!Number.isFinite(value)) return 'Out of range'
  if (value !== 0 && (Math.abs(value) < .001 || Math.abs(value) >= 1e6)) return value.toExponential(2)
  return Number(value.toPrecision(4)).toString()
}
