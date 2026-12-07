import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getNpcAnchor } from '../content/npcAnchors';
import { HERITAGE_SEALS } from '../content/chapters';
import {
  ARCH_THICKNESS, BRIDGES, BUILDINGS_V2, SEA_FLOOR, WORLD_SIZE, bridgeDeckHeight, terrainHeight,
} from './terrain';

const TILE_SIZE = 28;
const TILE_SEGMENTS = 56;
const TILES_PER_SIDE = WORLD_SIZE / TILE_SIZE;
export const DRUM_PLAZA = { x: 0, z: -2, drumRadius: 1.95 };
export const MIST_SHRINE = getNpcAnchor('mist_shrine', 'v2');

const DRUM_SOCKETS = HERITAGE_SEALS.map(({ id, seal }) => {
  const angle = (seal - 1) * Math.PI * 2 / HERITAGE_SEALS.length;
  return { id, x: 1.4 * Math.cos(angle), z: -1.4 * Math.sin(angle) };
});

const SOIL = [
  [-1.45, '#48796c'], [-0.52, '#84a48b'], [-0.10, '#bba67b'],
  [0.18, '#d7bf8c'], [0.50, '#b8b67b'], [0.70, '#839967'], [4.65, '#788867'],
].map(([height, color]) => [height, new T.Color(color)]);

function makeTerrain(segments) {
  const GRID_SIZE = TILES_PER_SIDE * segments + 1;
  const GRID_STEP = TILE_SIZE / segments;
  const heights = new Float32Array(GRID_SIZE * GRID_SIZE);
  for (let z = 0; z < GRID_SIZE; z++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      heights[z * GRID_SIZE + x] = terrainHeight(x * GRID_STEP - WORLD_SIZE / 2, z * GRID_STEP - WORLD_SIZE / 2);
    }
  }
  return Array.from({ length: TILES_PER_SIDE ** 2 }, (_, id) =>
    makeTerrainTile(id % TILES_PER_SIDE, Math.floor(id / TILES_PER_SIDE), heights, segments, GRID_SIZE, GRID_STEP));
}

