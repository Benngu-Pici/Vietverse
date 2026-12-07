import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { colorPart, finishParts } from './Archipelago';
import { PRINT_SHOP } from './Harbor';
import { bridgeDeckHeight, canRow, isOnBridge, MIST_BARRIER, REGIONS, SKIFF_START_V2, surface, terrainHeight, waveHeight } from './terrain';

const DUMMY = new T.Object3D();
const COLOR = new T.Color();
const trees = [
  [-7.5, 4.9], [-9.2, 3.4], [-11.0, 1.0], [-7.2, -10.0], [-5.5, -11.9],
  [4.3, -12.0], [5.8, -10.5], [7.5, 6.3], [5.5, 6.6], [-4.5, 8.3],
];

// The two batches share the same silhouettes, colours and wind pivots as the individual trees.
function SwayingTrees() {
  const trunks = useRef();
  const leaves = useRef();
  const forest = useMemo(() => {
    const palette = ['#5f7e55', '#6b8c5f', '#7c9966', '#8fa56d', '#99ab74'];
    return trees.map(([x, z], i) => {
      const size = 0.96 + (i % 3) * 0.16;
      const canopy = palette.map((color, j) => {
        const angle = j * 2.35 + i;
        const r = j === 4 ? 0.12 : 0.74;
        const h = j === 4 ? 0.85 : 0.15 + j * 0.18;
        DUMMY.position.set(Math.cos(angle) * r * size, h * size, Math.sin(angle) * r * size);
        DUMMY.rotation.set(0.1 * j, angle, 0.08);
        DUMMY.scale.set(1.18 * size, 0.84 * size, 1.06 * size);
        DUMMY.updateMatrix();
        return { color, local: DUMMY.matrix.clone() };
      });
      if (i % 3 === 0) {
        DUMMY.position.set(0.55 * size, 0.62 * size, 0.48 * size);
        DUMMY.rotation.set(0, 0, 0);
        DUMMY.scale.setScalar(0.334 * size);
        DUMMY.updateMatrix();
        canopy.push({ color: '#df9c9c', local: DUMMY.matrix.clone() });
      }
      return { x, y: surface(x, z), z, size, phase: i * 1.37, canopy };
    });
  }, []);
  const matrix = useMemo(() => new T.Matrix4(), []);
  const count = forest.reduce((n, tree) => n + tree.canopy.length, 0);

  React.useLayoutEffect(() => {
    let leaf = 0;
    forest.forEach(({ x, y, z, size, canopy }, i) => {
      for (let part = 0; part < 2; part++) {
        DUMMY.position.set(x + part * 0.04 * size, y + (part ? 1.35 : 0.25) * size, z);
        DUMMY.rotation.set(0, 0, -part * 0.05);
        DUMMY.scale.set((part ? 0.23 : 0.34) * size, (part ? 2.25 : 0.55) * size, (part ? 0.23 : 0.34) * size);
        DUMMY.updateMatrix();
        trunks.current.setMatrixAt(2 * i + part, DUMMY.matrix);
        trunks.current.setColorAt(2 * i + part, COLOR.set(part ? '#7a5d43' : '#6a503a'));
      }
      for (const layer of canopy) leaves.current.setColorAt(leaf++, COLOR.set(layer.color));
    });
    trunks.current.computeBoundingSphere();
    trunks.current.instanceMatrix.needsUpdate = true;
    trunks.current.instanceColor.needsUpdate = true;
    leaves.current.instanceColor.needsUpdate = true;
  }, [forest]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    let leaf = 0;
    for (const { x, y, z, size, phase, canopy } of forest) {
      DUMMY.position.set(x + 0.08 * size, y + 2.25 * size, z);
      DUMMY.rotation.set(0.028 * Math.cos(t * 1.1 + phase * 0.7), 0,
        0.042 * Math.sin(t * 1.35 + phase) + 0.018 * Math.sin(t * 2.9 + phase * 2.1));
      DUMMY.scale.set(1, 1, 1);
      DUMMY.updateMatrix();
      for (const layer of canopy) {
        matrix.multiplyMatrices(DUMMY.matrix, layer.local);
        leaves.current.setMatrixAt(leaf++, matrix);
      }
    }
    leaves.current.instanceMatrix.needsUpdate = true;
  });

  return <>
    <instancedMesh ref={trunks} args={[null, null, forest.length * 2]} castShadow receiveShadow>
      <cylinderGeometry args={[0.60, 1, 1, 7]} />
      <meshStandardMaterial roughness={0.91} flatShading />
    </instancedMesh>
    <instancedMesh ref={leaves} args={[null, null, count]} castShadow receiveShadow frustumCulled={false}>
      <dodecahedronGeometry args={[0.88, 1]} />
      <meshStandardMaterial roughness={0.84} flatShading />
    </instancedMesh>
  </>;
}

// Instanced swaying river reeds & coastal grass tufts
function SwayingReeds({ low }) {
  const meshRef = useRef();
  const blades = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 42; i++) {
      const bearing = i * Math.PI * 2 / 42;
      const dx = Math.cos(bearing);
      const dz = Math.sin(bearing);
      let radius = 10;
      while (radius < 19 && terrainHeight(dx * radius, dz * radius - 2) > 0.38) radius += 0.3;
      const cx = dx * (radius - 0.6);
      const cz = dz * (radius - 0.6) - 2;
      const cy = terrainHeight(cx, cz);
      if (cy < 0.20 || isOnBridge(cx, cz)) continue;
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2 + i;
        arr.push({
          x: cx + Math.cos(ang) * 0.16,
          y: cy,
          z: cz + Math.sin(ang) * 0.16,
          h: 0.36 + ((i + k) % 4) * 0.11,
          lean: (k - 2) * 0.11,
          yaw: ang,
          phase: cx * 0.35 + cz * 0.2 + k * 0.4,
        });
      }
    }
    return low ? arr.filter((_, index) => index % 2 === 0) : arr;
  }, [low]);

  useEffect(() => {
    const inst = meshRef.current;
    if (!inst) return;
    blades.forEach((_, i) => {
      COLOR.set(i % 3 === 0 ? '#8a9a58' : i % 3 === 1 ? '#72894f' : '#9aa664');
      inst.setColorAt(i, COLOR);
    });
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.boundingSphere = new T.Sphere(new T.Vector3(0, 0.5, -2), 21);
  }, [blades]);

  useFrame(({ clock }) => {
    const inst = meshRef.current;
    if (!inst) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < blades.length; i++) {
      const b = blades[i];
      const sway = 0.16 * Math.sin(t * 2.1 + b.phase) + 0.06 * Math.sin(t * 4.3 + b.phase);
      DUMMY.position.set(b.x, b.y + b.h * 0.42, b.z);
      DUMMY.rotation.set(sway * 0.5, b.yaw, b.lean + sway);
      DUMMY.scale.set(0.085, b.h, 0.085);
      DUMMY.updateMatrix();
      inst.setMatrixAt(i, DUMMY.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, blades.length]} castShadow>
      <coneGeometry args={[0.5, 1, 5]} />
      <meshStandardMaterial roughness={0.88} flatShading />
    </instancedMesh>
  );
}

