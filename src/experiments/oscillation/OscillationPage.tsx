import { useMemo, useState } from 'react';
import {
  SimulationControls,
  SimulationRunButton,
} from '../../components/controls/SimulationControls';
import { Measurement } from '../../components/measurements/Measurement';
import {
  defaultOscillationSettings,
  dampingCoefficient,
  gravityStretch,
  measureOscillation,
  MAX_PENDULUM_AIR_RESISTANCE,
  pendulumAtEquilibrium,
  predictedOscillationPeriod,
  SPRING_DAMPING,
  type OscillationKind,
  type OscillationSettings,
} from '../../physics/equations/oscillation';
import { formatNumber as f } from '../../physics/units/format';
import { useSimulationStore } from '../../store/simulationStore';
import { SpinDemoViewport } from '../angular-momentum/SpinDemoViewport';
import { OscillationChart } from './OscillationChart';
import { OscillationScene } from './OscillationScene';
import { oscillationFraming } from './oscillationFraming';
import { useOscillationTrial } from './useOscillationTrial';
import './oscillation.css';

const EXPERIMENTS = [
  { kind: 'horizontal', id: 'horizontal-spring', title: 'Horizontal spring' },
  { kind: 'vertical', id: 'vertical-spring', title: 'Vertical spring' },
  { kind: 'pendulum', id: 'simple-pendulum', title: 'Simple pendulum' },
] as const;

