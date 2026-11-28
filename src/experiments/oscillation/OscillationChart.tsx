import { useEffect, useRef, useState } from 'react';
import type { OscillationTrial } from '../../physics/equations/oscillation';

export function OscillationChart({
  reading,
  history,
  duration,
}: {
  reading: OscillationTrial;
  history: readonly { time: number; q: number }[];
  duration: number;
}) {
  const container = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(736);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      setWidth(Math.max(240, element.clientWidth)),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const pendulum = reading.settings.kind === 'pendulum';
  const amplitude = pendulum
    ? (reading.settings.angle * Math.PI) / 180
    : reading.settings.amplitude;
  const extent = pendulum ? reading.settings.angle : amplitude;
  const start = pendulum ? Math.max(0, reading.time - duration) : 0;
  const x = (t: number) => 52 + ((t - start) / duration) * (width - 68);
  const y = (q: number) => 72 - (q / amplitude) * 49;
  const path = history
    .map(
      (point, i) =>
        `${i ? 'L' : 'M'}${x(point.time).toFixed(2)},${y(point.q).toFixed(2)}`,
    )
    .join(' ');
  return (
    <section
      ref={container}
      className="oscillation-chart"
      aria-label="Recorded oscillation"
    >
      <div className="oscillation-chart-heading">
        <h2>{pendulum ? 'Angle' : 'Displacement'} over time</h2>
        <span>{Math.max(0, reading.crossingCount - 1)} measured cycles</span>
      </div>
      <svg
        viewBox={`0 0 ${width} 158`}
        role="img"
        aria-label={`${pendulum ? 'Angle in degrees' : 'Displacement in metres'} against simulation time in seconds`}
      >
        <title>
          Recorded motion; dashed markers show successive crossings in the same
          direction.
        </title>
        <defs>
          <clipPath id="oscillation-trace-window">
            <rect x="52" y="16" width={Math.max(0, width - 68)} height="112" />
          </clipPath>
        </defs>
        {[23, 72, 121].map((row) => (
          <line
            key={row}
            x1="52"
            x2={width - 16}
            y1={row}
            y2={row}
            className="oscillation-chart-grid"
          />
        ))}
        <line
          x1="52"
          x2="52"
          y1="17"
          y2="126"
          className="oscillation-chart-grid"
        />
        {[extent, 0, -extent].map((value, i) => (
          <text key={i} x="40" y={27 + i * 49} textAnchor="end">
            {pendulum ? value.toFixed(0) : value.toFixed(2)}
          </text>
        ))}
        {[start, start + duration / 2, start + duration].map((t, i) => (
          <text
            key={i}
            x={x(t)}
            y="148"
            textAnchor={i === 2 ? 'end' : i === 0 ? 'start' : 'middle'}
          >
            {t.toFixed(1)} s
          </text>
        ))}
        <g clipPath="url(#oscillation-trace-window)">
          {reading.crossings
            .slice(1)
            .filter((t) => t >= start)
            .map((t) => (
              <line
                key={t}
                x1={x(t)}
                x2={x(t)}
                y1="18"
                y2="125"
                strokeDasharray="3 6"
                className="oscillation-chart-grid"
              />
            ))}
          <path d={path} fill="none" className="oscillation-trace" />
        </g>
        <circle
          cx={x(reading.time)}
          cy={y(reading.q)}
          r="3"
          className="oscillation-chart-point"
        />
      </svg>
      <span className="oscillation-chart-unit">
        {pendulum ? 'θ (°)' : 'x (m)'}
      </span>
    </section>
  );
}
