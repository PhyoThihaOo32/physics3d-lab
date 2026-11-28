import { useMemo, useRef, type RefObject } from 'react';
import { Line } from '@react-three/drei';
import { Curve, Vector3, type Group } from 'three';
import {
  gravityStretch,
  measureOscillation,
  SPRING_REST_LENGTH,
  type OscillationSettings,
  type OscillationTrial,
} from '../../physics/equations/oscillation';
import { SceneLabel } from '../../three/labels/SceneLabel';
import { VectorArrow3D } from '../../three/vectors/VectorArrow3D';
import { useRotationFrame } from '../angular-momentum/useRotationFrame';
import { bodySize, OSCILLATION_TOP as TOP } from './oscillationFraming';

class CoilCurve extends Curve<Vector3> {
  constructor() {
    super();
  }
  getPoint(t: number, target = new Vector3()) {
    const fade = Math.min(1, t * 14, (1 - t) * 14);
    return target.set(
      0.065 * Math.cos(t * Math.PI * 24) * fade,
      0.065 * Math.sin(t * Math.PI * 24) * fade,
      t,
    );
  }
}
const coil = new CoilCurve();

function SpringCoil({
  springRef,
  position,
  vertical = false,
  length,
}: {
  springRef: RefObject<Group | null>;
  position: [number, number, number];
  vertical?: boolean;
  length: number;
}) {
  return (
    <group
      position={position}
      rotation={vertical ? [Math.PI / 2, 0, 0] : [0, Math.PI / 2, 0]}
    >
      <group ref={springRef} scale={[1, 1, length]}>
        <mesh castShadow>
          <tubeGeometry args={[coil, 240, 0.012, 8, false]} />
          <meshStandardMaterial
            color="#cad8df"
            metalness={0.72}
            roughness={0.27}
          />
        </mesh>
      </group>
    </group>
  );
}

function Support({
  floor,
  horizontal = false,
}: {
  floor: number;
  horizontal?: boolean;
}) {
  const height = TOP - floor;
  return (
    <group>
      <mesh
        position={[horizontal ? 0.4 : 0, floor - 0.05, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[horizontal ? 2.7 : 1.6, 0.1, 0.85]} />
        <meshStandardMaterial
          color="#2b3b49"
          metalness={0.38}
          roughness={0.46}
        />
      </mesh>
      {!horizontal && (
        <>
          <mesh position={[-0.55, floor + height / 2, -0.23]} castShadow>
            <cylinderGeometry args={[0.028, 0.028, height, 20]} />
            <meshStandardMaterial
              color="#91a5b4"
              metalness={0.7}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[-0.22, TOP + 0.055, -0.13]} castShadow>
            <boxGeometry args={[0.82, 0.09, 0.36]} />
            <meshStandardMaterial
              color="#536c7e"
              metalness={0.5}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[0, TOP + 0.012, 0]}>
            <sphereGeometry args={[0.045, 20, 16]} />
            <meshStandardMaterial color="#e2cd9f" metalness={0.6} />
          </mesh>
        </>
      )}
    </group>
  );
}

