import { projectileAtTime } from './projectile';
import type { ProjectileParameters } from '../../experiments/projectile-motion/config';

export const DEFAULT_BALLISTIC_CART = {
  cartSpeed: 2,
  upwardSpeed: 4,
  gravity: 9.81,
};

export type BallisticCartParameters = typeof DEFAULT_BALLISTIC_CART;

export const BALLISTIC_CART = {
  releaseHeight: 0.86,
  ballRadius: 0.11,
  wheelRadius: 0.12,
  caughtDuration: 0.75,
} as const;

export const cartCatchTime = ({
  upwardSpeed,
  gravity,
}: BallisticCartParameters) => (2 * upwardSpeed) / gravity;

export function ballisticCartAtTime(
  parameters: BallisticCartParameters,
  time: number,
) {
  const catchTime = cartCatchTime(parameters);
  const flightTime = Math.min(time, catchTime);
  const projectile: ProjectileParameters = {
    speed: Math.hypot(parameters.cartSpeed, parameters.upwardSpeed),
    angle:
      (Math.atan2(parameters.upwardSpeed, parameters.cartSpeed) * 180) /
      Math.PI,
    height: BALLISTIC_CART.releaseHeight,
    gravity: parameters.gravity,
    mass: 1,
  };
  const flight = projectileAtTime(projectile, flightTime);
  const caught = time >= catchTime;
  const cartX = parameters.cartSpeed * time;
  return {
    cartX,
    ballX: caught ? cartX : flight.position[0],
    height: caught ? BALLISTIC_CART.releaseHeight : flight.position[1],
    vx: parameters.cartSpeed,
    vy: caught ? 0 : flight.velocity[1],
    flightTime,
    caught,
  };
}
