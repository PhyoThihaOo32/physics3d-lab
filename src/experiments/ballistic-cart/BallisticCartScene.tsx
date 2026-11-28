import { useMemo, useRef } from 'react';
import { Line } from '@react-three/drei';
import { DoubleSide, type Group } from 'three';
import {
  BALLISTIC_CART,
  ballisticCartAtTime,
  cartCatchTime,
  type BallisticCartParameters,
} from '../../physics/equations/ballisticCart';
import { VectorArrow3D } from '../../three/vectors/VectorArrow3D';
import { SceneLabel } from '../../three/labels/SceneLabel';
import { useRotationFrame } from '../angular-momentum/useRotationFrame';

export function BallisticCartScene({
  parameters,
  time,
  advance,
  publish,
  cartFrame,
  vectors,
}: {
  parameters: BallisticCartParameters;
  time: () => number;
  advance: (elapsed: number) => void;
  publish: () => void;
  cartFrame: boolean;
  vectors: boolean;
}) {
  const cart = useRef<Group>(null);
  const ball = useRef<Group>(null);
  const wheels = useRef<Group>(null);
  const ground = useRef<Group>(null);
  const guide = useRef<Group>(null);
  const catchTime = cartCatchTime(parameters);
  const duration = catchTime + BALLISTIC_CART.caughtDuration;
  const extent = Math.max(5, parameters.cartSpeed * duration + 2.5);
  const path = useMemo(
    () =>
      Array.from({ length: 100 }, (_, i) => {
        const sample = ballisticCartAtTime(parameters, (catchTime * i) / 99);
        return [cartFrame ? 0 : sample.ballX, sample.height, 0] as [
          number,
          number,
          number,
        ];
      }),
    [parameters, catchTime, cartFrame],
  );
  const origin = () => {
    const current = ballisticCartAtTime(parameters, time());
    return [cartFrame ? 0 : current.ballX, current.height, 0] as const;
  };
  useRotationFrame(advance, publish, () => {
    const current = ballisticCartAtTime(parameters, time());
    const shift = cartFrame ? current.cartX : 0;
    if (cart.current) cart.current.position.x = current.cartX - shift;
    if (ball.current)
      ball.current.position.set(current.ballX - shift, current.height, 0);
    if (ground.current) ground.current.position.x = -shift;
    if (guide.current) {
      guide.current.position.x = current.cartX - shift;
      guide.current.scale.y = Math.max(
        0.001,
        current.height - BALLISTIC_CART.releaseHeight,
      );
      guide.current.visible = !current.caught;
    }
    if (wheels.current) {
      for (const wheel of wheels.current.children)
        wheel.rotation.z = -current.cartX / BALLISTIC_CART.wheelRadius;
    }
  });

  return (
    <>
      <mesh position={[extent / 2, -0.1, 0]} receiveShadow>
        <boxGeometry args={[extent * 3, 0.12, 9]} />
        <meshStandardMaterial color="#15242d" roughness={0.88} />
      </mesh>
      <group ref={ground}>
        <gridHelper
          args={[extent * 3, Math.ceil(extent * 3), '#364956', '#233640']}
          position={[extent / 2, -0.035, 0]}
        />
        <Line
          points={[
            [-1.5, -0.025, 0.7],
            [extent, -0.025, 0.7],
          ]}
          color="#a0b3c2"
          lineWidth={1}
        />
        <SceneLabel
          text="+x"
          position={[extent - 0.25, 0.06, 0.78]}
          size={0.24}
        />
        <SceneLabel text="Launch" position={[0, 0.02, 0.85]} size={0.2} />
      </group>
      <group>
        <Line
          points={path}
          color="#a8bfcc"
          lineWidth={1.3}
          dashed
          dashSize={0.07}
          gapSize={0.06}
        />
      </group>
      <group ref={guide} position={[0, BALLISTIC_CART.releaseHeight, 0]}>
        <Line
          points={[
            [0, 0, 0],
            [0, 1, 0],
          ]}
          color="#92d8c6"
          lineWidth={1}
          transparent
          opacity={0.5}
        />
      </group>
      <group ref={cart}>
        <mesh position={[0, 0.29, 0]} castShadow>
          <boxGeometry args={[0.95, 0.17, 0.57]} />
          <meshStandardMaterial
            color="#8ba9b5"
            metalness={0.3}
            roughness={0.4}
          />
        </mesh>
        <mesh position={[0, 0.39, 0]} castShadow>
          <boxGeometry args={[0.74, 0.065, 0.49]} />
          <meshStandardMaterial color="#556975" />
        </mesh>
        <group ref={wheels}>
          {[-0.32, 0.32].flatMap((x) =>
            [-0.32, 0.32].map((z) => (
              <group
                key={`${x},${z}`}
                position={[x, BALLISTIC_CART.wheelRadius, z]}
              >
                <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <cylinderGeometry
                    args={[
                      BALLISTIC_CART.wheelRadius,
                      BALLISTIC_CART.wheelRadius,
                      0.065,
                      32,
                    ]}
                  />
                  <meshStandardMaterial color="#2c3642" roughness={0.65} />
                </mesh>
                <mesh position={[0.065, 0, Math.sign(z) * 0.04]}>
                  <sphereGeometry args={[0.018, 12, 8]} />
                  <meshStandardMaterial color="#b4d9d5" />
                </mesh>
              </group>
            )),
          )}
        </group>
        <mesh position={[0, 0.53, 0]} castShadow>
          <cylinderGeometry args={[0.095, 0.12, 0.25, 32]} />
          <meshStandardMaterial color="#657d89" metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.69, 0]} castShadow>
          <cylinderGeometry args={[0.23, 0.085, 0.23, 40, 1, true]} />
          <meshStandardMaterial
            color="#84d5bf"
            roughness={0.48}
            side={DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0.805, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.23, 0.014, 10, 40]} />
          <meshStandardMaterial color="#b4ead6" metalness={0.35} />
        </mesh>
      </group>
      <group ref={ball} position={[0, BALLISTIC_CART.releaseHeight, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[BALLISTIC_CART.ballRadius, 32, 24]} />
          <meshStandardMaterial
            color="#efb56f"
            roughness={0.35}
            metalness={0.2}
          />
        </mesh>
      </group>
      <VectorArrow3D
        visible={vectors}
        origin={origin}
        vector={() => [cartFrame ? 0 : parameters.cartSpeed, 0, 0]}
        magnitudeScale={0.17}
        label="vₓ"
        labelSize={0.22}
        unit="m/s"
        category="velocity"
        color="#a4dfc0"
      />
      <VectorArrow3D
        visible={vectors}
        origin={origin}
        vector={() => [0, ballisticCartAtTime(parameters, time()).vy, 0]}
        magnitudeScale={0.16}
        label="vᵧ"
        labelSize={0.22}
        unit="m/s"
        category="component"
        color="#ceb9ed"
      />
    </>
  );
}
