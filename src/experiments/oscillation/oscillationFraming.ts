import {
  gravityStretch,
  SPRING_REST_LENGTH,
  type OscillationSettings,
} from '../../physics/equations/oscillation';

export const OSCILLATION_TOP = 2.4;
export const bodySize = (s: Pick<OscillationSettings, 'mass'>) =>
  0.22 * Math.cbrt(s.mass);

export function oscillationFraming(
  s: Pick<
    OscillationSettings,
    'kind' | 'mass' | 'stiffness' | 'amplitude' | 'length' | 'gravity'
  >,
) {
  if (s.kind === 'horizontal')
    return { center: [0.4, 0.28, 0] as const, width: 2.35, height: 1.6 };
  if (s.kind === 'pendulum')
    return {
      center: [0, OSCILLATION_TOP - s.length / 2, 0] as const,
      width: Math.max(2.3, s.length * 2.1),
      height: s.length + 0.9,
    };
  const bottom =
    OSCILLATION_TOP -
    SPRING_REST_LENGTH -
    gravityStretch(s) -
    s.amplitude -
    bodySize(s) -
    0.35;
  return {
    center: [0.12, (OSCILLATION_TOP + bottom) / 2, 0] as const,
    width: 2.25,
    height: OSCILLATION_TOP - bottom + 0.5,
  };
}