// Separate bounds cull off-screen land while every tile samples the same heights and edge normals.
function makeTerrainTile(tileX, tileZ, heights, segments, gridSize, gridStep) {
  const startX = tileX * segments;
  const startZ = tileZ * segments;
  const geometry = new T.PlaneGeometry(TILE_SIZE, TILE_SIZE, segments, segments);
  geometry.rotateX(-Math.PI / 2).translate(
    startX * gridStep - WORLD_SIZE / 2 + TILE_SIZE / 2, 0,
    startZ * gridStep - WORLD_SIZE / 2 + TILE_SIZE / 2,
  );
  const pos = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const rock = new T.Color('#958979');
  const color = new T.Color();
  const normal = new T.Vector3();
  const length = segments + 1;
  const heightAt = (x, z) => heights[
    T.MathUtils.clamp(z, 0, gridSize - 1) * gridSize + T.MathUtils.clamp(x, 0, gridSize - 1)
  ];
  for (let i = 0; i < pos.count; i++) {
    const x = startX + i % length;
    const z = startZ + Math.floor(i / length);
    const height = heightAt(x, z);
    pos.setY(i, height);
    normal.set(heightAt(x - 1, z) - heightAt(x + 1, z), 2 * gridStep,
      heightAt(x, z - 1) - heightAt(x, z + 1)).normalize();
    normals.setXYZ(i, normal.x, normal.y, normal.z);
    let stop = 1;
    while (stop < SOIL.length - 1 && height > SOIL[stop][0]) stop++;
    const [low, from] = SOIL[stop - 1];
    const [high, to] = SOIL[stop];
    color.copy(from).lerp(to, T.MathUtils.smoothstep(height, low, high));
    const slope = 1 - normals.getY(i);
    color.lerp(rock, T.MathUtils.smoothstep(slope, 0.06, 0.33) * T.MathUtils.smoothstep(height, 0.28, 1.45));
    const grain = Math.sin(pos.getX(i) * 1.79 + pos.getZ(i) * 0.73) * Math.cos(pos.getZ(i) * 1.37);
    color.multiplyScalar(1 + grain * 0.045 * T.MathUtils.smoothstep(height, SEA_FLOOR, 0.1));
    color.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  return geometry;
}

export function colorPart(parts, geometry, color) {
  const part = geometry.index ? geometry.toNonIndexed() : geometry;
  if (part !== geometry) geometry.dispose();
  part.deleteAttribute('uv');
  const count = part.attributes.position.count;
  const values = new Float32Array(count * 3);
  const tint = new T.Color(color);
  for (let i = 0; i < count; i++) tint.toArray(values, i * 3);
  part.setAttribute('color', new T.BufferAttribute(values, 3));
  parts.push(part);
}

export function finishParts(parts) {
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return geometry;
}

function makeBridges() {
  const parts = [];
  const timbers = ['#9f6e46', '#a97a50', '#b18557', '#99704d'];

  for (const bridge of BRIDGES) {
    const dx = bridge.x1 - bridge.x0;
    const dz = bridge.z1 - bridge.z0;
    const length = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const arch = bridge.type === 'arch';
    const deckDepth = arch ? 0.13 : 0.15;
    const segments = Math.ceil(length / 0.33);
    const intervals = Math.ceil(length / 1.65);
    function point(t, side, height) {
      const x = bridge.x0 + dx * t;
      const z = bridge.z0 + dz * t;
      return new T.Vector3(x + dz / length * side, bridgeDeckHeight(x, z) + height, z - dx / length * side);
    }
    function beam(t0, t1, side, height, width, depth, color, gap = 0) {
      const start = point(t0, side, height);
      const end = point(t1, side, height);
      const span = length * (t1 - t0);
      const rise = end.y - start.y;
      const center = start.lerp(end, 0.5);
      colorPart(parts, new T.BoxGeometry(width, depth, Math.hypot(span, rise) - gap)
        .rotateX(-Math.atan2(rise, span)).rotateY(yaw).translate(center.x, center.y, center.z), color);
    }

    for (let i = 0; i < segments; i++) {
      const start = i / segments;
      const end = (i + 1) / segments;
      beam(start, end, 0, -deckDepth / 2, bridge.halfWidth * 2, deckDepth, timbers[i % timbers.length], 0.013);
      for (const side of [-1, 1]) {
        // Keep the lowest beam above the same clearance used by canRow().
        beam(start, end, side * bridge.halfWidth * 0.81, -0.215, 0.22, 0.19, '#624532', -0.025);
      }
    }
    for (const side of [-1, 1]) {
      const edge = side * (bridge.halfWidth - 0.11);
      for (let i = 0; i <= intervals; i++) {
        const t = i / intervals;
        const rail = point(t, edge, 0);
        colorPart(parts, new T.BoxGeometry(0.14, 0.87, 0.14)
          .rotateY(yaw).translate(rail.x, rail.y + 0.40, rail.z), '#795638');
        colorPart(parts, new T.BoxGeometry(0.18, 0.05, 0.18)
          .rotateY(yaw).translate(rail.x, rail.y + 0.83, rail.z), '#9c7a3c');
        if (i === intervals) continue;
        for (const [height, width, depth, color] of [[0.73, 0.115, 0.10, '#80583a'], [0.43, 0.047, 0.049, '#bd9a70']]) {
          beam(t, (i + 1) / intervals, edge, height, width, depth, color, -0.045);
        }
      }
      for (const t of arch ? [0.07, 0.93] : [0.12, 0.48, 0.85]) {
        const top = point(t, side * bridge.halfWidth * 0.78, -ARCH_THICKNESS + 0.04);
        const bottom = terrainHeight(top.x, top.z) - 0.19;
        if (top.y <= bottom) continue;
        colorPart(parts, new T.BoxGeometry(0.30, top.y - bottom, 0.31)
          .rotateY(yaw).translate(top.x, (top.y + bottom) / 2, top.z), '#6b5540');
      }
    }
  }
  return finishParts(parts);
}

function makePlaza() {
  const parts = [];
  const { x, z, drumRadius } = DRUM_PLAZA;
  const ground = terrainHeight(x, z);
  const top = ground + 0.36;
  const disk = (radius, depth, y, color, cx = x, cz = z) => colorPart(
    parts, new T.CylinderGeometry(radius, radius, depth, 56).translate(cx, y, cz), color,
  );
  const ring = (inner, outer, y, color) => colorPart(
    parts, new T.RingGeometry(inner, outer, 72).rotateX(-Math.PI / 2).translate(x, y, z), color,
  );
  disk(5.05, 0.12, ground - 0.035, '#a99a7f');
  ring(4.53, 4.84, ground + 0.029, '#c8ba9a');
  ring(4.51, 4.54, ground + 0.030, '#887451');
  ring(2.12, 2.30, ground + 0.030, '#8b7657');
  disk(drumRadius, 0.30, top - 0.185, '#725335');

  // Openings in the bronze top reveal seven darker recessed sockets below.
  const plate = new T.Shape().absarc(0, 0, drumRadius, 0, Math.PI * 2, false);
  for (const socket of DRUM_SOCKETS) {
    plate.holes.push(new T.Path().absarc(socket.x, -socket.z, 0.23, 0, Math.PI * 2, true));
    disk(0.237, 0.012, top - 0.025, '#442e24', x + socket.x, z + socket.z);
    colorPart(parts, new T.RingGeometry(0.23, 0.265, 24)
      .rotateX(-Math.PI / 2).translate(x + socket.x, top + 0.002, z + socket.z), '#d2ad69');
  }
  colorPart(parts, new T.ShapeGeometry(plate, 32).rotateX(-Math.PI / 2).translate(x, top, z), '#9c7a3c');
  ring(1.81, 1.90, top + 0.002, '#c9a76b');
  ring(1.04, 1.08, top + 0.002, '#64472e');
  ring(0.91, 0.96, top + 0.002, '#d2ad69');
  const sun = new T.Shape();
  for (let i = 0; i < 24; i++) {
    const angle = i * Math.PI / 12;
    const radius = i % 2 === 0 ? 0.87 : 0.29;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) sun.moveTo(px, py);
    else sun.lineTo(px, py);
  }
  sun.closePath();
  colorPart(parts, new T.ShapeGeometry(sun).rotateX(-Math.PI / 2).translate(x, top + 0.003, z), '#ddbc80');
  return finishParts(parts);
}

