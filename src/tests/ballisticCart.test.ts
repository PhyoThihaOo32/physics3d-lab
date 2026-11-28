import { describe, expect, it } from 'vitest';
import {
  BALLISTIC_CART,
  DEFAULT_BALLISTIC_CART,
  ballisticCartAtTime,
  cartCatchTime,
} from '../physics/equations/ballisticCart';

describe('ball launched from a moving cart', () => {
  it('keeps ball and basket aligned horizontally throughout flight', () => {
    for (const cartSpeed of [0, 2, 4]) {
      const parameters = { ...DEFAULT_BALLISTIC_CART, cartSpeed };
      const catchTime = cartCatchTime(parameters);
      for (let step = 0; step < 100; step++) {
        const time = (catchTime * step) / 100;
        const sample = ballisticCartAtTime(parameters, time);
        expect(sample.ballX).toBeCloseTo(cartSpeed * time, 12);
        expect(sample.ballX - sample.cartX).toBeCloseTo(0, 12);
        expect(sample.vx).toBe(cartSpeed);
        expect(sample.caught).toBe(false);
      }
    }
  });

  it('has zero vertical speed at the apex while horizontal motion continues', () => {
    const parameters = DEFAULT_BALLISTIC_CART;
    const sample = ballisticCartAtTime(
      parameters,
      parameters.upwardSpeed / parameters.gravity,
    );
    expect(sample.vy).toBeCloseTo(0, 12);
    expect(sample.height - BALLISTIC_CART.releaseHeight).toBeCloseTo(
      parameters.upwardSpeed ** 2 / (2 * parameters.gravity),
      12,
    );
    expect(sample.vx).toBe(2);
    expect(cartCatchTime(parameters)).toBeCloseTo(0.815494393, 8);
  });

  it('catches at the release height, then carries the ball with the cart', () => {
    const parameters = DEFAULT_BALLISTIC_CART;
    const time = cartCatchTime(parameters);
    expect(ballisticCartAtTime(parameters, time - 0.0001).vy).toBeLessThan(0);
    for (const elapsed of [0, 0.01, 0.75]) {
      const caught = ballisticCartAtTime(parameters, time + elapsed);
      expect(caught.caught).toBe(true);
      expect(caught.height).toBe(BALLISTIC_CART.releaseHeight);
      expect(caught.ballX).toBe(caught.cartX);
      expect(caught.vy).toBe(0);
      expect(caught.flightTime).toBe(time);
      expect(caught.cartX).toBeCloseTo(2 * (time + elapsed), 12);
    }
  });

  it('changes flight time with vertical launch speed and gravity, independently of cart speed', () => {
    const base = DEFAULT_BALLISTIC_CART;
    expect(cartCatchTime({ ...base, upwardSpeed: 2 * base.upwardSpeed })).toBe(
      2 * cartCatchTime(base),
    );
    expect(cartCatchTime({ ...base, gravity: 2 * base.gravity })).toBe(
      cartCatchTime(base) / 2,
    );
    expect(cartCatchTime({ ...base, cartSpeed: 0 })).toBe(cartCatchTime(base));
  });
});
