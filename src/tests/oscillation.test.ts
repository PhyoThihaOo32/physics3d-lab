import { describe, expect, it } from 'vitest';
import {
  advanceOscillation,
  createOscillationTrial,
  dampingCoefficient,
  defaultOscillationSettings,
  gravityStretch,
  measureOscillation,
  oscillationAcceleration,
  oscillationEnergy,
  predictedOscillationPeriod,
  undampedPeriod,
  pendulumAtEquilibrium,
  setPendulumAirResistance,
} from '../physics/equations/oscillation';

describe('spring oscillation', () => {
  it.each(['horizontal', 'vertical'] as const)(
    'matches the analytic displacement and velocity for %s motion',
    (kind) => {
      const s = defaultOscillationSettings(kind);
      const omega = Math.sqrt(s.stiffness / s.mass);
      const trial = advanceOscillation(createOscillationTrial(s), 13.7);
      expect(trial.q).toBeCloseTo(
        s.amplitude * Math.cos(omega * trial.time),
        8,
      );
      expect(trial.v).toBeCloseTo(
        -s.amplitude * omega * Math.sin(omega * trial.time),
        8,
      );
      expect(measureOscillation(trial).energy).toBeCloseTo(
        trial.initialEnergy,
        8,
      );
      expect(measureOscillation(trial).period).toBeCloseTo(
        (2 * Math.PI) / omega,
        6,
      );
    },
  );

  it('shifts vertical equilibrium by mg/k without changing the period', () => {
    const s = defaultOscillationSettings('vertical');
    expect(gravityStretch(s)).toBeCloseTo(0.981, 12);
    expect(gravityStretch({ ...s, mass: 2 })).toBeCloseTo(1.962, 12);
    expect(gravityStretch({ ...s, gravity: 1.62 })).toBeCloseTo(0.162, 12);
    expect(undampedPeriod({ ...s, gravity: 1.62 })).toBe(undampedPeriod(s));
    expect(undampedPeriod({ ...s, mass: 2 }) / undampedPeriod(s)).toBeCloseTo(
      Math.sqrt(2),
      12,
    );
    expect(undampedPeriod({ ...s, stiffness: 40 }) / undampedPeriod(s)).toBe(
      0.5,
    );
    expect(gravityStretch({ ...s, kind: 'horizontal' })).toBe(0);
  });

  it('matches the analytic underdamped solution and measured period', () => {
    const s = {
      ...defaultOscillationSettings('horizontal'),
      dampingRatio: 0.12,
    };
    const t = 4.2,
      omega0 = Math.sqrt(s.stiffness / s.mass),
      beta = s.dampingRatio * omega0;
    const omega = omega0 * Math.sqrt(1 - s.dampingRatio ** 2);
    const trial = advanceOscillation(createOscillationTrial(s), t);
    const expected =
      s.amplitude *
      Math.exp(-beta * t) *
      (Math.cos(omega * t) + (beta / omega) * Math.sin(omega * t));
    expect(trial.q).toBeCloseTo(expected, 9);
    expect(dampingCoefficient(s)).toBeCloseTo(
      2 * s.dampingRatio * Math.sqrt(s.mass * s.stiffness),
      12,
    );
    expect(measureOscillation(trial).period).toBeCloseTo(
      predictedOscillationPeriod(s)!,
      5,
    );
    expect(measureOscillation(trial).energy).toBeLessThan(
      trial.initialEnergy / 10,
    );
  });

  it('matches the critical solution and returns without crossing equilibrium', () => {
    const s = { ...defaultOscillationSettings('horizontal'), dampingRatio: 1 };
    const omega = Math.sqrt(s.stiffness / s.mass),
      t = 1.3;
    const trial = advanceOscillation(createOscillationTrial(s), t);
    expect(trial.q).toBeCloseTo(
      s.amplitude * (1 + omega * t) * Math.exp(-omega * t),
      9,
    );
    expect(trial.q).toBeGreaterThan(0);
    expect(trial.crossings).toEqual([]);
    expect(predictedOscillationPeriod(s)).toBeNull();
    expect(measureOscillation(trial).period).toBeNull();
  });

  it('matches the overdamped solution and returns more slowly than critical damping', () => {
    const s = { ...defaultOscillationSettings('vertical'), dampingRatio: 1.8 };
    const omega = Math.sqrt(s.stiffness / s.mass),
      root = Math.sqrt(s.dampingRatio ** 2 - 1);
    const r1 = -omega * (s.dampingRatio - root),
      r2 = -omega * (s.dampingRatio + root),
      t = 2;
    const expected =
      (s.amplitude * (-r2 * Math.exp(r1 * t) + r1 * Math.exp(r2 * t))) /
      (r1 - r2);
    const trial = advanceOscillation(createOscillationTrial(s), t);
    expect(trial.q).toBeCloseTo(expected, 9);
    expect(trial.q).toBeGreaterThan(
      advanceOscillation(createOscillationTrial({ ...s, dampingRatio: 1 }), t)
        .q,
    );
    expect(advanceOscillation(trial, 10).crossings).toEqual([]);
    expect(predictedOscillationPeriod(s)).toBeNull();
  });
});