const STONE = '#8d8777';
const LACQUER = '#8e191b';
const BRONZE = '#9c7a3c';
const JADE = '#235c47';
const PAPER = '#f5efe4';
const HEARTWOOD = '#593c2c';

function box(parts, color, x, y, z, width, height, depth, rotationX = 0, rotationZ = 0) {
  colorPart(parts, new T.BoxGeometry(width, height, depth)
    .rotateX(rotationX).rotateZ(rotationZ).translate(x, y, z), color);
}

function tier(parts, color, x, y, z, top, bottom, height, sides = 12) {
  colorPart(parts, new T.CylinderGeometry(top, bottom, height, sides).translate(x, y, z), color);
}

function beamBetween(parts, color, start, end, width, depth) {
  const axis = new T.Vector3().subVectors(end, start);
  const rotation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.clone().normalize());
  const center = new T.Vector3().lerpVectors(start, end, 0.5);
  colorPart(parts, new T.BoxGeometry(width, axis.length(), depth)
    .applyQuaternion(rotation).translate(center.x, center.y, center.z), color);
}

// Three pitches give the tiled eaves a shallow curve and retain an open silhouette.
function tiledRoof(parts, x, y, z, width, depth, rise, tile, trim) {
  const profile = [[0, 1], [0.36, 0.49], [0.73, 0.12], [1, 0]];
  for (const side of [-1, 1]) {
    for (let row = 1; row < profile.length; row++) {
      const [prevZ, prevY] = profile[row - 1];
      const [nextZ, nextY] = profile[row];
      const span = (nextZ - prevZ) * depth / 2;
      const fall = (prevY - nextY) * rise;
      const slope = Math.atan2(fall, span) * side;
      const rowY = y + (prevY + nextY) * rise / 2;
      const rowZ = z + side * (prevZ + nextZ) * depth / 4;
      const length = Math.hypot(span, fall) + 0.035;
      box(parts, tile, x, rowY, rowZ, width, 0.12, length, slope);
      const columns = Math.round(width / 0.33);
      for (let column = 0; column <= columns; column++) {
        const tileX = x + (column / columns - 0.5) * (width - 0.12);
        box(parts, column % 3 ? trim : tile, tileX, rowY + 0.067, rowZ, 0.06, 0.065, length, slope);
      }
    }
    box(parts, HEARTWOOD, x, y - 0.075, z + side * depth / 2, width + 0.1, 0.12, 0.17);
  }
  box(parts, trim, x, y + rise + 0.105, z, width + 0.22, 0.16, 0.23);
  for (const side of [-1, 1]) {
    box(parts, trim, x + side * width * 0.54, y + rise + 0.2, z, 0.49, 0.11, 0.21, 0, side * 0.44);
    for (const end of [-1, 1]) {
      box(parts, trim, x + side * width * 0.52, y + 0.075, z + end * depth / 2, 0.42, 0.10, 0.20, 0, side * 0.30);
    }
  }
}