function OscillationPage({ kind }: { kind: OscillationKind }) {
  const {
    reading,
    history,
    getTrial,
    publish,
    restart,
    advance,
    duration,
    changeAirResistance,
  } = useOscillationTrial(kind);
  const running = useSimulationStore((state) => state.running);
  const [springStrength, setSpringStrength] =
    useState<keyof typeof SPRING_DAMPING>('light');
  const s = reading.settings;
  const { mass, stiffness, amplitude, length, gravity } = s;
  const pendulum = kind === 'pendulum';
  const values = measureOscillation(reading);
  // Discard integration roundoff far below the readout's 0.001 J precision.
  const displayedEnergy = Math.round(values.energy * 1e8) / 1e8;
  const predicted = predictedOscillationPeriod(s);
  const resistance = pendulum ? s.dragCoefficient > 0 : s.dampingRatio > 0;
  const complete = !pendulum && reading.time >= duration - 1e-8;
  const framing = useMemo(
    () =>
      oscillationFraming({ kind, mass, stiffness, amplitude, length, gravity }),
    [kind, mass, stiffness, amplitude, length, gravity],
  );
  const title = EXPERIMENTS.find((item) => item.kind === kind)!.title;
  const change = (patch: Partial<OscillationSettings>) =>
    restart({ ...s, ...patch });
  const fields: {
    key: 'mass' | 'length' | 'stiffness' | 'angle' | 'amplitude' | 'gravity';
    label: string;
    unit: string;
    min: number;
    max: number;
    step: number;
    digits: number;
  }[] = [
    {
      key: 'mass',
      label: 'Mass',
      unit: 'kg',
      min: 0.2,
      max: 3,
      step: 0.1,
      digits: 1,
    },
    pendulum
      ? {
          key: 'length',
          label: 'String length',
          unit: 'm',
          min: 0.5,
          max: 2,
          step: 0.05,
          digits: 2,
        }
      : {
          key: 'stiffness',
          label: 'Spring stiffness',
          unit: 'N/m',
          min: 5,
          max: 40,
          step: 1,
          digits: 0,
        },
    pendulum
      ? {
          key: 'angle',
          label: 'Release angle',
          unit: '°',
          min: 5,
          max: 60,
          step: 1,
          digits: 0,
        }
      : {
          key: 'amplitude',
          label: 'Initial displacement',
          unit: 'm',
          min: 0.05,
          max: 0.4,
          step: 0.01,
          digits: 2,
        },
    ...(kind === 'horizontal'
      ? []
      : [
          {
            key: 'gravity' as const,
            label: 'Gravity',
            unit: 'm/s²',
            min: 1,
            max: 20,
            step: 0.01,
            digits: 2,
          },
        ]),
  ];
  return (
    <div className="dancer-experiment spin-demo oscillation-lab">
      <div className="page-heading">
        <div>
          <h1>{title}</h1>
          <p>
            {pendulum
              ? 'Release the bob. Compare a free swing with air resistance.'
              : 'Stretch the spring. Compare lossless motion with damping.'}
          </p>
        </div>
      </div>
      <nav
        className="oscillation-experiments"
        aria-label="Oscillation experiments"
      >
        {EXPERIMENTS.map((item) => (
          <a
            key={item.kind}
            href={`#/experiments/${item.id}`}
            aria-current={kind === item.kind ? 'page' : undefined}
          >
            {item.title}
          </a>
        ))}
      </nav>
      <div className="workspace">
        <aside
          className="setup-panel spin-demo-controls"
          aria-label="Oscillation setup"
        >
          <h2>Release setup</h2>
          {fields.map(({ key, label, unit, min, max, step, digits }) => (
            <label
              className="dancer-mode"
              key={key}
              htmlFor={`oscillation-${key}`}
            >
              <span className="spin-range-label">
                {label}
                <output>
                  {f(s[key], digits)} {unit}
                </output>
              </span>
              <input
                className="spin-range"
                id={`oscillation-${key}`}
                aria-label={label}
                type="range"
                min={min}
                max={max}
                step={step}
                value={s[key]}
                onChange={(event) =>
                  change({ [key]: event.target.valueAsNumber })
                }
              />
            </label>
          ))}
          <div className="oscillation-resistance">
            {pendulum ? (
              <label
                className="dancer-mode oscillation-air-control"
                htmlFor="oscillation-air-resistance"
              >
                <span className="spin-range-label">
                  Air resistance
                  <output data-testid="oscillation-air-value">
                    {f(s.dragCoefficient, 2)} N·s/m
                  </output>
                </span>
                <input
                  id="oscillation-air-resistance"
                  className="spin-range"
                  aria-label="Air resistance"
                  type="range"
                  min="0"
                  max={MAX_PENDULUM_AIR_RESISTANCE}
                  step="0.01"
                  value={s.dragCoefficient}
                  onChange={(event) =>
                    changeAirResistance(event.target.valueAsNumber)
                  }
                />
                <span className="oscillation-air-scale">
                  <span>None</span>
                  <span>More</span>
                </span>
              </label>
            ) : (
              <>
                <label>
                  <input
                    type="checkbox"
                    checked={resistance}
                    onChange={(event) =>
                      change({
                        dampingRatio: event.target.checked
                          ? SPRING_DAMPING[springStrength]
                          : 0,
                      })
                    }
                  />
                  Damping
                </label>
                {resistance ? (
                  <label className="oscillation-strength">
                    <span className="sr-only">Resistance strength</span>
                    <select
                      aria-label="Resistance strength"
                      value={springStrength}
                      onChange={(event) => {
                        const value = event.target
                          .value as keyof typeof SPRING_DAMPING;
                        setSpringStrength(value);
                        change({ dampingRatio: SPRING_DAMPING[value] });
                      }}
                    >
                      <>
                        <option value="light">Light damping</option>
                        <option value="critical">Critical damping</option>
                        <option value="strong">Strong damping</option>
                      </>
                    </select>
                  </label>
                ) : (
                  <span className="oscillation-lossless">
                    Frictionless · no energy loss
                  </span>
                )}
              </>
            )}
          </div>
          <div className="oscillation-prediction">
            <span>
              {pendulum ? 'Undamped reference period' : 'Predicted period'}
            </span>
            <output data-testid="oscillation-predicted">
              {predicted === null ? 'No oscillation' : `${f(predicted, 3)} s`}
            </output>
          </div>
          <SimulationControls
            settingsOnly
            allowSpeed
            onReset={() => {
              setSpringStrength('light');
              restart(defaultOscillationSettings(kind));
            }}
          />
        </aside>
        <SpinDemoViewport
          title={`Interactive 3D ${title.toLowerCase()} experiment`}
          status={
            complete
              ? 'Trial complete'
              : running
                ? pendulum && pendulumAtEquilibrium(reading)
                  ? 'At equilibrium'
                  : 'Running'
                : reading.time > 0
                  ? 'Paused'
                  : 'Ready to release'
          }
          center={framing.center}
          frameWidth={framing.width}
          frameHeight={framing.height}
          initialView="Front"
          actions={
            <>
              <SimulationRunButton
                ready
                startLabel={complete ? 'Replay trial' : 'Release'}
                complete={complete}
                onReplay={() => restart(s, true)}
              />
              <button className="secondary-button" onClick={() => restart(s)}>
                Reset trial
              </button>
            </>
          }
        >
          {(vectors) => (
            <OscillationScene
              settings={s}
              getTrial={getTrial}
              advance={advance}
              publish={publish}
              vectors={vectors}
            />
          )}
        </SpinDemoViewport>
      </div>
      <div className="oscillation-caption">
        <span>
          {kind === 'vertical'
            ? `Gravity stretch ${f(gravityStretch(s), 3)} m · displacement from equilibrium`
            : pendulum
              ? 'Length: pivot to bob centre'
              : 'Displacement measured from equilibrium'}
        </span>
        <span>
          {pendulum
            ? 'Air resistance adjusts live. Other changes start a fresh trial.'
            : 'Setup changes start a fresh trial.'}
        </span>
      </div>
      <div
        className="measurements oscillation-measurements"
        aria-label="Oscillation measurements"
      >
        <Measurement
          label={pendulum ? 'Angle θ' : 'Displacement x'}
          value={f(values.position, pendulum ? 1 : 3)}
          unit={pendulum ? '°' : 'm'}
          testId="oscillation-position"
        />
        <Measurement
          label="Speed"
          value={f(values.speed, 3)}
          unit="m/s"
          testId="oscillation-speed"
        />
        <Measurement
          label="Measured period"
          value={values.period === null ? '—' : f(values.period, 3)}
          unit="s"
          testId="oscillation-period"
        />
        <Measurement
          label="Mechanical energy"
          value={f(displayedEnergy, 3)}
          unit="J"
          testId="oscillation-energy"
        />
      </div>
      <OscillationChart
        reading={reading}
        history={history.current}
        duration={duration}
      />
      <details className="physics-details">
        <summary>Model details</summary>
        <div>
          <p>
            {pendulum
              ? 'θ̈ = −(g/ℓ) sin θ − (b/m) θ̇. A point bob on a taut, massless string; no pivot friction. Air resistance uses a linear viscous approximation, F = −b v, appropriate for demonstrating low-speed damping.'
              : 'm ẍ + b ẋ + kx = 0. The ideal massless spring can stretch or compress. Damping is viscous resistance, F = −b v.'}
          </p>
          <p>
            {pendulum
              ? `Air resistance b = ${f(s.dragCoefficient, 2)} N·s/m. Changing it preserves motion and elapsed time. Zero gives a lossless swing. The ideal reference period includes the full release angle; the measured period can change as the swing decays.`
              : `Damping ratio ζ = ${f(s.dampingRatio, 2)} · b = ${f(dampingCoefficient(s), 2)} N·s/m. Light damping oscillates; critical and strong damping return without overshooting.`}
          </p>
          {kind === 'vertical' && (
            <p>
              Gravity shifts equilibrium by mg/k. Energy includes elastic and
              gravitational potential, with zero at equilibrium. Positive x
              points down. The spring stays attached when compressed.
            </p>
          )}
          <p>
            Energy dissipated:{' '}
            <output data-testid="oscillation-dissipated">
              {f(values.dissipated, 3)}
            </output>{' '}
            J. Amber: restoring force
            {kind === 'vertical' ? ' (spring + gravity)' : ''}. Teal: velocity.
            Measured period uses two equilibrium crossings in the same
            direction.{' '}
            {pendulum
              ? 'The pendulum runs until you pause or reset it. The graph shows a rolling time window. “At equilibrium” means motion is below the readout resolution; the solver continues without snapping to zero.'
              : 'Each trial records eight ideal periods.'}
          </p>
          <a
            href={
              pendulum
                ? 'https://openstax.org/books/university-physics-volume-1/pages/15-4-pendulums'
                : 'https://openstax.org/books/university-physics-volume-1/pages/15-5-damped-oscillations'
            }
            target="_blank"
            rel="noreferrer"
          >
            Physics reference · OpenStax
          </a>
        </div>
      </details>
    </div>
  );
}

export function HorizontalSpringPage() {
  return <OscillationPage kind="horizontal" />;
}
export function VerticalSpringPage() {
  return <OscillationPage kind="vertical" />;
}
export function SimplePendulumPage() {
  return <OscillationPage kind="pendulum" />;
}
