import { useCallback, useEffect, useRef, useState } from 'react';
import {
  advanceOscillation,
  createOscillationTrial,
  defaultOscillationSettings,
  oscillationGraphWindow,
  setPendulumAirResistance,
  type OscillationKind,
  type OscillationSettings,
} from '../../physics/equations/oscillation';
import { useSimulationStore } from '../../store/simulationStore';

export function useOscillationTrial(kind: OscillationKind) {
  const [reading, setReading] = useState(() =>
    createOscillationTrial(defaultOscillationSettings(kind)),
  );
  const trial = useRef(reading);
  const history = useRef([{ time: 0, q: reading.q }]);
  const getTrial = useCallback(() => trial.current, []);
  const publish = useCallback(() => {
    setReading(trial.current);
    useSimulationStore.getState().reportTime(trial.current.time);
  }, []);
  const restart = useCallback(
    (settings: OscillationSettings, start = false) => {
      trial.current = createOscillationTrial(settings);
      history.current = [{ time: 0, q: trial.current.q }];
      useSimulationStore.getState().setRunning(false);
      publish();
      if (start) useSimulationStore.getState().setRunning(true);
    },
    [publish],
  );
  const advance = useCallback(
    (elapsed: number) => {
      const before = trial.current.time;
      const settings = trial.current.settings;
      const duration = oscillationGraphWindow(settings);
      const remaining =
        settings.kind === 'pendulum'
          ? Infinity
          : Math.max(0, duration - before);
      trial.current = advanceOscillation(
        trial.current,
        Math.min(elapsed, remaining),
      );
      const after = trial.current.time;
      if (
        after - history.current.at(-1)!.time >= 1 / 30 ||
        remaining <= elapsed
      ) {
        history.current.push({ time: after, q: trial.current.q });
        // Retain one sample before the rolling window for a continuous boundary.
        if (settings.kind === 'pendulum') {
          const first = history.current.findIndex(
            (point) => point.time >= after - duration,
          );
          if (first > 1) history.current.splice(0, first - 1);
        }
      }
      if (
        Math.floor(before * 10) !== Math.floor(after * 10) ||
        remaining <= elapsed
      )
        publish();
      if (remaining <= elapsed) useSimulationStore.getState().setRunning(false);
    },
    [publish],
  );
  const changeAirResistance = useCallback(
    (coefficient: number) => {
      trial.current = setPendulumAirResistance(trial.current, coefficient);
      publish();
    },
    [publish],
  );
  useEffect(
    () => () => {
      // The scene flushes its final reading when paused. Clear it before reset
      // so its cleanup cannot restore the previous experiment's clock.
      trial.current = createOscillationTrial(defaultOscillationSettings(kind));
      useSimulationStore.getState().reset();
    },
    [kind],
  );
  return {
    reading,
    history,
    getTrial,
    publish,
    restart,
    changeAirResistance,
    advance,
    duration: oscillationGraphWindow(reading.settings),
  };
}
