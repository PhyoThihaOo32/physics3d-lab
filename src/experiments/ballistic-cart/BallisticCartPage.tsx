import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SimulationControls,
  SimulationRunButton,
} from '../../components/controls/SimulationControls';
import { Measurement } from '../../components/measurements/Measurement';
import {
  BALLISTIC_CART,
  DEFAULT_BALLISTIC_CART,
  ballisticCartAtTime,
  cartCatchTime,
  type BallisticCartParameters,
} from '../../physics/equations/ballisticCart';
import { formatNumber as f } from '../../physics/units/format';
import { useSimulationStore } from '../../store/simulationStore';
import { SpinDemoViewport } from '../angular-momentum/SpinDemoViewport';
import { BallisticCartScene } from './BallisticCartScene';
import './ballistic-cart.css';

const FIELDS = [
  {
    key: 'cartSpeed',
    label: 'Cart speed',
    unit: 'm/s',
    min: 0,
    max: 4,
    step: 0.1,
  },
  {
    key: 'upwardSpeed',
    label: 'Upward launch speed',
    unit: 'm/s',
    min: 2,
    max: 6,
    step: 0.1,
  },
  {
    key: 'gravity',
    label: 'Gravity',
    unit: 'm/s²',
    min: 1,
    max: 20,
    step: 0.01,
  },
] as const;