function groveSites(centers, count, spread) {
  return centers.flatMap(([cx, cz], grove) =>
    Array.from({ length: count }, (_, i) => {
      const angle = 2.399963 * i + grove * 1.7;
      const radius = spread * Math.sqrt((i + 0.3) / count);
      const x = cx + Math.cos(angle) * radius;
      const z = cz + Math.sin(angle) * radius;
      return {
        x, z, y: terrainHeight(x, z), angle,
        scale: 0.76 + ((i * 3 + grove) % 7) * 0.073,
      };
    }).filter(({ x, y, z }) => y > 0.35 && !isOnBridge(x, z)));
}

function makeBamboo() {
  const parts = [];
  const nodeHeight = 0.48;
  for (let i = 0; i < 9; i++) {
    const radius = 0.078 - i * 0.006;
    colorPart(parts, new T.CylinderGeometry(radius - 0.005, radius, nodeHeight, 6, 1, true)
      .translate(0, (i + 0.5) * nodeHeight, 0), i % 3 ? '#718746' : '#899958');
    colorPart(parts, new T.CylinderGeometry(radius + 0.009, radius + 0.012, 0.047, 6)
      .translate(0, (i + 1) * nodeHeight, 0), '#4b6238');
  }
  for (let i = 0; i < 6; i++) {
    const angle = i * 2.399963;
    const y = 2.22 + i * 0.36;
    const reach = 0.94 - i * 0.076;
    colorPart(parts, new T.CylinderGeometry(0.009, 0.017, reach, 5)
      .rotateZ(-1.16).translate(reach * 0.415, y + reach * 0.19, 0).rotateY(angle), '#567140');
    for (let leaf = 0; leaf < 5; leaf++) {
      const side = leaf % 2 === 0 ? 1 : -1;
      const offset = reach * (0.29 + 0.13 * leaf);
      colorPart(parts, new T.OctahedronGeometry(1, 0)
        .scale(0.22 + (leaf % 3) * 0.04, 0.014, 0.067)
        .rotateY(side * 0.64).rotateZ(0.30 - leaf * 0.12)
        .translate(offset, y + offset * 0.40, side * 0.125).rotateY(angle),
      ['#40633f', '#587847', '#77914f'][leaf % 3]);
    }
  }
  return finishParts(parts);
}