function makeBambooHill() {
  const parts = [];
  const gateZ = -29.4;
  const spring = terrainHeight(0, gateZ) + 2.23;
  const archRadius = 1.66;
  const archOuter = 2.21;
  for (const side of [-1, 1]) {
    const pierX = side * 2.38;
    const base = terrainHeight(pierX, gateZ) - 0.21;
    box(parts, STONE, pierX, (base + spring) / 2, gateZ, 1.44, spring - base, 1.56);
    for (let course = 1; course < 5; course++) {
      const y = base + course * (spring - base) / 5;
      box(parts, course % 2 ? '#ada28a' : '#756e60', pierX, y, gateZ + 0.75, 1.47, 0.17, 0.14);
    }
    box(parts, '#7d8364', pierX, spring, gateZ, 1.55, 0.23, 1.69);
    const spandrel = new T.Shape();
    spandrel.moveTo(side * archOuter, 0);
    spandrel.lineTo(side * 3.10, 0);
    spandrel.lineTo(side * 3.10, 2.21);
    spandrel.lineTo(0, 2.21);
    spandrel.absarc(0, 0, archOuter, Math.PI / 2, side > 0 ? 0 : Math.PI, side > 0);
    spandrel.closePath();
    colorPart(parts, new T.ExtrudeGeometry(spandrel, { depth: 1.45, bevelEnabled: false, curveSegments: 16 })
      .translate(0, spring, gateZ - 0.725), STONE);
  }
  // Separate voussoirs leave the central ramp open through the stone gate.
  for (let i = 0; i < 11; i++) {
    const a = i * Math.PI / 11;
    const b = (i + 1) * Math.PI / 11 + 0.013;
    const section = new T.Shape();
    section.moveTo(Math.cos(a) * archRadius, Math.sin(a) * archRadius);
    section.absarc(0, 0, archRadius, a, b, false);
    section.lineTo(Math.cos(b) * archOuter, Math.sin(b) * archOuter);
    section.absarc(0, 0, archOuter, b, a, true);
    section.closePath();
    colorPart(parts, new T.ExtrudeGeometry(section, { depth: 1.48, bevelEnabled: false, curveSegments: 4 })
      .translate(0, spring, gateZ - 0.74), i % 3 ? STONE : '#a49a82');
  }
  box(parts, STONE, 0, spring + 2.22, gateZ, 6.22, 0.48, 1.56);
  box(parts, HEARTWOOD, 0, spring + 2.26, gateZ + 0.81, 1.81, 0.34, 0.08);
  box(parts, BRONZE, 0, spring + 2.26, gateZ + 0.86, 1.63, 0.18, 0.034);
  tiledRoof(parts, 0, spring + 2.5, gateZ, 6.7, 2.7, 1.07, '#96574b', '#b67e60');

  const lookoutZ = -54.6;
  const summit = terrainHeight(0, lookoutZ);
  box(parts, STONE, 0, summit - 0.04, lookoutZ, 4.9, 0.20, 3.8);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const x = side * 1.94;
      const z = lookoutZ + end * 1.39;
      box(parts, STONE, x, summit + 0.20, z, 0.49, 0.31, 0.49);
      tier(parts, LACQUER, x, summit + 1.62, z, 0.12, 0.16, 2.69, 8);
      box(parts, BRONZE, x, summit + 2.80, z, 0.33, 0.17, 0.33);
    }
    box(parts, HEARTWOOD, side * 1.95, summit + 2.97, lookoutZ, 0.25, 0.25, 3.35);
  }
  tiledRoof(parts, 0, summit + 3.14, lookoutZ, 5.5, 4.5, 1.16, JADE, '#517c62');
  box(parts, HEARTWOOD, 0, summit + 4.20, lookoutZ, 2.71, 0.55, 1.35);
  tiledRoof(parts, 0, summit + 4.43, lookoutZ, 3.18, 2.47, 0.72, JADE, '#62896b');
  tier(parts, BRONZE, 0, summit + 5.44, lookoutZ, 0.025, 0.16, 0.37, 8);
  return finishParts(parts);
}

