import type { ExperimentRegistration, LabDefinition } from '../types/catalog';
import { freeFallExperiment } from './free-fall/config';
import { projectileExperiment } from './projectile-motion/config';
import { dancerExperiment } from './angular-momentum/config';

export const labs: readonly LabDefinition[] = [
  {
    id: 'motion',
    title: 'Motion',
    category: 'MECHANICS',
    symbol: '↗',
    description:
      'Explore how position, velocity, and acceleration change as objects move.',
    objectives: [
      'Connect motion to position, velocity, and acceleration.',
      'Change initial conditions and compare measured motion with theory.',
    ],
  },
  {
    id: 'vectors',
    title: 'Vectors',
    category: 'MATHEMATICAL FOUNDATIONS',
    symbol: '⟨ ⟩',
    description:
      'Understand magnitude, direction, components, and how vectors combine.',
    objectives: [
      'Resolve vectors into components.',
      'Interpret addition, dot products, and cross products geometrically.',
    ],
  },
  {
    id: 'rotation',
    title: 'Rotation',
    category: 'MECHANICS',
    symbol: '↻',
    description:
      'Investigate rotating systems, moment of inertia, and angular momentum.',
    objectives: [
      'Relate mass distribution to moment of inertia.',
      'Explore when angular momentum is conserved.',
    ],
  },
  {
    id: 'oscillation',
    title: 'Oscillation',
    category: 'MECHANICS',
    symbol: '∿',
    description:
      'Explore springs, pendulums, and how resistance changes their motion.',
    objectives: [
      'Connect restoring forces to repeated motion and period.',
      'Compare energy conservation with damping and air resistance.',
    ],
  },
];

