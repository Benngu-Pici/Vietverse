import React, { useEffect, useMemo } from 'react';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  ARCH_THICKNESS, BRIDGES, SEA_FLOOR, WORLD_SIZE, bridgeDeckHeight, terrainHeight,
} from './terrain';

const TILE_SIZE = 28;
const TILE_SEGMENTS = 56;
const TILES_PER_SIDE = WORLD_SIZE / TILE_SIZE;
const GRID_SIZE = TILES_PER_SIDE * TILE_SEGMENTS + 1;
const GRID_STEP = TILE_SIZE / TILE_SEGMENTS;
export const DRUM_PLAZA = { x: 0, z: -2, drumRadius: 1.95 };

const SOIL = [
  [-1.45, '#48796c'], [-0.52, '#84a48b'], [-0.10, '#bba67b'],
  [0.18, '#d7bf8c'], [0.50, '#b8b67b'], [0.70, '#839967'], [4.65, '#788867'],
].map(([height, color]) => [height, new T.Color(color)]);

function makeTerrain() {
  const heights = new Float32Array(GRID_SIZE * GRID_SIZE);
  for (let z = 0; z < GRID_SIZE; z++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      heights[z * GRID_SIZE + x] = terrainHeight(x * GRID_STEP - WORLD_SIZE / 2, z * GRID_STEP - WORLD_SIZE / 2);
    }
  }
  return Array.from({ length: TILES_PER_SIDE ** 2 }, (_, id) =>
    makeTerrainTile(id % TILES_PER_SIDE, Math.floor(id / TILES_PER_SIDE), heights));
}

// Separate bounds cull off-screen land while every tile samples the same heights and edge normals.
function makeTerrainTile(tileX, tileZ, heights) {
  const startX = tileX * TILE_SEGMENTS;
  const startZ = tileZ * TILE_SEGMENTS;
  const geometry = new T.PlaneGeometry(TILE_SIZE, TILE_SIZE, TILE_SEGMENTS, TILE_SEGMENTS);
  geometry.rotateX(-Math.PI / 2).translate(
    startX * GRID_STEP - WORLD_SIZE / 2 + TILE_SIZE / 2, 0,
    startZ * GRID_STEP - WORLD_SIZE / 2 + TILE_SIZE / 2,
  );
  const pos = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const rock = new T.Color('#958979');
  const color = new T.Color();
  const normal = new T.Vector3();
  const length = TILE_SEGMENTS + 1;
  const heightAt = (x, z) => heights[
    T.MathUtils.clamp(z, 0, GRID_SIZE - 1) * GRID_SIZE + T.MathUtils.clamp(x, 0, GRID_SIZE - 1)
  ];
  for (let i = 0; i < pos.count; i++) {
    const x = startX + i % length;
    const z = startZ + Math.floor(i / length);
    const height = heightAt(x, z);
    pos.setY(i, height);
    normal.set(heightAt(x - 1, z) - heightAt(x + 1, z), 2 * GRID_STEP,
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

function colorPart(parts, geometry, color) {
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

function finishParts(parts) {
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
  for (let i = 0; i < 7; i++) {
    const angle = i * Math.PI * 2 / 7;
    const cx = 1.40 * Math.cos(angle);
    const cy = 1.40 * Math.sin(angle);
    plate.holes.push(new T.Path().absarc(cx, cy, 0.23, 0, Math.PI * 2, true));
    disk(0.237, 0.012, top - 0.025, '#442e24', x + cx, z - cy);
    colorPart(parts, new T.RingGeometry(0.23, 0.265, 24)
      .rotateX(-Math.PI / 2).translate(x + cx, top + 0.002, z - cy), '#d2ad69');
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

export default React.memo(function Archipelago({ terrainRef, bridgeRef }) {
  const [tiles, bridges, plaza] = useMemo(() => [makeTerrain(), makeBridges(), makePlaza()], []);
  const groundMaterial = useMemo(() => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }), []);
  useEffect(() => () => {
    for (const tile of tiles) tile.dispose();
    groundMaterial.dispose();
    bridges.dispose();
    plaza.dispose();
  }, [tiles, groundMaterial, bridges, plaza]);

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
    </>
  );
});
