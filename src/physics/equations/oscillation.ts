export type OscillationKind = 'horizontal' | 'vertical' | 'pendulum';

export interface OscillationSettings {
  kind: OscillationKind;
  mass: number;
  stiffness: number;
  amplitude: number;
  length: number;
  angle: number;
  gravity: number;
  /** Viscous spring damping, b / (2 sqrt(mk)). Zero is lossless. */
  dampingRatio: number;
  /** Linear viscous air drag, F = -b v, in N·s/m. Zero is lossless. */
  dragCoefficient: number;
}

export interface OscillationTrial {
  settings: OscillationSettings;
  time: number;
  /** Spring displacement from equilibrium (m), or pendulum angle (rad). */
  q: number;
  v: number;
  crossings: number[];
  crossingCount: number;
  initialEnergy: number;
}

export const SPRING_REST_LENGTH = 0.8;
export const OSCILLATION_STEP = 1 / 480;
export const SPRING_DAMPING = {
  light: 0.12,
  critical: 1,
  strong: 1.8,
} as const;
export const MAX_PENDULUM_AIR_RESISTANCE = 3;

export function defaultOscillationSettings(
  kind: OscillationKind,
): OscillationSettings {
  return {
    kind,
    mass: 1,
    stiffness: 10,
    amplitude: 0.25,
    length: 1,
    angle: 15,
    gravity: 9.81,
    dampingRatio: 0,
    dragCoefficient: 0,
  };
}

export function validateOscillationSettings(s: OscillationSettings): boolean {
  return (
    ['horizontal', 'vertical', 'pendulum'].includes(s.kind) &&
    (
      [
        ['mass', 0.2, 3],
        ['stiffness', 5, 40],
        ['amplitude', 0.05, 0.4],
        ['length', 0.5, 2],
        ['angle', 5, 60],
        ['gravity', 1, 20],
        ['dampingRatio', 0, 1.8],
        ['dragCoefficient', 0, MAX_PENDULUM_AIR_RESISTANCE],
      ] as const
    ).every(
      ([key, low, high]) =>
        Number.isFinite(s[key]) && s[key] >= low && s[key] <= high,
    )
  );
}

export function dampingCoefficient(s: OscillationSettings): number {
  return 2 * s.dampingRatio * Math.sqrt(s.mass * s.stiffness);
}

export function gravityStretch(
  s: Pick<OscillationSettings, 'kind' | 'mass' | 'gravity' | 'stiffness'>,
): number {
  return s.kind === 'vertical' ? (s.mass * s.gravity) / s.stiffness : 0;
}

/** Exact finite-angle period of the ideal point pendulum, evaluated by AGM. */
export function undampedPeriod(s: OscillationSettings): number {
  if (s.kind !== 'pendulum')
    return 2 * Math.PI * Math.sqrt(s.mass / s.stiffness);
  let a = 1;
  let b = Math.cos((s.angle * Math.PI) / 360);
  for (let i = 0; i < 12; i++) {
    const mean = (a + b) / 2;
    b = Math.sqrt(a * b);
    a = mean;
  }
  return (2 * Math.PI * Math.sqrt(s.length / s.gravity)) / a;
}

export function predictedOscillationPeriod(
  s: OscillationSettings,
): number | null {
  if (s.kind === 'pendulum') return undampedPeriod(s);
  return s.dampingRatio < 1
    ? undampedPeriod(s) / Math.sqrt(1 - s.dampingRatio ** 2)
    : null;
}

export function oscillationAcceleration(
  s: OscillationSettings,
  q: number,
  v: number,
): number {
  if (s.kind === 'pendulum') {
    return (
      (-s.gravity / s.length) * Math.sin(q) - (s.dragCoefficient / s.mass) * v
    );
  }
  // For a vertical spring, gravity has already shifted equilibrium by mg/k.
  return -(s.stiffness * q + dampingCoefficient(s) * v) / s.mass;
}

export function oscillationEnergy(
  s: OscillationSettings,
  q: number,
  v: number,
): number {
  if (s.kind === 'pendulum') {
    return (
      0.5 * s.mass * (s.length * v) ** 2 +
      2 * s.mass * s.gravity * s.length * Math.sin(q / 2) ** 2
    );
  }
  // Vertical potential includes elastic + gravitational energy, with zero at equilibrium.
  return 0.5 * s.mass * v ** 2 + 0.5 * s.stiffness * q ** 2;
}

