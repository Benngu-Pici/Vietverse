import { RACE_COINS } from './economy.js';

export const RACE_SECONDS = 45;
export const RACE_REWARD = { coins: RACE_COINS, seal: 'the5' };
export const RACE_MOORING = { x: 8.25, z: 33.25 };
export const RACE_HALF_WIDTH = 2.15;
export const BOOST_HALF_WIDTH = 1.35;
export const BOOST_FROM = 0.45;
export const BOOST_TO = 3.05;
export const RACE_BOOST = 1.5;

const ROUTE = [
  [8.5, 33], [13, 32], [17, 33], [20, 36], [21.5, 40], [23, 44],
  [21, 48], [17, 51], [12, 51], [7, 51], [3, 49],
];

export const RACE_GATES = ROUTE.map(([x, z], index) => {
  const [prevX, prevZ] = ROUTE[index - 1] ?? ROUTE[index];
  const [nextX, nextZ] = ROUTE[index + 1] ?? ROUTE[index];
  const yaw = Math.atan2(nextX - prevX, nextZ - prevZ);
  return { x, z, yaw, dx: Math.sin(yaw), dz: Math.cos(yaw), boostYaw: Math.atan2(nextX - x, nextZ - z) };
});

export function crossesRaceGate(gate, fromX, fromZ, toX, toZ) {
  const before = (fromX - gate.x) * gate.dx + (fromZ - gate.z) * gate.dz;
  const after = (toX - gate.x) * gate.dx + (toZ - gate.z) * gate.dz;
  if (before > 0 || after <= 0) return false;

  const fraction = -before / (after - before);
  const x = fromX + (toX - fromX) * fraction - gate.x;
  const z = fromZ + (toZ - fromZ) * fraction - gate.z;
  return Math.abs(x * gate.dz - z * gate.dx) < RACE_HALF_WIDTH;
}

export function raceBoostAt(gate, x, z) {
  const dx = Math.sin(gate.boostYaw);
  const dz = Math.cos(gate.boostYaw);
  const along = (x - gate.x) * dx + (z - gate.z) * dz;
  const across = (x - gate.x) * dz - (z - gate.z) * dx;
  return along >= BOOST_FROM && along <= BOOST_TO && Math.abs(across) <= BOOST_HALF_WIDTH;
}