export default function BallisticCartPage() {
  const [parameters, setParameters] = useState(DEFAULT_BALLISTIC_CART);
  const [cartFrame, setCartFrame] = useState(false);
  const [reading, setReading] = useState(0);
  const clock = useRef(0);
  const running = useSimulationStore((state) => state.running);
  const catchTime = cartCatchTime(parameters);
  const duration = catchTime + BALLISTIC_CART.caughtDuration;
  const sample = ballisticCartAtTime(parameters, reading);
  const complete = reading >= duration;
  const locked = running || reading > 0;
  const getTime = useCallback(() => clock.current, []);
  const publish = useCallback(() => {
    setReading(clock.current);
    useSimulationStore.getState().reportTime(clock.current);
  }, []);
  const advance = useCallback(
    (elapsed: number) => {
      const before = clock.current;
      const next = Math.min(duration, before + elapsed);
      clock.current = next;
      if (
        Math.floor(before * 10) !== Math.floor(next * 10) ||
        (before < catchTime && next >= catchTime) ||
        next === duration
      )
        publish();
      if (next === duration) useSimulationStore.getState().setRunning(false);
    },
    [catchTime, duration, publish],
  );
  useEffect(() => () => useSimulationStore.getState().reset(), []);
  const framing = useMemo(() => {
    const travel = cartFrame ? 0 : parameters.cartSpeed * duration;
    const peak =
      BALLISTIC_CART.releaseHeight +
      parameters.upwardSpeed ** 2 / (2 * parameters.gravity);
    return {
      center: [travel / 2, peak / 2, 0] as const,
      width: Math.max(4, travel + 2.4),
      height: peak + 0.9,
    };
  }, [parameters, duration, cartFrame]);

  function restart(next: BallisticCartParameters, start = false) {
    clock.current = 0;
    useSimulationStore.getState().reset();
    setReading(0);
    setParameters(next);
    if (start) useSimulationStore.getState().setRunning(true);
  }
  const status = sample.caught
    ? 'Caught in basket'
    : running
      ? sample.vy > 0
        ? 'Rising'
        : 'Falling'
      : reading > 0
        ? 'Paused'
        : 'Ready to launch';

  return (
    <div className="dancer-experiment spin-demo ballistic-cart-lab">
      <div className="page-heading">
        <div>
          <h1>Ball and moving cart</h1>
          <p>Launch upward. Watch the ball return to the moving basket.</p>
        </div>
      </div>
      <div className="workspace">
        <aside
          className="setup-panel spin-demo-controls"
          aria-label="Cart controls"
        >
          <h2>Launch setup</h2>
          {FIELDS.map(({ key, label, unit, min, max, step }) => (
            <label className="dancer-mode" key={key} htmlFor={`cart-${key}`}>
              <span className="spin-range-label">
                {label}{' '}
                <output>
                  {f(parameters[key], key === 'gravity' ? 2 : 1)} {unit}
                </output>
              </span>
              <input
                className="spin-range"
                id={`cart-${key}`}
                type="range"
                min={min}
                max={max}
                step={step}
                value={parameters[key]}
                disabled={locked}
                onChange={(event) =>
                  setParameters({
                    ...parameters,
                    [key]: event.target.valueAsNumber,
                  })
                }
              />
            </label>
          ))}
          <div
            className="cart-frame-options"
            role="group"
            aria-label="Reference frame"
          >
            {[false, true].map((moving) => (
              <button
                key={String(moving)}
                className="secondary-button"
                aria-pressed={cartFrame === moving}
                onClick={() => setCartFrame(moving)}
              >
                {moving ? 'Cart frame' : 'Ground frame'}
              </button>
            ))}
          </div>
          <SimulationControls
            settingsOnly
            allowSpeed
            onReset={() => restart(DEFAULT_BALLISTIC_CART)}
          />
        </aside>
        <SpinDemoViewport
          title="Ball launched from a moving cart"
          status={status}
          center={framing.center}
          frameWidth={framing.width}
          frameHeight={framing.height}
          initialView="Front"
          actions={
            <SimulationRunButton
              ready
              startLabel={complete ? 'Replay launch' : 'Launch ball'}
              complete={complete}
              onReplay={() => restart(parameters, true)}
            />
          }
        >
          {(vectors) => (
            <BallisticCartScene
              parameters={parameters}
              time={getTime}
              advance={advance}
              publish={publish}
              cartFrame={cartFrame}
              vectors={vectors}
            />
          )}
        </SpinDemoViewport>
      </div>
      <p className="physics-caption cart-frame-caption">
        {cartFrame
          ? 'Cart view · the ball travels straight up and down.'
          : 'Ground view · the ball and cart keep the same horizontal speed.'}{' '}
        Dashed line shows the predicted path.
      </p>
      <div
        className="measurements cart-measurements"
        aria-label="Ground-frame measurements"
      >
        <Measurement
          label="Cart x"
          value={f(sample.cartX)}
          unit="m"
          testId="cart-x"
        />
        <Measurement
          label="Ball x"
          value={f(sample.ballX)}
          unit="m"
          testId="cart-ball-x"
        />
        <Measurement
          label="Height above basket"
          value={f(sample.height - BALLISTIC_CART.releaseHeight)}
          unit="m"
          testId="cart-height"
        />
        <Measurement
          label="Shared ground speed vₓ"
          value={f(sample.vx)}
          unit="m/s"
          testId="cart-vx"
        />
        <Measurement
          label="Ball velocity vᵧ"
          value={f(sample.vy)}
          unit="m/s"
          testId="cart-vy"
        />
        <Measurement
          label="Flight duration"
          value={f(catchTime, 3)}
          unit="s"
          testId="cart-catch-time"
        />
      </div>
      <details className="physics-details">
        <summary>Why does the ball return?</summary>
        <div>
          <p>
            The cart is already moving when it launches the ball vertically
            relative to the basket. Both keep their horizontal speed because
            horizontal acceleration is zero.
          </p>
          <p>xball = xcart = vₓt · y − y₀ = v₀ᵧt − ½gt² · T = 2v₀ᵧ/g</p>
          <p>
            This ideal model uses constant cart speed and uniform gravity. Air
            resistance and rolling friction are neglected. The basket catches
            the ball at its launch height and absorbs its vertical kinetic
            energy. Readouts use ground coordinates in both views.
          </p>
          <p>
            <a
              href="https://research.phys.cmu.edu/physdemos/home/projectile-launched-vertically-from-a-moving-cart/"
              target="_blank"
              rel="noreferrer"
            >
              See the classroom demonstration · Carnegie Mellon ↗
            </a>
          </p>
        </div>
      </details>
    </div>
  );
}