function makeEastHeadland() {
  const parts = [];
  const { x, z } = BUILDINGS_V2.find(({ id }) => id === 'lighthouse_tower');
  const ground = terrainHeight(x, z);
  tier(parts, STONE, x, ground + 0.10, z, 1.84, 1.88, 0.72);
  tier(parts, '#a99b83', x, ground + 0.51, z, 1.72, 1.77, 0.16);
  tier(parts, PAPER, x, ground + 1.66, z, 1.34, 1.54, 2.2);
  tier(parts, '#a4463d', x, ground + 3.48, z, 1.19, 1.34, 1.44);
  tier(parts, PAPER, x, ground + 5.34, z, 1.04, 1.19, 2.28);
  tier(parts, '#a4463d', x, ground + 6.70, z, 1.22, 1.04, 0.44);
  tier(parts, STONE, x, ground + 7.02, z, 1.52, 1.36, 0.26);
  tier(parts, HEARTWOOD, x, ground + 7.19, z, 1.55, 1.55, 0.09);
  tier(parts, '#58776b', x, ground + 7.87, z, 0.91, 0.94, 1.29, 8);
  tier(parts, '#735b44', x, ground + 8.65, z, 1.27, 1.30, 0.23);
  tier(parts, JADE, x, ground + 9.06, z, 0.21, 1.27, 0.62);
  tier(parts, BRONZE, x, ground + 9.54, z, 0.025, 0.18, 0.39, 8);
  box(parts, HEARTWOOD, x - 1.34, ground + 1.27, z + 0.48, 0.20, 1.64, 0.66, 0, -0.06);
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const next = angle + Math.PI / 6;
    const railPoint = (a) => new T.Vector3(x + Math.cos(a) * 1.43, ground + 7.72, z + Math.sin(a) * 1.43);
    const post = railPoint(angle);
    tier(parts, BRONZE, post.x, post.y - 0.25, post.z, 0.027, 0.033, 0.55, 5);
    beamBetween(parts, '#664d36', post, railPoint(next), 0.048, 0.048);
  }
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    tier(parts, BRONZE, x + Math.cos(angle) * 0.93, ground + 7.92,
      z + Math.sin(angle) * 0.93, 0.038, 0.046, 1.35, 6);
  }
  return finishParts(parts);
}

function makeShipwreck() {
  const parts = [];
  const x = 34.6;
  const z = -6.75;
  const y = terrainHeight(x, z) + 0.26;
  const timbers = ['#6b5842', '#7e6348', '#9a7b55', '#5a5140'];
  const frames = [
    [-2.8, 0.09, 0.01, 0.42], [-2.15, 0.56, -0.23, 0.45], [-1.35, 0.87, -0.30, 0.50],
    [-0.50, 0.92, -0.33, 0.48], [0.36, 0.88, -0.30, 0.41], [1.2, 0.73, -0.22, 0.35],
  ];
  const hullPoint = ([along, breadth, keel, gunwale], side, height) =>
    new T.Vector3(along, T.MathUtils.lerp(keel, gunwale, height), side * breadth * Math.sqrt(height));
  for (const side of [-1, 1]) {
    for (let i = 1; i < frames.length; i++) {
      const frame = frames[i];
      for (let j = 0; j < 3; j++) {
        const start = hullPoint(frame, side, j / 3);
        const end = hullPoint(frame, side, (j + 1) / 3);
        if (i === frames.length - 1 && j === 2) end.y += 0.18;
        beamBetween(parts, timbers[0], start, end, 0.10, 0.10);
      }
      for (let plank = 1; plank <= 4; plank++) {
        if (plank === 4 && (i === 5 || (side === 1 && i > 2))) continue;
        const height = plank / 4;
        beamBetween(parts, timbers[(i + plank) % timbers.length],
          hullPoint(frames[i - 1], side, height), hullPoint(frame, side, height), 0.17, 0.13);
      }
    }
  }
  beamBetween(parts, timbers[3], new T.Vector3(-2.9, -0.03, 0), new T.Vector3(1.62, -0.27, 0), 0.20, 0.22);
  beamBetween(parts, timbers[2], new T.Vector3(-0.8, -0.24, 0), new T.Vector3(-0.21, 1.43, 0.22), 0.16, 0.16);
  for (const offset of [1.57, 1.85, 2.19]) {
    box(parts, timbers[2], offset, -0.17, (offset - 1.4) * 0.8, 0.67, 0.11, 0.22, 0.24, -0.28);
  }
  return finishParts(parts).rotateX(-0.38).rotateY(0.27).translate(x, y, z);
}