describe('nonlinear pendulum', () => {
  it('matches the finite-angle ideal period, including a 60° swing', () => {
    const s = { ...defaultOscillationSettings('pendulum'), angle: 60 };
    const trial = advanceOscillation(createOscillationTrial(s), 10);
    expect(undampedPeriod(s)).toBeCloseTo(2.15287466688, 8);
    expect(measureOscillation(trial).period).toBeCloseTo(undampedPeriod(s), 5);
    expect(measureOscillation(trial).energy).toBeCloseTo(
      trial.initialEnergy,
      8,
    );
    expect(undampedPeriod(s)).toBeGreaterThan(
      2 * Math.PI * Math.sqrt(s.length / s.gravity),
    );
  });

  it('is independent of bob mass without air resistance', () => {
    const s = defaultOscillationSettings('pendulum');
    const a = advanceOscillation(createOscillationTrial(s), 4);
    const b = advanceOscillation(createOscillationTrial({ ...s, mass: 3 }), 4);
    expect(a.q).toBe(b.q);
    expect(a.v).toBe(b.v);
    expect(
      measureOscillation(b).energy / measureOscillation(a).energy,
    ).toBeCloseTo(3, 12);
    expect(undampedPeriod({ ...s, length: 2 }) / undampedPeriod(s)).toBeCloseTo(
      Math.sqrt(2),
      12,
    );
  });

  it('uses linear viscous air drag opposing either direction of motion', () => {
    const s = {
      ...defaultOscillationSettings('pendulum'),
      angle: 60,
      dragCoefficient: 0.6,
    };
    expect(oscillationAcceleration(s, 0, 2)).toBeLessThan(0);
    expect(oscillationAcceleration(s, 0, -2)).toBeGreaterThan(0);
    expect(oscillationAcceleration(s, 0, 4)).toBeCloseTo(
      2 * oscillationAcceleration(s, 0, 2),
      12,
    );
    expect(oscillationAcceleration({ ...s, mass: 2 }, 0, 2)).toBeCloseTo(
      oscillationAcceleration(s, 0, 2) / 2,
      12,
    );
    const end = measureOscillation(
      advanceOscillation(createOscillationTrial(s), 5),
    );
    expect(end.energy).toBeLessThan(0.5);
    expect(end.period).not.toBeNull();
  });

  it('changes resistance continuously without resetting motion, energy, or time', () => {
    const before = advanceOscillation(
      createOscillationTrial(defaultOscillationSettings('pendulum')),
      2.3,
    );
    const changed = setPendulumAirResistance(before, 0.37);
    expect(changed.q).toBe(before.q);
    expect(changed.v).toBe(before.v);
    expect(changed.time).toBe(before.time);
    expect(changed.crossings).toEqual(before.crossings);
    expect(measureOscillation(changed).energy).toBe(
      measureOscillation(before).energy,
    );
    const damped = advanceOscillation(changed, 3);
    expect(measureOscillation(damped).energy).toBeLessThan(
      before.initialEnergy,
    );
    const lossless = setPendulumAirResistance(damped, 0);
    expect(
      measureOscillation(advanceOscillation(lossless, 20)).energy,
    ).toBeCloseTo(measureOscillation(lossless).energy, 8);
    expect(() => setPendulumAirResistance(before, -0.1)).toThrow(RangeError);
    expect(() => setPendulumAirResistance(before, 3.01)).toThrow(RangeError);
  });

  it('settles through drag while time continues, without mistaking a fast equilibrium crossing for rest', () => {
    const s = { ...defaultOscillationSettings('pendulum'), dragCoefficient: 1 };
    const start = createOscillationTrial(s);
    expect(pendulumAtEquilibrium({ ...start, q: 0, v: 1 })).toBe(false);
    const settled = advanceOscillation(start, 30);
    expect(pendulumAtEquilibrium(settled)).toBe(true);
    const later = advanceOscillation(settled, 10);
    expect(later.time).toBeCloseTo(40, 8);
    expect(Math.abs(later.q)).toBeLessThan(0.0001);
    expect(measureOscillation(later).energy).toBeLessThan(
      measureOscillation(settled).energy,
    );
    expect(
      pendulumAtEquilibrium(
        advanceOscillation(
          createOscillationTrial({ ...s, dragCoefficient: 0 }),
          30,
        ),
      ),
    ).toBe(false);
  });

  it('supports long lossless runs with bounded crossing history and a cumulative cycle count', () => {
    const s = defaultOscillationSettings('pendulum');
    const trial = advanceOscillation(createOscillationTrial(s), 400);
    expect(trial.time).toBeCloseTo(400, 6);
    expect(trial.crossings).toHaveLength(128);
    expect(trial.crossingCount).toBeGreaterThan(190);
    expect(measureOscillation(trial).cycles).toBe(trial.crossingCount - 1);
    expect(measureOscillation(trial).period).toBeCloseTo(undampedPeriod(s), 5);
    expect(measureOscillation(trial).energy).toBeCloseTo(
      trial.initialEnergy,
      7,
    );
  });
});

