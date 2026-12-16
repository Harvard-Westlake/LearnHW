/** Pure electrostatics in SI units. Infinite models have no physical end effects. */
export const VACUUM_PERMITTIVITY = 8.8541878128e-12 // F/m
export const COULOMB_CONSTANT = 1 / (4 * Math.PI * VACUUM_PERMITTIVITY)
export const GAUSSIAN_CYLINDER_LENGTH = 1 // m
export const GAUSSIAN_SLAB_FACE_AREA = 1 // m² (each of the two faces)

export type ChargeInput =
  | { mode: 'density'; value: number }
  | { mode: 'charge'; value: number }

// Charge mode means C for spheres, C/m for cylinders, C/m² for slabs.
// Density means C/m² for shells and C/m³ for the other distributions.
export type Distribution =
  | { kind: 'solid-sphere'; radius: number; charge: { mode: 'charge'; value: number } }
  | { kind: 'spherical-shell'; radius: number; charge: ChargeInput }
  | { kind: 'solid-cylinder'; radius: number; charge: ChargeInput }
  | { kind: 'slab'; halfThickness: number; charge: ChargeInput }

export type DistributionKind = Distribution['kind']
export type BoundaryRegion = 'center' | 'inside' | 'boundary' | 'outside'
export type FieldDirection = 'radially-outward' | 'radially-inward' | 'away-from-midplane' | 'toward-midplane' | 'none'

export type CalculationResult = {
  region: BoundaryRegion
  signedField: number // N/C, positive along increasing distance
  fieldMagnitude: number // N/C
  direction: FieldDirection
  enclosedCharge: number // C, within the fixed Gaussian length/face area
  flux: number // N·m²/C, signed outward flux
  gaussianFluxArea: number // m², only faces contributing to flux
}

/** +1 nC total for a sphere/shell, in a 1 m cylinder length, or in a 1 m² slab column.
 * Infinite-model inputs remain C/m and C/m² internally; reference measures are 1.
 */
export function defaultDistribution(kind: DistributionKind): Distribution {
  switch (kind) {
    case 'solid-sphere': return { kind, radius: 1, charge: { mode: 'charge', value: 1e-9 } }
    case 'slab': return { kind, halfThickness: 1, charge: { mode: 'charge', value: 1e-9 } }
    default: return { kind, radius: 1, charge: { mode: 'charge', value: 1e-9 } }
  }
}