function makeMarketLandings() {
  const parts = [];
  for (const bridge of BRIDGES.filter(({ type }) => type === 'boardwalk')) {
    const yaw = Math.atan2(bridge.x1 - bridge.x0, bridge.z1 - bridge.z0);
    const x = T.MathUtils.lerp(bridge.x0, bridge.x1, 0.37);
    const z = T.MathUtils.lerp(bridge.z0, bridge.z1, 0.37);
    const y = bridgeDeckHeight(x, z);
    const shelter = [];
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        const postX = side * (bridge.halfWidth - 0.10);
        box(shelter, HEARTWOOD, postX, 1.26, end * 1.09, 0.15, 2.66, 0.15);
        box(shelter, '#a88458', postX, 2.24, end * 1.09, 0.21, 0.14, 0.22);
      }
      box(shelter, '#8b6747', side * 1.14, 2.58, 0, 0.16, 0.18, 2.6);
    }
    // Woven reed panels leave the deck and rail edges clear for walking.
    for (const end of [-1, 1]) {
      for (let i = 0; i < 15; i++) {
        const color = ['#b4996e', '#d2b98b', '#c5a97a'][i % 3];
        box(shelter, color, (i - 7) * 0.198, 2.79, end * 0.73, 0.201, 0.08, 1.60, end * 0.30);
      }
      box(shelter, end > 0 ? LACQUER : JADE, 0, 2.52, end * 1.48, 2.97, 0.21, 0.055);
    }
    box(shelter, '#8b6747', 0, 3.04, 0, 3.10, 0.13, 0.19);
    for (const piece of shelter) parts.push(piece.rotateY(yaw).translate(x, y, z));
  }
  const hut = getNpcAnchor('south_fishing', 'v2');
  const y = terrainHeight(hut.x, hut.z);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      box(parts, HEARTWOOD, hut.x + side * 1.2, y + 1.08, hut.z + end * 0.94, 0.13, 2.24, 0.13);
    }
    box(parts, '#b4996e', hut.x, y + 2.29, hut.z + side * 0.59, 2.95, 0.12, 1.34, side * 0.34);
    box(parts, '#8b6747', hut.x, y + 2.13, hut.z + side * 1.19, 2.86, 0.11, 0.10);
  }
  box(parts, HEARTWOOD, hut.x, y + 2.53, hut.z, 2.96, 0.12, 0.15);
  box(parts, '#235c47', hut.x, y + 2.05, hut.z + 1.25, 0.86, 0.21, 0.09);
  return finishParts(parts);
}

function makeShrineGate() {
  const parts = [];
  const { x, z, w } = BUILDINGS_V2.find(({ id }) => id === 'mist_shrine_hall');
  const ground = terrainHeight(x, z);
  const gate = [];
  box(gate, '#807968', 0, -0.12, 0, 5.22, 0.33, 2.72);
  box(gate, '#a39c83', 0, 0.04, -0.10, 4.82, 0.16, 2.05);
  for (const side of [-1, 1]) {
    for (const distance of [0.98, 2.25]) {
      box(gate, '#b4aa8c', side * distance, 0.36, 0, 0.58, 0.52, 0.68);
      box(gate, '#74463b', side * distance, 1.56, 0, 0.34, 2.2, 0.51);
      box(gate, '#a08e62', side * distance, 2.37, 0.27, 0.22, 0.15, 0.06);
    }
    box(gate, '#76583e', side * 1.64, 2.71, 0, 1.54, 0.24, 0.71);
    tiledRoof(gate, side * 1.67, 2.86, 0, 1.88, 1.60, 0.57, '#59664e', '#939376');
  }
  box(gate, '#7e4e3e', 0, 2.70, 0, 2.35, 0.34, 0.68);
  box(gate, BRONZE, 0, 2.71, 0.36, 1.12, 0.19, 0.055);
  tiledRoof(gate, 0, 3.01, 0, 2.86, 2.08, 0.91, '#59664e', '#a19a74');
  tier(gate, BRONZE, 0, 4.20, 0, 0.03, 0.16, 0.38, 8);
  // The gate faces the landing and frames the reserved shrine footprint.
  for (const piece of gate) parts.push(piece.rotateY(Math.PI / 2).translate(x + w / 2 - 0.48, ground, z));
  return finishParts(parts);
}