export function createOscillationTrial(
  settings: OscillationSettings,
): OscillationTrial {
  if (!validateOscillationSettings(settings))
    throw new RangeError('Invalid oscillation setup');
  const s = { ...settings };
  const q = s.kind === 'pendulum' ? (s.angle * Math.PI) / 180 : s.amplitude;
  return {
    settings: s,
    time: 0,
    q,
    v: 0,
    crossings: [],
    crossingCount: 0,
    initialEnergy: oscillationEnergy(s, q, 0),
  };
}

/** RK4 with bounded substeps; playback and camera frame rate do not change the equations. */
export function advanceOscillation(
  trial: OscillationTrial,
  elapsed: number,
): OscillationTrial {
  if (!Number.isFinite(elapsed) || elapsed < 0)
    throw new RangeError('Elapsed time must be nonnegative');
  const next = { ...trial, crossings: [...trial.crossings] };
  const s = next.settings;
  const count = Math.ceil(elapsed / OSCILLATION_STEP);
  if (count === 0) return next;
  const dt = elapsed / count;
  for (let i = 0; i < count; i++) {
    const { q, v } = next;
    const a1 = v,
      b1 = oscillationAcceleration(s, q, v);
    const a2 = v + (b1 * dt) / 2,
      b2 = oscillationAcceleration(s, q + (a1 * dt) / 2, v + (b1 * dt) / 2);
    const a3 = v + (b2 * dt) / 2,
      b3 = oscillationAcceleration(s, q + (a2 * dt) / 2, v + (b2 * dt) / 2);
    const a4 = v + b3 * dt,
      b4 = oscillationAcceleration(s, q + a3 * dt, v + b3 * dt);
    next.q = q + (dt * (a1 + 2 * a2 + 2 * a3 + a4)) / 6;
    next.v = v + (dt * (b1 + 2 * b2 + 2 * b3 + b4)) / 6;
    if (q > 0 && next.q <= 0) {
      next.crossings.push(next.time + (dt * q) / (q - next.q));
      next.crossingCount++;
      if (next.crossings.length > 128) next.crossings.shift();
    }
    next.time += dt;
  }
  return next;
}

export function measureOscillation(trial: OscillationTrial) {
  const { settings: s, q, v, crossings } = trial;
  const pendulum = s.kind === 'pendulum';
  const energy = oscillationEnergy(s, q, v);
  return {
    position: pendulum ? (q * 180) / Math.PI : q,
    speed: Math.abs(v * (pendulum ? s.length : 1)),
    acceleration: oscillationAcceleration(s, q, v) * (pendulum ? s.length : 1),
    energy,
    dissipated: Math.max(0, trial.initialEnergy - energy),
    period: crossings.length < 2 ? null : crossings.at(-1)! - crossings.at(-2)!,
    cycles: Math.max(0, trial.crossingCount - 1),
    stretch: gravityStretch(s),
    // Signed force along +x, down, or the pendulum's positive tangential direction.
    restoringForce: pendulum
      ? -s.mass * s.gravity * Math.sin(q)
      : -s.stiffness * q,
    resistanceForce: pendulum
      ? -s.dragCoefficient * s.length * v
      : -dampingCoefficient(s) * v,
  };
}

/** Changing air resistance does no work instantaneously: retain the full trial state. */
export function setPendulumAirResistance(
  trial: OscillationTrial,
  coefficient: number,
): OscillationTrial {
  const settings = { ...trial.settings, dragCoefficient: coefficient };
  if (settings.kind !== 'pendulum' || !validateOscillationSettings(settings))
    throw new RangeError('Invalid pendulum air resistance');
  return { ...trial, settings };
}

export function oscillationGraphWindow(s: OscillationSettings): number {
  return s.kind === 'pendulum'
    ? Math.max(20, 4 * undampedPeriod(s))
    : 8 * undampedPeriod(s);
}

/** Observational rest: even peak angle/speed are below the displayed resolution.
 * The solver and clock keep running; no state is snapped to zero. */
export function pendulumAtEquilibrium(trial: OscillationTrial): boolean {
  const s = trial.settings;
  if (s.kind !== 'pendulum') return false;
  const energy = oscillationEnergy(s, trial.q, trial.v);
  const angleLimit =
    2 * s.mass * s.gravity * s.length * Math.sin(Math.PI / 36000) ** 2;
  const speedLimit = 0.5 * s.mass * 0.0005 ** 2;
  return energy <= Math.min(angleLimit, speedLimit);
}