/** Metadata stays lightweight. An experiment's renderer and physics load only when opened. */
export const experiments: readonly ExperimentRegistration[] = [
  {
    id: 'horizontal-spring',
    labId: 'oscillation',
    title: 'Horizontal spring',
    topic: 'Mass–spring oscillation',
    description:
      'Stretch a spring on a frictionless track, then compare damping strengths.',
    objectives: [
      'Relate mass and stiffness to period.',
      'Compare lossless, light, critical, and strong damping.',
    ],
    measurements: ['Displacement', 'Speed', 'Period', 'Mechanical energy'],
    status: 'available',
    load: () =>
      import('./oscillation/OscillationPage').then((module) => ({
        default: module.HorizontalSpringPage,
      })),
  },
  {
    id: 'vertical-spring',
    labId: 'oscillation',
    title: 'Vertical spring',
    topic: 'Gravity and equilibrium',
    description:
      'Hang a mass from a spring and see how gravity shifts its equilibrium.',
    objectives: [
      'Measure equilibrium stretch mg/k.',
      'Compare vertical and horizontal spring periods and energy loss.',
    ],
    measurements: [
      'Gravity stretch',
      'Displacement',
      'Period',
      'Mechanical energy',
    ],
    status: 'available',
    load: () =>
      import('./oscillation/OscillationPage').then((module) => ({
        default: module.VerticalSpringPage,
      })),
  },
  {
    id: 'simple-pendulum',
    labId: 'oscillation',
    title: 'Simple pendulum',
    topic: 'Pendulum motion',
    description:
      'Change length and release angle, with air resistance on or off.',
    objectives: [
      'Compare length, gravity, and amplitude effects on period.',
      'Observe energy dissipate through air resistance.',
    ],
    measurements: ['Angle', 'Speed', 'Period', 'Mechanical energy'],
    status: 'available',
    load: () =>
      import('./oscillation/OscillationPage').then((module) => ({
        default: module.SimplePendulumPage,
      })),
  },
  {
    id: freeFallExperiment.id,
    labId: 'motion',
    title: 'Free fall',
    topic: 'Kinematics',
    description:
      'Release a cube, change gravity and mass, and measure its fall.',
    objectives: freeFallExperiment.learningObjectives,
    measurements: [
      'Time',
      'Height',
      'Vertical velocity',
      'Acceleration',
      'First-contact time',
    ],
    status: 'available',
    load: () => import('./free-fall/FreeFallPage'),
  },
  {
    id: projectileExperiment.id,
    labId: 'motion',
    title: 'Projectile motion',
    topic: 'Kinematics',
    description:
      'Launch a sphere and explore horizontal and vertical motion together.',
    objectives: projectileExperiment.learningObjectives,
    measurements: [
      'Flight time',
      'Range',
      'Maximum height',
      'Velocity components',
      'Acceleration components',
    ],
    status: 'available',
    load: () => import('./projectile-motion/ProjectilePage'),
  },
  {
    id: 'ballistic-cart',
    labId: 'motion',
    title: 'Ball and moving cart',
    topic: 'Relative motion',
    description:
      'Launch a ball upward from a moving cart and catch it in the same basket.',
    objectives: [
      'Explain why the ball keeps the cart’s horizontal velocity.',
      'Compare a projectile’s path in the ground and cart frames.',
    ],
    measurements: [
      'Ball and cart position',
      'Velocity components',
      'Catch time',
    ],
    status: 'available',
    load: () => import('./ballistic-cart/BallisticCartPage'),
  },
  {
    id: 'vector-lab',
    labId: 'vectors',
    title: 'Vector Mathematics Lab',
    topic: '3D vectors',
    description:
      'Add, subtract, and scale vectors, or calculate their cross and dot products.',
    objectives: [
      'Add, subtract, and scale vectors in 3D.',
      'Use projections to explain the dot product.',
      'Use the right-hand rule and area to explain the cross product.',
    ],
    measurements: [
      'Components',
      'Magnitude',
      'Angle',
      'Projections',
      'Dot product',
      'Cross product',
    ],
    status: 'available',
    load: () => import('./vector-lab/VectorPage'),
  },
  {
    id: 'angular-momentum',
    labId: 'rotation',
    title: dancerExperiment.title,
    topic: 'Rotational dynamics',
    description: dancerExperiment.description,
    objectives: dancerExperiment.learningObjectives,
    measurements: [
      'Radius',
      'Moment of inertia',
      'Angular velocity',
      'Angular momentum',
      'Spin kinetic energy',
    ],
    status: 'available',
    load: () => import('./angular-momentum/DancerPage'),
  },
  {
    id: 'spinning-robot',
    labId: 'rotation',
    title: 'Spinning robot',
    topic: 'Angular momentum transfer',
    description:
      'Add or lift out backpack weights and compare how each changes the spin.',
    objectives: [
      'Observe how moving cargo inward changes rotational inertia.',
      'Check conservation of axial angular momentum during capture.',
    ],
    measurements: [
      'Cargo mass',
      'Moment of inertia',
      'Angular velocity',
      'Angular momentum',
    ],
    status: 'available',
    load: () => import('./angular-momentum/RobotLab'),
  },
  {
    id: 'mass-on-a-string',
    labId: 'rotation',
    title: 'Mass on a string',
    topic: 'Central force',
    description:
      'Pull a string through a tabletop and watch an orbiting puck move inward and speed up.',
    objectives: [
      'Relate a changing radius to tangential speed.',
      'Explain why radial tension produces zero torque about the hole.',
    ],
    measurements: ['Radius', 'Tangential speed', 'Tension', 'Angular momentum'],
    status: 'available',
    load: () => import('./angular-momentum/StringLab'),
  },
  {
    id: 'spring-orbit',
    labId: 'rotation',
    title: 'Mass on a spring',
    topic: 'Elastic central force',
    description: 'Stretch or compress a spring as a puck orbits its anchor.',
    objectives: [
      'Explore how rest length and stiffness change the orbit.',
      'Track energy and angular momentum under a central force.',
    ],
    measurements: [
      'Spring length',
      'Spring force',
      'Angular momentum',
      'Mechanical energy',
    ],
    status: 'available',
    load: () => import('./angular-momentum/SpringOrbitLab'),
  },
  {
    id: 'person-on-a-turntable',
    labId: 'rotation',
    title: 'Person on a turntable',
    topic: 'Angular momentum transfer',
    description:
      'Walk around a platform that can turn freely and compare the two directions of rotation.',
    objectives: [
      'Trace how traction transfers angular momentum between the person and platform.',
      'Compare opposite signed angular momenta.',
    ],
    measurements: [
      'Walking speed',
      'Angular velocities',
      'System angular momentum',
    ],
    status: 'available',
    load: () => import('./angular-momentum/TurntableLab'),
  },
  {
    id: 'bicycle-wheel',
    labId: 'rotation',
    title: 'Spinning bicycle wheel',
    topic: 'Angular momentum reversal',
    description:
      'Flip a spinning bicycle wheel and see how the teacher and platform respond.',
    objectives: [
      'Track vertical angular momentum as a wheel flips.',
      'Compare the response of different turntables.',
    ],
    measurements: ['Axle tilt', 'Platform spin', 'Vertical angular momentum'],
    status: 'available',
    load: () => import('./angular-momentum/WheelFlipLab'),
  },
  {
    id: 'gyroscope',
    labId: 'rotation',
    title: 'Gyroscope',
    topic: 'Torque and precession',
    description:
      'Spin a rotor in gimbals, apply a calibrated lift, or watch gravity drive precession.',
    objectives: [
      'Distinguish spin from precession.',
      'Compare rotors under the same angular impulse.',
    ],
    measurements: [
      'Spin and inertia',
      'Torque',
      'Axle deflection',
      'Precession',
    ],
    status: 'available',
    load: () => import('./angular-momentum/GyroscopeLab'),
  },
];

export const getLab = (id: string) => labs.find((lab) => lab.id === id);
export const getExperiment = (id: string) =>
  experiments.find((experiment) => experiment.id === id);
export const getLabExperiments = (id: string) =>
  experiments.filter((experiment) => experiment.labId === id);
export const labUrl = (id: string) => `#/labs/${id}`;
export const experimentUrl = (id: string) => `#/experiments/${id}`;