function finite(value: number, name: string): number {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite.`)
  return value === 0 ? 0 : value // Normalize negative zero in signed readouts.
}

function materialSize(model: Distribution): number {
  const size = model.kind === 'slab' ? model.halfThickness : model.radius
  if (finite(size, 'Material size') <= 0) throw new RangeError('Material size must be positive.')
  return size
}

/** Material volume/area per unit length/area as appropriate to the model. */
function chargeMeasure(model: Distribution): number {
  const size = materialSize(model)
  let measure: number
  switch (model.kind) {
    case 'solid-sphere': measure = (4 * Math.PI / 3) * size ** 3; break
    case 'spherical-shell': measure = 4 * Math.PI * size ** 2; break
    case 'solid-cylinder': measure = Math.PI * size ** 2; break
    case 'slab': measure = 2 * size; break
  }
  if (finite(measure, 'Material measure') === 0) throw new RangeError('Material measure underflowed.')
  return measure
}

export function densityToCharge(model: Distribution, density: number): number {
  return finite(finite(density, 'Density') * chargeMeasure(model), 'Charge')
}

export function chargeToDensity(model: Distribution, charge: number): number {
  return finite(finite(charge, 'Charge') / chargeMeasure(model), 'Density')
}

/** Both equivalent inputs, useful when switching modes without changing physics. */
export function resolveCharge(model: Distribution): { density: number; charge: number } {
  finite(model.charge.value, 'Charge input')
  return model.charge.mode === 'charge'
    ? { charge: model.charge.value, density: chargeToDensity(model, model.charge.value) }
    : { density: model.charge.value, charge: densityToCharge(model, model.charge.value) }
}

export function classifyBoundary(model: Distribution, distance: number): BoundaryRegion {
  const size = materialSize(model)
  if (finite(distance, 'Observation distance') < 0) throw new RangeError('Observation distance must be nonnegative.')
  // No tolerance band: nearby shell observations are valid on either side.
  if (distance === 0) return 'center'
  if (distance === size) return 'boundary'
  return distance < size ? 'inside' : 'outside'
}

function fieldDirection(model: Distribution, signedField: number): FieldDirection {
  if (signedField === 0) return 'none'
  if (model.kind === 'slab') return signedField > 0 ? 'away-from-midplane' : 'toward-midplane'
  return signedField > 0 ? 'radially-outward' : 'radially-inward'
}

function result(model: Distribution, region: BoundaryRegion, signedField: number, enclosedCharge: number, area: number): CalculationResult {
  signedField = finite(signedField, 'Electric field')
  enclosedCharge = finite(enclosedCharge, 'Enclosed charge')
  return {
    region,
    signedField,
    fieldMagnitude: Math.abs(signedField),
    direction: fieldDirection(model, signedField),
    enclosedCharge,
    flux: finite(enclosedCharge / VACUUM_PERMITTIVITY, 'Electric flux'),
    gaussianFluxArea: finite(area, 'Gaussian flux area'),
  }
}

/**
 * A concentric sphere, coaxial 1 m cylinder, or symmetric 1 m² pillbox.
 * Shell boundaries require one-sided limits; no field is assigned at the sheet.
 * Centers are evaluated by symmetry, avoiding division by a zero surface area.
 */
export function calculate(model: Distribution, distance: number): CalculationResult {
  const region = classifyBoundary(model, distance)
  const size = materialSize(model)
  const { density, charge } = resolveCharge(model)
  if (model.kind === 'spherical-shell' && region === 'boundary') {
    throw new RangeError('The field at the thin shell is discontinuous. Choose a distance inside or outside.')
  }

  const inside = distance < size
  const fraction = Math.min(distance / size, 1)
  switch (model.kind) {
    case 'solid-sphere': {
      const enclosed = charge * fraction ** 3
      const field = distance === 0 ? 0 : inside
        ? COULOMB_CONSTANT * charge * (distance / size) / size ** 2
        : COULOMB_CONSTANT * charge / distance ** 2
      return result(model, region, field, enclosed, 4 * Math.PI * distance ** 2)
    }
    case 'spherical-shell':
      return result(model, region, inside ? 0 : COULOMB_CONSTANT * charge / distance ** 2,
        inside ? 0 : charge, 4 * Math.PI * distance ** 2)
    case 'solid-cylinder': {
      const field = distance === 0 ? 0 : inside
        ? density * distance / (2 * VACUUM_PERMITTIVITY)
        : charge / (2 * Math.PI * VACUUM_PERMITTIVITY * distance)
      return result(model, region, field, charge * fraction ** 2 * GAUSSIAN_CYLINDER_LENGTH,
        2 * Math.PI * distance * GAUSSIAN_CYLINDER_LENGTH)
    }
    case 'slab':
      // The two faces carry equal outward flux; the side faces contribute zero.
      return result(model, region, density * Math.min(distance, size) / VACUUM_PERMITTIVITY,
        charge * fraction * GAUSSIAN_SLAB_FACE_AREA, 2 * GAUSSIAN_SLAB_FACE_AREA)
  }
}

/** Mathematical limits only; interactive observation must still reject r = R. */
export function shellBoundaryLimits(model: Extract<Distribution, { kind: 'spherical-shell' }>): {
  inside: CalculationResult; outside: CalculationResult
} {
  const radius = materialSize(model)
  const { charge } = resolveCharge(model)
  const area = 4 * Math.PI * radius ** 2
  return {
    inside: result(model, 'boundary', 0, 0, area),
    outside: result(model, 'boundary', COULOMB_CONSTANT * charge / radius ** 2, charge, area),
  }
}