export function OscillationScene({
  settings: s,
  getTrial,
  advance,
  publish,
  vectors,
}: {
  settings: OscillationSettings;
  getTrial: () => OscillationTrial;
  advance: (elapsed: number) => void;
  publish: () => void;
  vectors: boolean;
}) {
  const mass = useRef<Group>(null);
  const spring = useRef<Group>(null);
  const string = useRef<Group>(null);
  const pendulum = s.kind === 'pendulum';
  const horizontal = s.kind === 'horizontal';
  const size = bodySize(s);
  const stretch = gravityStretch(s);
  const natural = SPRING_REST_LENGTH;
  const equilibrium = horizontal ? 0.8 : TOP - natural - stretch - size / 2;
  const floor = horizontal
    ? 0.12
    : pendulum
      ? TOP - s.length - 0.3
      : TOP - natural - stretch - s.amplitude - size - 0.25;
  const position = (): [number, number, number] => {
    const { q } = getTrial();
    if (pendulum)
      return [s.length * Math.sin(q), TOP - s.length * Math.cos(q), 0];
    return horizontal
      ? [equilibrium + q, floor + size / 2 + 0.015, 0]
      : [0, equilibrium - q, 0];
  };
  const start = position();
  const arc = useMemo(
    () =>
      Array.from({ length: 65 }, (_, i) => {
        const angle = (((i / 64) * 2 - 1) * s.angle * Math.PI) / 180;
        return [
          s.length * Math.sin(angle),
          TOP - s.length * Math.cos(angle),
          0,
        ] as [number, number, number];
      }),
    [s.angle, s.length],
  );
  useRotationFrame(advance, publish, () => {
    const q = getTrial().q;
    mass.current?.position.set(...position());
    if (spring.current)
      spring.current.scale.z = horizontal ? natural + q : natural + stretch + q;
    if (string.current) string.current.rotation.z = q;
  });
  const basis = (): [number, number, number] => {
    const q = getTrial().q;
    return pendulum
      ? [Math.cos(q), Math.sin(q), 0]
      : horizontal
        ? [1, 0, 0]
        : [0, -1, 0];
  };
  return (
    <>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, floor - 0.11, 0]}
        receiveShadow
      >
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#15242d" roughness={0.88} />
      </mesh>
      <gridHelper
        args={[30, 60, '#354b58', '#233640']}
        position={[0, floor - 0.105, 0]}
      />
      <Support floor={floor} horizontal={horizontal} />
      {horizontal ? (
        <>
          <mesh position={[-0.045 - size / 2, floor + 0.2, 0]} castShadow>
            <boxGeometry args={[0.09, 0.4, 0.39]} />
            <meshStandardMaterial
              color="#617b8d"
              metalness={0.4}
              roughness={0.4}
            />
          </mesh>
          <SpringCoil
            springRef={spring}
            position={[equilibrium - natural - size / 2, start[1], 0]}
            length={natural + getTrial().q}
          />
          <Line
            points={[
              [equilibrium, floor + 0.012, -0.36],
              [equilibrium, floor + 0.012, 0.36],
            ]}
            color="#a3b6c4"
            dashed
            dashSize={0.035}
            gapSize={0.025}
            lineWidth={1.2}
          />
          <SceneLabel
            text="x = 0"
            position={[equilibrium, floor - 0.12, 0.45]}
            size={0.22}
          />
        </>
      ) : pendulum ? (
        <>
          <group
            ref={string}
            position={[0, TOP, 0]}
            rotation={[0, 0, getTrial().q]}
          >
            <mesh position={[0, -s.length / 2, 0]} castShadow>
              <cylinderGeometry args={[0.006, 0.006, s.length, 12]} />
              <meshStandardMaterial color="#d8e0e5" roughness={0.5} />
            </mesh>
          </group>
          <Line
            points={arc}
            color="#718793"
            lineWidth={1}
            dashed
            dashSize={0.04}
            gapSize={0.035}
          />
          <Line
            points={[
              [0, TOP - 0.08, -0.015],
              [0, TOP - s.length - 0.13, -0.015],
            ]}
            color="#607482"
            lineWidth={1}
            dashed
            dashSize={0.04}
            gapSize={0.04}
          />
          <SceneLabel
            text="θ = 0"
            position={[0, TOP - s.length - 0.2, 0.02]}
            size={0.3}
          />
        </>
      ) : (
        <>
          <SpringCoil
            springRef={spring}
            position={[0, TOP, 0]}
            vertical
            length={natural + stretch + getTrial().q}
          />
          {[
            { y: TOP - natural - size / 2, label: 'Rest', dashed: false },
            { y: equilibrium, label: 'Eq.', dashed: true },
          ].map(({ y, label, dashed }) => (
            <group key={label}>
              <Line
                points={[
                  [-0.3, y, 0],
                  [0.46, y, 0],
                ]}
                color="#829ba9"
                lineWidth={1}
                dashed={dashed}
                dashSize={0.035}
                gapSize={0.03}
              />
              <SceneLabel
                text={label}
                position={[
                  0.65,
                  y + (stretch < 0.13 ? (label === 'Rest' ? 0.09 : -0.09) : 0),
                  0,
                ]}
                size={0.32}
              />
            </group>
          ))}
        </>
      )}
      <group ref={mass} position={start}>
        {pendulum ? (
          <>
            <mesh castShadow>
              <sphereGeometry args={[0.075 * Math.cbrt(s.mass), 40, 32]} />
              <meshStandardMaterial
                color="#e9bd82"
                metalness={0.45}
                roughness={0.27}
              />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.076 * Math.cbrt(s.mass), 0.003, 8, 40]} />
              <meshStandardMaterial color="#f6dcb1" metalness={0.5} />
            </mesh>
          </>
        ) : (
          <>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[size, size, size]} />
              <meshStandardMaterial
                color="#dcb584"
                metalness={0.35}
                roughness={0.34}
              />
            </mesh>
            <mesh position={[0, 0, size / 2 + 0.002]}>
              <planeGeometry args={[size * 0.7, size * 0.7]} />
              <meshStandardMaterial
                color="#c69a66"
                metalness={0.25}
                roughness={0.45}
              />
            </mesh>
            <SceneLabel
              text={`${s.mass.toFixed(1)} kg`}
              position={[0, 0, size / 2 + 0.006]}
              size={size * 0.9}
            />
          </>
        )}
      </group>
      <VectorArrow3D
        visible={vectors}
        origin={() => {
          const [x, y, z] = position();
          return [x, y, z + 0.13];
        }}
        vector={() => {
          const force = measureOscillation(getTrial()).restoringForce;
          const direction = basis();
          return direction.map((v) => v * force) as [number, number, number];
        }}
        magnitudeScale={
          0.55 /
          Math.max(
            10,
            pendulum
              ? s.mass * s.gravity * Math.sin((s.angle * Math.PI) / 180)
              : s.stiffness * s.amplitude,
          )
        }
        label="F"
        unit="N"
        category="acceleration"
        color="#edc58f"
        labelSize={0.2}
      />
      <VectorArrow3D
        visible={vectors}
        origin={() => {
          const [x, y, z] = position();
          return [x, y, z + 0.18];
        }}
        vector={() => {
          const velocity = getTrial().v * (pendulum ? s.length : 1);
          return basis().map((v) => v * velocity) as [number, number, number];
        }}
        magnitudeScale={
          0.6 / Math.max(3, Math.sqrt((2 * getTrial().initialEnergy) / s.mass))
        }
        label="v"
        unit="m/s"
        category="velocity"
        color="#a2e4d8"
        labelSize={0.2}
      />
    </>
  );
}