function BambooGrove({ low }) {
  const grove = useRef();
  const geometry = useMemo(makeBamboo, []);
  const shoots = useMemo(() => groveSites([
    [-6.5, -31.8], [6.2, -32.7], [-10.2, -38.0], [6.6, -39.8], [-6.3, -45.5],
    [10.0, -45.8], [-10.9, -47.7], [5.2, -49.6],
  ], low ? 4 : 8, 2.1), [low]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  React.useLayoutEffect(() => {
    const mesh = grove.current;
    if (!mesh || !shoots.length) return;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for (let i = 0; i < shoots.length; i++) {
      const { x, y, z, angle, scale } = shoots[i];
      DUMMY.position.set(x, y - 0.06, z);
      DUMMY.rotation.set(0.036, angle, 0.019, 'YXZ');
      DUMMY.scale.set(scale, scale, scale);
      DUMMY.updateMatrix();
      mesh.setMatrixAt(i, DUMMY.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    // Includes the full canopy and its maximum wind displacement.
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 3.3, -40.5), 19);
  }, [shoots]);

  useFrame(({ clock, camera }) => {
    const mesh = grove.current;
    if (!mesh || camera.position.distanceToSquared(mesh.boundingSphere.center) > 95 ** 2) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < shoots.length; i++) {
      const { x, y, z, angle, scale } = shoots[i];
      const phase = x * 0.19 + z * 0.13;
      const gust = Math.sin(t * 1.45 + phase) * 0.061 + Math.sin(t * 2.8 + angle) * 0.022;
      DUMMY.position.set(x, y - 0.06, z);
      DUMMY.rotation.set(0.036 * Math.cos(t * 0.98 + phase), angle, 0.019 + gust, 'YXZ');
      DUMMY.scale.set(scale, scale, scale);
      DUMMY.updateMatrix();
      mesh.setMatrixAt(i, DUMMY.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={grove} name="Rừng Trúc Bắc" args={[geometry, null, shoots.length]} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.88} />
    </instancedMesh>
  );
}

function makeMelaleuca() {
  const parts = [];
  colorPart(parts, new T.CylinderGeometry(0.105, 0.18, 2.35, 7).translate(0, 1.08, 0), '#bbad91');
  colorPart(parts, new T.CylinderGeometry(0.13, 0.19, 0.43, 7).translate(0, 0.13, 0), '#756958');
  for (let i = 0; i < 6; i++) {
    const angle = i * 2.399963;
    const y = 1.54 + i * 0.27;
    const reach = 0.78 - i * 0.075;
    colorPart(parts, new T.CylinderGeometry(0.034, 0.073, 1.02, 6)
      .rotateZ(-0.83).translate(reach * 0.46, y + 0.29, 0).rotateY(angle), '#b6a689');
    colorPart(parts, new T.IcosahedronGeometry(1, 0).scale(0.47, 0.61 + i * 0.035, 0.36)
      .rotateZ(-0.25).translate(reach, y + 0.72, 0).rotateY(angle),
    ['#4c7359', '#5e8261', '#63896f'][i % 3]);
  }
  return finishParts(parts);
}

function makeCoral() {
  const parts = [];
  colorPart(parts, new T.DodecahedronGeometry(1, 0).scale(0.29, 0.12, 0.24)
    .translate(0, 0.065, 0), '#708d78');
  for (let i = 0; i < 5; i++) {
    const angle = i * 2.399963;
    const height = 0.23 + (i % 3) * 0.047;
    const tilt = 0.4 + (i % 3) * 0.19;
    const color = ['#c68476', '#c5a679', '#ad766a'][i % 3];
    colorPart(parts, new T.CylinderGeometry(0.034, 0.061, height, 5)
      .rotateZ(-tilt).translate(0.09, height * 0.5 + 0.06, 0).rotateY(angle), color);
    colorPart(parts, new T.CylinderGeometry(0.018, 0.037, height * 0.64, 5)
      .rotateZ(-1.05).translate(0.17, height * 0.58 + 0.10, 0).rotateY(angle), color);
  }
  return finishParts(parts);
}

function StaticScenery({ name, makeGeometry, sites, castShadow = false }) {
  const batch = useRef();
  const geometry = useMemo(makeGeometry, [makeGeometry]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  React.useLayoutEffect(() => {
    const mesh = batch.current;
    if (!mesh || !sites.length) return;
    sites.forEach(({ x, y, z, angle, scale }, i) => {
      DUMMY.position.set(x, y - 0.07, z);
      DUMMY.rotation.set(0, angle, 0);
      DUMMY.scale.setScalar(scale);
      DUMMY.updateMatrix();
      mesh.setMatrixAt(i, DUMMY.matrix);
      mesh.setColorAt(i, COLOR.setScalar(0.82 + (i % 5) * 0.044));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [sites]);

  return (
    <instancedMesh ref={batch} name={name} args={[geometry, null, sites.length]} castShadow={castShadow} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.91} />
    </instancedMesh>
  );
}

function RegionalVegetation({ low }) {
  const melaleuca = useMemo(() => groveSites([
    [-15.2, 41.7], [-15.4, 45.6], [-11.8, 46.9], [13.9, 40.2], [12.7, 43.5], [4.0, 33.4],
  ], 6, 1.95), []);
  const coral = useMemo(() => [[34, -10.4], [36.3, 15.8]].flatMap(([cx, cz], shelf) =>
    Array.from({ length: 31 }, (_, i) => {
      const angle = i * 2.399963 + shelf;
      const radius = Math.sqrt((i + 0.4) / 31);
      const x = cx + Math.cos(angle) * radius * 5.5;
      const z = cz + Math.sin(angle) * radius * 2.65;
      const y = terrainHeight(x, z);
      return { x, y: y + 0.06, z, angle, scale: Math.min(0.62 + (i % 7) * 0.10, (-y - 0.09) / 0.41) };
    }).filter(({ y, scale }) => y > -1.07 && scale > 0.35)), []);

  return (
    <>
      <BambooGrove low={low} />
      <StaticScenery name="Rạn san hô" makeGeometry={makeCoral} sites={coral} />
      <StaticScenery name="Rừng tràm Nam" makeGeometry={makeMelaleuca} sites={melaleuca} castShadow />
    </>
  );
}

function makeCargoSkiff() {
  const parts = [];
  const hull = new T.SphereGeometry(1, 14, 6, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52)
    .scale(1.66, 0.28, 0.63).translate(0, 0.10, 0);
  colorPart(parts, hull, '#8b6047');
  colorPart(parts, new T.TorusGeometry(1, 0.034, 5, 22).rotateX(Math.PI / 2)
    .scale(1.67, 1, 0.63).translate(0, 0.12, 0), '#644834');
  colorPart(parts, new T.CircleGeometry(1, 22).rotateX(-Math.PI / 2)
    .scale(1.56, 1, 0.56).translate(0, 0.108, 0), '#b68b5a');
  for (const side of [-1, 1]) {
    for (const x of [0.45, 1.14]) {
      colorPart(parts, new T.CylinderGeometry(0.022, 0.033, 0.77, 6)
        .translate(x, 0.49, side * 0.36), '#664834');
    }
    colorPart(parts, new T.BoxGeometry(0.94, 0.06, 0.54)
      .rotateX(side * 0.32).translate(0.79, 0.89, side * 0.25), side > 0 ? '#9d4139' : '#b66c51');
    colorPart(parts, new T.BoxGeometry(0.96, 0.12, 0.045)
      .translate(0.79, 0.76, side * 0.51), '#d1ad76');
  }
  for (const [x, z, tint] of [
    [-0.91, 0, '#b2864b'], [-0.50, -0.22, '#688353'], [-0.48, 0.24, '#a44c3c'], [-0.02, 0.08, '#b6935e'],
  ]) {
    colorPart(parts, new T.CylinderGeometry(0.195, 0.14, 0.14, 8)
      .translate(x, 0.178, z), '#bda074');
    colorPart(parts, new T.TorusGeometry(0.18, 0.022, 5, 8).rotateX(Math.PI / 2)
      .translate(x, 0.248, z), '#966c46');
    for (let i = 0; i < 5; i++) {
      const angle = i * 2.399963;
      colorPart(parts, new T.IcosahedronGeometry(0.069, 0)
        .translate(x + Math.cos(angle) * 0.092, 0.254 + (i % 2) * 0.034, z + Math.sin(angle) * 0.092), tint);
    }
  }
  colorPart(parts, new T.CylinderGeometry(0.028, 0.038, 1.86, 6)
    .rotateZ(0.10).translate(-1.15, 0.97, -0.28), '#805a3a');
  colorPart(parts, new T.BoxGeometry(0.37, 0.25, 0.025)
    .rotateZ(-0.16).translate(-1.39, 1.68, -0.28), '#a34c42');
  return finishParts(parts);
}

// Market boats sit close to the banks, outside the central passage between the islets.
const MARKET_BOATS = [
  { x: -10.62, z: 31.7, yaw: Math.PI / 2, scale: 0.83, tint: '#fff6de' },
  { x: 7.68, z: 31.08, yaw: -Math.PI * 5 / 12, scale: 0.95, tint: '#f5e4c7' },
  { x: -3.95, z: 37.98, yaw: Math.PI, scale: 0.87, tint: '#e4ecd6' },
  { x: 0.05, z: 38.42, yaw: 0.05, scale: 0.94, tint: '#fff2d4' },
  { x: 3.85, z: 38.69, yaw: Math.PI / 2, scale: 0.88, tint: '#e1eadf' },
];

function MarketSkiffs() {
  const batch = useRef();
  const geometry = useMemo(makeCargoSkiff, []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  React.useLayoutEffect(() => {
    const mesh = batch.current;
    if (!mesh || !MARKET_BOATS.length) return;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.boundingSphere = new T.Sphere(new T.Vector3(-2, 0.9, 34), 13.5);
    MARKET_BOATS.forEach(({ tint }, i) => mesh.setColorAt(i, COLOR.set(tint)));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  useFrame(({ clock }) => {
    const mesh = batch.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    MARKET_BOATS.forEach(({ x, z, yaw, scale }, i) => {
      const ripple = t * 1.45 + i * 1.8;
      DUMMY.position.set(x, waveHeight(x, z, t) + 0.037, z);
      DUMMY.rotation.set(Math.sin(ripple) * 0.034, yaw + Math.cos(ripple * 0.58) * 0.043,
        Math.cos(ripple * 1.02) * 0.022, 'YXZ');
      DUMMY.scale.setScalar(scale);
      DUMMY.updateMatrix();
      mesh.setMatrixAt(i, DUMMY.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={batch} name="Ghe hàng Chợ Nổi" args={[geometry, null, MARKET_BOATS.length]} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.85} />
    </instancedMesh>
  );
}

function makeMistCurtain() {
  const segments = 96;
  const { rx, rz } = MIST_BARRIER;
  const geometry = new T.PlaneGeometry(1, 1, segments, 1);
  const position = geometry.attributes.position;
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * Math.PI * 2;
      const rim = row === 0 ? 0.86 : 1;
      position.setXYZ(row * (segments + 1) + i, Math.cos(a) * rx * rim, row === 0 ? 4.4 : -0.11,
        Math.sin(a) * rz * rim);
    }
  }
  geometry.computeBoundingSphere();
  return geometry;
}

function MistCurtain({ moodRef, unlocked }) {
  const mesh = useRef();
  const cover = useRef(unlocked ? 0 : 1);
  const geometry = useMemo(makeMistCurtain, []);
  const material = useMemo(() => new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
    uniforms: {
      uTime: { value: 0 },
      uMist: { value: new T.Color('#d4dbc1') },
      uCover: { value: 1 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vRim;
      varying float vHeight;
      varying float vDistance;
      void main() {
        vec3 p = position;
        vRim = p.xz;
        vHeight = uv.y;
        p.y += uv.y * (sin(p.x * 0.27 + p.z * 0.21 + uTime * 0.67) * 0.41
                      + sin(p.z * 0.48 - uTime * 0.43) * 0.23);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        vDistance = -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uMist;
      uniform float uCover;
      varying vec2 vRim;
      varying float vHeight;
      varying float vDistance;
      void main() {
        float flow = vRim.x * 0.21 + vRim.y * 0.28 - uTime * 0.37;
        float curl = sin(vRim.y * 0.64 + uTime * 0.29) + sin(vRim.x * 0.48 - uTime * 0.31);
        float wisps = sin(flow + curl * 0.64 + vHeight * 12.0) * 0.5 + 0.5;
        float body = smoothstep(0.0, 0.11, vHeight) * (1.0 - smoothstep(0.22, 1.0, vHeight));
        float distanceFade = smoothstep(0.1, 1.6, vDistance);
        float opacity = body * mix(0.21, 0.56, wisps) * distanceFade;
        gl_FragColor = vec4(uMist * mix(0.88, 1.09, wisps), opacity * uCover);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }), []);
  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useFrame(({ clock }, dt) => {
    if (!mesh.current) return;
    cover.current = T.MathUtils.damp(cover.current, unlocked ? 0 : 1, 2.8, dt);
    mesh.current.visible = cover.current > 0.015;
    if (!mesh.current.visible) return;
    mesh.current.scale.setScalar(1 + (1 - cover.current) * 0.12);
    material.uniforms.uCover.value = cover.current;
    material.uniforms.uTime.value = clock.elapsedTime;
    if (moodRef.current) material.uniforms.uMist.value.copy(moodRef.current.fogColor);
  });

  return (
    <mesh ref={mesh} name="Sương Lãng Quên" geometry={geometry} material={material} renderOrder={1}
      position={[MIST_BARRIER.cx, 0, MIST_BARRIER.cz]} />
  );
}

function makeSampanWoodwork() {
  const parts = [
    [new T.BoxGeometry(2.1, 0.07, 0.72).translate(0, -0.02, 0), '#a6754d'],
    ...[-1, 1].map((side) => [
      new T.BoxGeometry(2.3, 0.07, 0.07).translate(0, 0.14, side * 0.48), '#5e3d28',
    ]),
    ...[-0.55, 0.35].map((x) => [
      new T.BoxGeometry(0.28, 0.055, 0.88).translate(x, 0.10, 0), '#b98657',
    ]),
    [new T.CylinderGeometry(0.025, 0.032, 0.9, 6).rotateZ(-0.28).translate(1.18, 0.45, 0), '#5c3d29'],
  ];
  for (const [geometry, color] of parts) {
    const tint = new T.Color(color);
    const count = geometry.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) tint.toArray(colors, i * 3);
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  }
  const geometry = mergeGeometries(parts.map(([part]) => part));
  for (const [part] of parts) part.dispose();
  return geometry;
}

// Buoyant handcrafted Vietnamese sampan boat gently rocking on the river waves
function FloatingSampan({ boatPosRef, moodRef, skiff }) {
  const boatRef = useRef();
  const oarRef = useRef();
  const lanternRef = useRef();
  const lanternMatRef = useRef();
  const lanternLightRef = useRef();
  const woodwork = useMemo(makeSampanWoodwork, []);
  useEffect(() => () => woodwork.dispose(), [woodwork]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const { x: bx, z: bz } = boatPosRef.current;

    // Sample true wave height at 4 points of the hull for authentic buoyancy pitch & roll
    const hCenter = waveHeight(bx, bz, t);
    const hBow = waveHeight(bx + 1.1, bz, t);
    const hStern = waveHeight(bx - 1.1, bz, t);
    const hPort = waveHeight(bx, bz - 0.55, t);
    const hStar = waveHeight(bx, bz + 0.55, t);

    if (boatRef.current) {
      boatRef.current.position.set(bx, hCenter + 0.12, bz);
      boatRef.current.rotation.z = Math.atan2(hBow - hStern, 2.2) * 1.45;
      boatRef.current.rotation.x = Math.atan2(hStar - hPort, 1.1) * 1.35;
      boatRef.current.rotation.y = 0.035 * Math.sin(t * 0.4);
    }
    if (oarRef.current) {
      const { aboard, stroke, rowing } = skiff.current;
      oarRef.current.rotation.z = aboard ? 0.35 + (rowing ? 0.48 * Math.sin(stroke) : 0) : 1.55;
      oarRef.current.rotation.x = aboard ? -0.45 - 0.14 * Math.cos(stroke) : 0;
    }
    if (lanternRef.current) {
      lanternRef.current.rotation.z = -0.08 * Math.sin(t * 1.8) - (boatRef.current?.rotation.z || 0) * 0.8;
      lanternRef.current.rotation.x = 0.07 * Math.cos(t * 1.5);
    }
    const nf = moodRef?.current?.nightFactor ?? 0;
    if (lanternMatRef.current) {
      lanternMatRef.current.emissiveIntensity = 0.35 + nf * 1.85;
    }
    if (lanternLightRef.current) {
      lanternLightRef.current.intensity = nf * 2.8;
    }
  });

  return (
    <group ref={boatRef} name="Thuyền nan" position={[SKIFF_START_V2.x, 0.12, SKIFF_START_V2.z]}>
      {/* Curved wooden sampan hull */}
      <mesh position={[0, 0.05, 0]} scale={[2.8, 0.48, 1.12]} castShadow receiveShadow>
        <sphereGeometry args={[0.5, 12, 8, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52]} />
        <meshStandardMaterial color="#7b5237" roughness={0.86} flatShading side={T.DoubleSide} />
      </mesh>
      <mesh geometry={woodwork} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.89} />
      </mesh>
      {/* Bamboo woven canopy arch at stern */}
      <mesh position={[-0.45, 0.44, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.56, 0.92, 0.58]} castShadow>
        <cylinderGeometry args={[0.85, 0.85, 1, 10, 1, true, 0, Math.PI]} />
        <meshStandardMaterial color="#c9aa76" roughness={0.92} flatShading side={T.DoubleSide} />
      </mesh>
      <group ref={oarRef} position={[0.15, 0.43, 0.37]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.025, 0.035, 1.12, 6]} />
          <meshStandardMaterial color="#8f6340" roughness={0.88} />
        </mesh>
        <mesh position-y={-0.60} scale={[0.13, 0.31, 0.035]}>
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#ae8057" flatShading />
        </mesh>
      </group>
      {/* Curved bow lantern pole + warm red-silk lantern */}
      <group ref={lanternRef} position={[1.34, 0.84, 0]}>
        <mesh position={[0, -0.15, 0]}>
          <sphereGeometry args={[0.14, 10, 8]} />
          <meshStandardMaterial
            ref={lanternMatRef}
            color="#c73c2c"
            emissive="#f2a255"
            emissiveIntensity={0.4}
            roughness={0.5}
          />
        </mesh>
        <mesh position={[0, -0.02, 0]}>
          <cylinderGeometry args={[0.07, 0.08, 0.05, 8]} />
          <meshStandardMaterial color="#3a261c" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.28, 0]}>
          <cylinderGeometry args={[0.07, 0.05, 0.05, 8]} />
          <meshStandardMaterial color="#9c7a3c" roughness={0.6} />
        </mesh>
        <pointLight ref={lanternLightRef} position={[0, -0.16, 0]} color="#f5b368" distance={7.5} decay={2} intensity={0} />
      </group>
    </group>
  );
}

// Swinging traditional lanterns on the bridge & print-shop eaves
function SwingingLanterns({ moodRef }) {
  const lanternRefs = useRef([]);
  const matRefs = useRef([]);
  const bridgeLightRef = useRef();
  const shopLightRef = useRef();

  const { anchors, bridgeLightPos, shopLightPos } = useMemo(() => {
    const shop = PRINT_SHOP;
    const shopY = surface(shop.x, shop.z);
    return {
      anchors: [
        { pos: [-1.49, bridgeDeckHeight(-1.49, 18.13) + 1.55, 18.13], armX: 0.22, color: '#be3428' },
        { pos: [1.49, bridgeDeckHeight(1.49, 19.67) + 1.55, 19.67], armX: -0.22, color: '#e6c281' },
        { pos: [shop.x - 1.32, shopY + 2.52, shop.z + shop.d * 0.56 + 0.14], armX: 0, color: '#be3428' },
        { pos: [shop.x + 1.32, shopY + 2.52, shop.z + shop.d * 0.56 + 0.14], armX: 0, color: '#be3428' },
      ],
      bridgeLightPos: [0, bridgeDeckHeight(0, 18.9) + 1.2, 18.9],
      shopLightPos: [shop.x, shopY + 2.9, shop.z + shop.d * 0.56 + 0.4],
    };
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const nf = moodRef?.current?.nightFactor ?? 0;
    for (let i = 0; i < lanternRefs.current.length; i++) {
      const g = lanternRefs.current[i];
      if (!g) continue;
      g.rotation.z = 0.08 * Math.sin(t * 1.9 + i * 1.3);
      g.rotation.x = 0.05 * Math.cos(t * 1.45 + i * 0.9);
    }
    for (let i = 0; i < matRefs.current.length; i++) {
      const m = matRefs.current[i];
      if (m) m.emissiveIntensity = 0.25 + nf * 1.75;
    }
    if (bridgeLightRef.current) bridgeLightRef.current.intensity = nf * 3.4;
    if (shopLightRef.current) shopLightRef.current.intensity = nf * 3.1;
  });

  return (
    <group>
      {anchors.map((a, idx) => (
        <group key={idx} position={a.pos}>
          {/* Bamboo post extension for bridge lanterns */}
          {a.armX !== 0 && (
            <>
              <mesh position={[0, -0.35, 0]} castShadow>
                <cylinderGeometry args={[0.04, 0.048, 0.8, 6]} />
                <meshStandardMaterial color="#6e5038" roughness={0.9} />
              </mesh>
              <mesh position={[a.armX * 0.5, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.025, 0.025, Math.abs(a.armX) + 0.08, 6]} />
                <meshStandardMaterial color="#6e5038" roughness={0.9} />
              </mesh>
            </>
          )}
          <group
            ref={(el) => {
              lanternRefs.current[idx] = el;
            }}
            position={[a.armX, 0, 0]}
          >
            <mesh position={[0, -0.09, 0]}>
              <cylinderGeometry args={[0.01, 0.01, 0.16, 4]} />
              <meshStandardMaterial color="#3b2b20" />
            </mesh>
            <mesh position={[0, -0.27, 0]} scale={[1, 1.15, 1]}>
              <sphereGeometry args={[0.15, 10, 8]} />
              <meshStandardMaterial
                ref={(el) => {
                  matRefs.current[idx] = el;
                }}
                color={a.color}
                emissive="#f0a250"
                emissiveIntensity={0.3}
                roughness={0.48}
              />
            </mesh>
            <mesh position={[0, -0.45, 0]}>
              <cylinderGeometry args={[0.03, 0.06, 0.09, 6]} />
              <meshStandardMaterial color="#9c7a3c" roughness={0.6} />
            </mesh>
          </group>
        </group>
      ))}
      {/* Warm atmospheric point lights on the south arch bridge & print shop porch at night */}
      <pointLight ref={bridgeLightRef} position={bridgeLightPos} color="#f5b46b" distance={11} decay={2} intensity={0} />
      <pointLight ref={shopLightRef} position={shopLightPos} color="#f4ad62" distance={10} decay={2} intensity={0} />
    </group>
  );
}

// Graceful koi fish swimming visibly just beneath the shallow turquoise water
function SwimmingFish() {
  const bodyBatch = useRef();
  const tailBatch = useRef();
  const transform = useMemo(() => new T.Object3D(), []);
  const school = useMemo(
    () => [
      { cx: -4.2, cz: 16.0, rx: 2.2, rz: 1.1, speed: 0.48, phase: 0.2, color: '#e56a3c', scale: 1.0 },
      { cx: -5.1, cz: 16.8, rx: 1.8, rz: 0.9, speed: 0.56, phase: 2.1, color: '#f2e8d5', scale: 0.85 },
      { cx: 3.1, cz: 16.2, rx: 1.7, rz: 0.8, speed: 0.52, phase: 1.1, color: '#d95734', scale: 0.92 },
      { cx: 8.6, cz: 15.2, rx: 2.3, rz: 1.2, speed: 0.44, phase: 3.4, color: '#e8a855', scale: 1.05 },
      { cx: -9.5, cz: 14.7, rx: 2.5, rz: 1.1, speed: 0.42, phase: 4.5, color: '#e56a3c', scale: 0.95 },
      { cx: 13.7, cz: 11.6, rx: 1.5, rz: 0.7, speed: 0.6, phase: 5.2, color: '#f3e5cf', scale: 0.78 },
    ],
    []
  );

  useEffect(() => {
    if (!bodyBatch.current || !tailBatch.current) return;
    school.forEach((fish, i) => {
      COLOR.set(fish.color);
      bodyBatch.current.setColorAt(i, COLOR);
      tailBatch.current.setColorAt(i, COLOR);
    });
    if (bodyBatch.current.instanceColor) bodyBatch.current.instanceColor.needsUpdate = true;
    if (tailBatch.current.instanceColor) tailBatch.current.instanceColor.needsUpdate = true;
  }, [school]);

  useFrame(({ clock }) => {
    if (!bodyBatch.current || !tailBatch.current) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < school.length; i++) {
      const f = school[i];
      const a = t * f.speed + f.phase;
      // Smooth figure-8 path in the channel
      const x = f.cx + Math.sin(a) * f.rx;
      const z = f.cz + Math.sin(a * 2) * 0.5 * f.rz;
      const vx = Math.cos(a) * f.rx * f.speed;
      const vz = Math.cos(a * 2) * f.rz * f.speed;
      const yaw = Math.atan2(vx, vz);
      const y = -0.09 + 0.02 * Math.sin(t * 2 + i);
      transform.position.set(x, y, z);
      transform.rotation.set(0, yaw, 0);
      transform.scale.set(f.scale * 0.13, f.scale * 0.1, f.scale * 0.36);
      transform.updateMatrix();
      bodyBatch.current.setMatrixAt(i, transform.matrix);
      const tailOffset = f.scale * 0.2;
      transform.position.set(x - Math.sin(yaw) * tailOffset, y, z - Math.cos(yaw) * tailOffset);
      transform.rotation.set(Math.PI / 2, yaw + 0.42 * Math.sin(t * 9.5 + i * 1.7), 0, 'YXZ');
      transform.scale.setScalar(f.scale);
      transform.updateMatrix();
      tailBatch.current.setMatrixAt(i, transform.matrix);
    }
    bodyBatch.current.instanceMatrix.needsUpdate = true;
    tailBatch.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={bodyBatch} args={[null, null, school.length]} frustumCulled={false}>
        <sphereGeometry args={[0.5, 8, 6]} />
        <meshStandardMaterial roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={tailBatch} args={[null, null, school.length]} frustumCulled={false}>
        <coneGeometry args={[0.09, 0.18, 4]} />
        <meshStandardMaterial roughness={0.55} />
      </instancedMesh>
    </>
  );
}

// Ambient floating dust motes / cherry-apricot petals (day) -> warm fireflies (night)
function AtmosphereParticles({ moodRef }) {
  const count = 48;
  const instRef = useRef();
  const matRef = useRef();
  const motes = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: ((i * 7.31) % 34) - 17,
        y: 0.7 + ((i * 1.93) % 3.2),
        z: ((i * 5.77) % 24) - 12,
        speed: 0.35 + (i % 5) * 0.14,
        phase: i * 1.7,
        amp: 0.4 + (i % 4) * 0.22,
      });
    }
    return arr;
  }, []);

  useFrame(({ clock }) => {
    const inst = instRef.current;
    if (!inst) return;
    const t = clock.elapsedTime;
    const nf = moodRef?.current?.nightFactor ?? 0;

    if (matRef.current) {
      // Day: soft ivory-petal motes; Night: gentle warm firefly amber (restrained, no harsh neon)
      matRef.current.color.set('#f6ebd4').lerp(COLOR.set('#f5cb78'), nf);
      matRef.current.opacity = 0.42 + nf * 0.46;
    }

    for (let i = 0; i < count; i++) {
      const m = motes[i];
      const px = m.x + Math.sin(t * m.speed + m.phase) * m.amp;
      const py = m.y + Math.sin(t * m.speed * 1.4 + m.phase) * 0.38;
      const pz = m.z + Math.cos(t * m.speed * 0.85 + m.phase) * m.amp;
      const pulse = nf > 0.25 ? 0.55 + 0.55 * Math.sin(t * 3.1 + m.phase * 2.2) : 0.85;
      const s = (0.045 + nf * 0.028) * pulse;
      DUMMY.position.set(px, py, pz);
      DUMMY.rotation.set(t * 0.8 + i, t * 0.6, 0);
      DUMMY.scale.set(s, s * (nf > 0.3 ? 1 : 0.45), s);
      DUMMY.updateMatrix();
      inst.setMatrixAt(i, DUMMY.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={instRef} args={[null, null, count]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshBasicMaterial ref={matRef} color="#f6ebd4" transparent opacity={0.5} depthWrite={false} />
    </instancedMesh>
  );
}

// Dynamic pooled VFX: footstep dust puffs, playful pink hearts, golden celebration sparkles
function EffectParticles({ vfxQueueRef }) {
  const MAX = 64;
  const dustRef = useRef();
  const heartRef = useRef();
  const sparkRef = useRef();

  const pool = useMemo(
    () =>
      Array.from({ length: MAX }, () => ({
        active: false,
        kind: 'dust',
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 0.7,
        size: 0.1,
        spin: 0,
      })),
    []
  );
  const cursor = useRef(0);

  useFrame((_, elapsed) => {
    const dt = Math.min(elapsed, 0.05);
    const queue = vfxQueueRef?.current;
    if (queue && queue.length) {
      while (queue.length) {
        const item = queue.shift();
        const p = pool[cursor.current];
        cursor.current = (cursor.current + 1) % MAX;
        p.active = true;
        p.kind = item.kind || 'dust';
        p.x = item.x;
        p.y = item.y;
        p.z = item.z;
        p.vx = item.vx || 0;
        p.vy = item.vy || 0.6;
        p.vz = item.vz || 0;
        p.age = 0;
        p.life = item.life || 0.65;
        p.size = item.size || 0.1;
        p.spin = Math.random() * Math.PI * 2;
      }
    }

    const dInst = dustRef.current;
    const hInst = heartRef.current;
    const sInst = sparkRef.current;
    if (!dInst || !hInst || !sInst) return;

    let dustCount = 0;
    let heartCount = 0;
    let sparkCount = 0;
    for (let i = 0; i < MAX; i++) {
      const p = pool[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        continue;
      }

      const u = p.age / p.life;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.kind === 'dust') {
        p.vx *= 0.94;
        p.vz *= 0.94;
        p.vy *= 0.95;
      } else if (p.kind === 'splash') {
        p.vy -= 4.3 * dt;
      } else if (p.kind === 'heart') {
        p.x += Math.sin(p.age * 7 + p.spin) * 0.25 * dt;
      } else {
        p.vy -= 0.7 * dt;
      }

      const envelope = u < 0.2 ? u / 0.2 : 1 - (u - 0.2) / 0.8;
      const sc = p.size * Math.max(0.001, envelope);

      DUMMY.position.set(p.x, p.y, p.z);
      DUMMY.rotation.set(p.spin + p.age * 2, p.spin + p.age * 3, 0);
      DUMMY.scale.set(sc, sc, sc);
      DUMMY.updateMatrix();

      if (p.kind === 'dust' || p.kind === 'splash') {
        dInst.setColorAt(dustCount, COLOR.set(p.kind === 'splash' ? '#c7f1ed' : '#e8dec6'));
        dInst.setMatrixAt(dustCount++, DUMMY.matrix);
      } else if (p.kind === 'heart') hInst.setMatrixAt(heartCount++, DUMMY.matrix);
      else sInst.setMatrixAt(sparkCount++, DUMMY.matrix);
    }

    dInst.count = dustCount;
    hInst.count = heartCount;
    sInst.count = sparkCount;
    if (dustCount) {
      dInst.instanceColor.needsUpdate = true;
      dInst.instanceMatrix.needsUpdate = true;
    }
    if (heartCount) hInst.instanceMatrix.needsUpdate = true;
    if (sparkCount) sInst.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={dustRef} args={[null, null, MAX]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="white" transparent opacity={0.78} roughness={0.95} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={heartRef} args={[null, null, MAX]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#ee8594" emissive="#d85c71" emissiveIntensity={0.35} roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={sparkRef} args={[null, null, MAX]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#e7c67f" emissive="#c99c4e" emissiveIntensity={0.45} roughness={0.35} />
      </instancedMesh>
    </group>
  );
}

const FIREWORK_PAPERS = 22;
const FESTIVAL_COLORS = ['#a94441', '#e7ce96', '#f5efe4', '#70a58b'].map((color) => new T.Color(color));

function makeFestivalProps() {
  const skyParts = [];
  colorPart(skyParts, new T.CylinderGeometry(0.20, 0.13, 0.31, 8), '#ddad72');
  colorPart(skyParts, new T.CylinderGeometry(0.20, 0.20, 0.025, 8).translate(0, 0.15, 0), '#8e191b');
  colorPart(skyParts, new T.CylinderGeometry(0.13, 0.13, 0.025, 8).translate(0, -0.15, 0), '#8e191b');
  const waterParts = [];
  colorPart(waterParts, new T.CylinderGeometry(0.24, 0.17, 0.074, 8), '#235c47');
  for (let i = 0; i < 6; i++) {
    colorPart(waterParts, new T.ConeGeometry(0.09, 0.17, 4).rotateZ(-0.7)
      .translate(0.13, 0.07, 0).rotateY(i * Math.PI / 3), '#ae5a55');
  }
  colorPart(waterParts, new T.CylinderGeometry(0.067, 0.085, 0.14, 6).translate(0, 0.09, 0), '#f0d49c');

  const sky = [];
  const floats = [];
  const fireworks = [];
  const fullTurn = Math.PI * 2;
  REGIONS.forEach(({ center }, region) => {
    for (let i = 0; i < 13; i++) {
      const angle = i * 2.39996 + region;
      const radius = 4 + i * 0.56;
      const x = center.x + Math.cos(angle) * radius;
      const z = center.z + Math.sin(angle) * radius;
      sky.push({ x, z, y: Math.max(0, terrainHeight(x, z)), phase: (i * 0.618 + region * 0.2) % 1 });
    }
    for (let i = 0; i < 12; i++) {
      const angle = i * fullTurn / 12 + region;
      for (let radius = 7; radius <= 25; radius += 0.8) {
        const x = center.x + Math.cos(angle) * radius;
        const z = center.z + Math.sin(angle) * radius;
        if (terrainHeight(x, z) > -0.24 || !canRow(x, z, { mistUnlocked: true })) continue;
        floats.push({ x, z, angle });
        break;
      }
    }
    fireworks.push({ x: center.x, z: center.z + 3, y: terrainHeight(center.x, center.z) + 6.1 });
  });
  return { skyGeometry: finishParts(skyParts), waterGeometry: finishParts(waterParts), sky, floats, fireworks };
}

function FestivalLights({ startedAt }) {
  const { skyGeometry, waterGeometry, sky, floats, fireworks } = useMemo(makeFestivalProps, []);
  const skyMesh = useRef();
  const waterMesh = useRef();
  const paperMesh = useRef();
  const start = useRef(null);
  const motion = useRef(false);
  const transform = useMemo(() => new T.Object3D(), []);

  useEffect(() => () => {
    skyGeometry.dispose();
    waterGeometry.dispose();
  }, [skyGeometry, waterGeometry]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => { motion.current = !preference.matches; };
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useFrame(({ clock }) => {
    if (!skyMesh.current || !waterMesh.current || !paperMesh.current) return;
    start.current ??= clock.elapsedTime;
    const elapsed = clock.elapsedTime - start.current;
    const time = motion.current ? elapsed : 0;
    sky.forEach(({ x, y, z, phase }, index) => {
      const lift = (time * 0.035 + phase) % 1;
      transform.position.set(x + Math.sin(lift * 4 + index) * 1.2, y + 2.4 + lift * 11, z + lift * 1.8);
      transform.rotation.set(0, index + time * 0.12, 0.13 * Math.sin(time + index));
      transform.scale.setScalar(T.MathUtils.smoothstep(lift, 0, 0.13) * (1 - T.MathUtils.smoothstep(lift, 0.81, 1)));
      transform.updateMatrix();
      skyMesh.current.setMatrixAt(index, transform.matrix);
    });
    floats.forEach(({ x, z, angle }, index) => {
      transform.position.set(x + Math.sin(time * 0.35 + angle) * 0.26, waveHeight(x, z, clock.elapsedTime) + 0.09, z);
      transform.rotation.set(0.09 * Math.sin(time + angle), angle + time * 0.21, 0);
      transform.scale.setScalar(1 + 0.1 * Math.sin(index));
      transform.updateMatrix();
      waterMesh.current.setMatrixAt(index, transform.matrix);
    });
    skyMesh.current.instanceMatrix.needsUpdate = true;
    waterMesh.current.instanceMatrix.needsUpdate = true;
    skyMesh.current.visible = true;
    waterMesh.current.visible = true;

    let count = 0;
    const burstTime = startedAt === null ? Infinity : (performance.now() - startedAt) / 1000;
    if (motion.current && burstTime < 16) {
      fireworks.forEach(({ x, y, z }, region) => {
        const shifted = burstTime - 0.9 - region * 0.37;
        const age = shifted % 3.2;
        if (shifted < 0 || age > 1.9) return;
        const radius = 3.1 * (1 - Math.exp(-age * 2));
        for (let i = 0; i < FIREWORK_PAPERS; i++) {
          const angle = i * 2.39996 + Math.floor(shifted / 3.2);
          const height = (i / (FIREWORK_PAPERS - 1)) * 2 - 1;
          const planar = radius * Math.sqrt(1 - height * height);
          transform.position.set(x + Math.cos(angle) * planar, y + height * radius - age * age * 0.56, z + Math.sin(angle) * planar);
          transform.rotation.set(i + age * 4, age * 5, angle);
          transform.scale.setScalar(1 - T.MathUtils.smoothstep(age, 0.65, 1.9));
          transform.updateMatrix();
          paperMesh.current.setMatrixAt(count, transform.matrix);
          paperMesh.current.setColorAt(count, FESTIVAL_COLORS[i % FESTIVAL_COLORS.length]);
          count++;
        }
      });
    }
    paperMesh.current.count = count;
    paperMesh.current.visible = count > 0;
    if (count) {
      paperMesh.current.instanceMatrix.needsUpdate = true;
      if (paperMesh.current.instanceColor) paperMesh.current.instanceColor.needsUpdate = true;
    }
  });

  return (
    <>
      <instancedMesh ref={skyMesh} args={[skyGeometry, null, sky.length]} visible={false} frustumCulled={false} name="Đèn trời lễ hội">
        <meshBasicMaterial vertexColors />
      </instancedMesh>
      <instancedMesh ref={waterMesh} args={[waterGeometry, null, floats.length]} visible={false} frustumCulled={false} name="Hoa đăng lễ hội">
        <meshBasicMaterial vertexColors />
      </instancedMesh>
      <instancedMesh ref={paperMesh} args={[null, null, fireworks.length * FIREWORK_PAPERS]} visible={false} frustumCulled={false} name="Pháo hoa giấy dó">
        <boxGeometry args={[0.12, 0.07, 0.014]} />
        <meshBasicMaterial />
      </instancedMesh>
    </>
  );
}

export default function LivingWorld({ moodRef, boatPosRef, skiff, vfxQueueRef, mistUnlocked, festivalActive, festivalStartedAt, low = false }) {
  return (
    <>
      <SwayingTrees />
      <SwayingReeds low={low} />
      <RegionalVegetation low={low} />
      <MarketSkiffs />
      <MistCurtain moodRef={moodRef} unlocked={mistUnlocked} />
      {festivalActive && <FestivalLights startedAt={festivalStartedAt} />}
      <FloatingSampan boatPosRef={boatPosRef} moodRef={moodRef} skiff={skiff} />
      <SwingingLanterns moodRef={moodRef} />
      <SwimmingFish />
      <AtmosphereParticles moodRef={moodRef} />
      <EffectParticles vfxQueueRef={vfxQueueRef} />
    </>
  );
}