describe('solver and energy accounting', () => {
  it.each([
    { ...defaultOscillationSettings('horizontal'), dampingRatio: 0.12 },
    { ...defaultOscillationSettings('vertical'), dampingRatio: 1 },
    { ...defaultOscillationSettings('vertical'), dampingRatio: 1.8 },
    {
      ...defaultOscillationSettings('pendulum'),
      dragCoefficient: 0.12,
      angle: 60,
    },
  ])('never gains mechanical energy under resistance ($kind)', (s) => {
    let trial = createOscillationTrial(s);
    let before = trial.initialEnergy;
    for (let i = 0; i < 120; i++) {
      trial = advanceOscillation(trial, 0.05);
      const m = measureOscillation(trial);
      expect(m.energy).toBeLessThanOrEqual(before + 1e-10);
      expect(m.energy + m.dissipated).toBeCloseTo(trial.initialEnergy, 12);
      before = m.energy;
    }
  });

  it('remains stable at the fastest allowed spring frequency and is frame independent', () => {
    const s = {
      ...defaultOscillationSettings('vertical'),
      mass: 0.2,
      stiffness: 40,
      dampingRatio: 1.8,
    };
    const one = advanceOscillation(createOscillationTrial(s), 2);
    let frames = createOscillationTrial(s);
    for (let i = 0; i < 120; i++) frames = advanceOscillation(frames, 1 / 60);
    expect(frames.q).toBeCloseTo(one.q, 8);
    expect(frames.v).toBeCloseTo(one.v, 8);
    expect(Number.isFinite(oscillationEnergy(s, one.q, one.v))).toBe(true);
  });

  it('does not mutate previous readings and rejects nonphysical inputs', () => {
    const initial = createOscillationTrial(
      defaultOscillationSettings('horizontal'),
    );
    advanceOscillation(initial, 3);
    expect(initial.time).toBe(0);
    expect(initial.crossings).toEqual([]);
    expect(() =>
      createOscillationTrial({ ...initial.settings, mass: 0 }),
    ).toThrow(RangeError);
    expect(() =>
      createOscillationTrial({ ...initial.settings, length: NaN }),
    ).toThrow(RangeError);
    expect(() => advanceOscillation(initial, -1)).toThrow(RangeError);
  });
});