function makeLandmarks() {
  return [
    { name: 'Cổng Cổ Thành Bắc và Đài Vọng Cảnh', geometry: makeBambooHill() },
    { name: 'Tháp Hải Đăng Đông', geometry: makeEastHeadland() },
    { name: 'Xác Thuyền Gỗ Cổ', geometry: makeShipwreck() },
    { name: 'Cầu sàn và mái bến Chợ Nổi', geometry: makeMarketLandings() },
    { name: 'Cổng Miếu Cổ Rồng Lạc Hồng', geometry: makeShrineGate() },
  ];
}

function PlacedSeals({ placedSeals }) {
  const mesh = useRef();
  const material = useRef();
  const sockets = useMemo(() => DRUM_SOCKETS.filter(({ id }) => placedSeals?.[id]), [placedSeals]);
  const lastChange = useRef(null);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const { x, z } = DRUM_PLAZA;
    const top = terrainHeight(x, z) + 0.36;
    const transform = new T.Matrix4();
    sockets.forEach((socket, index) => {
      transform.makeTranslation(x + socket.x, top - 0.006, z + socket.z);
      mesh.current.setMatrixAt(index, transform);
    });
    mesh.current.count = sockets.length;
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
    lastChange.current = null;
  }, [sockets]);
  useFrame(({ clock }) => {
    if (!material.current) return;
    lastChange.current ??= clock.elapsedTime;
    material.current.emissiveIntensity = 0.32 + Math.exp(-2 * (clock.elapsedTime - lastChange.current)) * 0.8;
  });
  if (!sockets.length) return null;
  return (
    <instancedMesh ref={mesh} args={[null, null, DRUM_SOCKETS.length]} name="Mảnh Ấn đã đặt">
      <cylinderGeometry args={[0.213, 0.215, 0.036, 12]} />
      <meshStandardMaterial ref={material} color="#ddbc80" emissive="#c59754" roughness={0.55} />
    </instancedMesh>
  );
}

export default React.memo(function Archipelago({ terrainRef, bridgeRef, placedSeals, shrineReady, low = false }) {
  const tiles = useMemo(() => makeTerrain(low ? 22 : TILE_SEGMENTS), [low]);
  const [bridges, plaza, landmarks] = useMemo(() => [
    makeBridges(), makePlaza(), makeLandmarks(),
  ], []);
  const groundMaterial = useMemo(() => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }), []);
  const landmarkMaterial = useMemo(() => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87 }), []);
  useEffect(() => () => { tiles.forEach((tile) => tile.dispose()); }, [tiles]);
  useEffect(() => () => {
    for (const { geometry } of landmarks) geometry.dispose();
    groundMaterial.dispose();
    landmarkMaterial.dispose();
    bridges.dispose();
    plaza.dispose();
  }, [groundMaterial, bridges, plaza, landmarks, landmarkMaterial]);

  return (
    <>
      <group ref={terrainRef} name="Địa hình quần đảo">
        {tiles.map((geometry, index) => (
          <mesh key={index} geometry={geometry} material={groundMaterial} receiveShadow />
        ))}
      </group>
      <mesh ref={bridgeRef} name="Cầu gỗ quần đảo" geometry={bridges} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.88} />
      </mesh>
      <mesh name="Quảng Trường Trống Đồng Vietverse" geometry={plaza} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.66} metalness={0.16} />
      </mesh>
      <PlacedSeals placedSeals={placedSeals} />
      {shrineReady && (
        <mesh name="Mảnh Ấn Hội An tại Miếu Cổ"
          position={[MIST_SHRINE.x, terrainHeight(MIST_SHRINE.x, MIST_SHRINE.z) + 0.95, MIST_SHRINE.z]}>
          <octahedronGeometry args={[0.23]} />
          <meshStandardMaterial color="#8e191b" emissive="#b75045" emissiveIntensity={0.45} />
        </mesh>
      )}
      {landmarks.map(({ name, geometry }) => (
        <mesh key={name} name={name} geometry={geometry} material={landmarkMaterial} castShadow receiveShadow />
      ))}
    </>
  );
});
