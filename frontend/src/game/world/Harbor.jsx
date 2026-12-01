import { dressStorySites } from './storySites';
import React, { useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bankRings, edge, surface, deckHeight, cabins, riverRocks, MOORING, HALF_WIDTH, BRIDGE_END } from './ground';

function bankMesh() {
  const positions = [];
  const colors = [];
  // Wet river mud -> damp golden sand -> warm sunlit beach -> coastal meadow -> rich bamboo-grove green
  const swatches = [
    '#6a8b7d',
    '#b79f74',
    '#e3cca0',
    '#d9c694',
    '#a3b077',
    '#94a66d',
    '#859b68',
    '#799265',
    '#6d875f',
  ];
  for (const side of [-1, 1]) {
    function vertex(x, r) {
      const [distance, y] = bankRings[r];
      positions.push(x, y, edge(x, side) + side * distance);
      const vary = 0.96 + 0.045 * Math.sin(x * 0.9 + r * 1.4) * Math.cos(x * 0.37 - side);
      const c = new T.Color(swatches[r]).multiplyScalar(vary);
      colors.push(c.r, c.g, c.b);
    }
    for (let x = -65; x < 65; x++) {
      for (let j = 0; j < bankRings.length - 1; j++) {
        const corners = [
          [x, j],
          [x + 1, j],
          [x, j + 1],
          [x + 1, j + 1],
        ];
        for (const idx of side === 1 ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2]) {
          vertex(...corners[idx]);
        }
      }
    }
  }
  // Join the two submerged bank rings to the bed at the same vertices.
  // The colour and slope stay continuous where the transparent water reveals the bottom.
  function bedVertex(x, row) {
    const north = edge(x, -1) + 1.5;
    const south = edge(x, 1) - 1.5;
    const side = row === 0 ? -1 : 1;
    const middle = row === 1;
    positions.push(x, middle ? -0.73 : bankRings[0][1], north + (south - north) * row / 2);
    const color = new T.Color(middle ? '#54766b' : swatches[0]);
    if (!middle) color.multiplyScalar(0.96 + 0.045 * Math.sin(x * 0.9) * Math.cos(x * 0.37 - side));
    colors.push(color.r, color.g, color.b);
  }
  for (let x = -65; x < 65; x++) {
    for (let row = 0; row < 2; row++) {
      bedVertex(x, row); bedVertex(x, row + 1); bedVertex(x + 1, row);
      bedVertex(x + 1, row); bedVertex(x, row + 1); bedVertex(x + 1, row + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

function harborGeometry() {
  const parts = [];
  const seeds = {
    box: new T.BoxGeometry(),
    round: new T.CylinderGeometry(0.5, 0.5, 1, 10),
    taper: new T.CylinderGeometry(0.36, 0.54, 1, 10),
    stone: new T.DodecahedronGeometry(0.56, 1),
    jar: new T.SphereGeometry(0.5, 10, 7),
  };
  const matrix = new T.Matrix4();
  const quat = new T.Quaternion();
  const rot = new T.Euler();
  const pos = new T.Vector3();
  const scale = new T.Vector3();

  function add(kind, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    const raw = seeds[kind];
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    matrix.compose(pos.set(x, y, z), quat.setFromEuler(rot.set(rx, ry, rz)), scale.set(w, h, d));
    g.applyMatrix4(matrix);
    g.deleteAttribute('uv');
    g.computeVertexNormals();
    const c = new T.Color(color);
    const count = g.attributes.position.count;
    const values = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) c.toArray(values, i * 3);
    g.setAttribute('color', new T.BufferAttribute(values, 3));
    parts.push(g);
  }

  // Handcrafted bamboo/timber bridge planks with organic grain variation & iron pegs
  const wood = ['#a87045', '#bb8654', '#9e6942', '#c39060', '#b27a4d', '#98633d'];
  for (let i = 0; i < 40; i++) {
    const z = -BRIDGE_END + 0.15 + i * 0.3;
    const y = deckHeight(z);
    const wVar = 2 * HALF_WIDTH + 0.055 * Math.sin(i * 2.7);
    add('box', wood[i % wood.length], 0, y - 0.085, z, wVar, 0.17, 0.275, 0, 0.008 * Math.sin(i * 1.9), 0);
    for (const x of [-1.02, 1.02]) {
      add('round', '#513e30', x, y + 0.006, z, 0.054, 0.02, 0.054);
    }
  }

  // Bridge under-beams, pilings, carved finials, and braided rope railings
  for (const x of [-1.34, 1.34]) {
    add('box', '#6e5038', x, 0.3, 0, 0.22, 0.4, 11.7);
    add('box', '#5c412c', x * 0.56, 0.38, 0, 0.14, 0.26, 11.4);
    for (let i = 0; i < 7; i++) {
      const z = -5.7 + i * 1.9;
      const y = deckHeight(z);
      // Submerged dark-mossy lower piling + dry upper post
      add('round', '#614a35', x, (y + 0.94) / 2 - 0.26, z, 0.185, y + 1.48, 0.185);
      add('round', '#866744', x, y + 0.42, z, 0.165, 0.88, 0.165);
      // Decorative lotus-bud wooden cap + bronze band
      add('round', '#9c7a3c', x, y + 0.72, z, 0.19, 0.05, 0.19);
      add('jar', '#d8c08c', x, y + 0.84, z, 0.21, 0.16, 0.21);
      if (i === 6) continue;
      for (let n = 0; n < 6; n++) {
        const a = n / 6;
        const b = (n + 1) / 6;
        const yy = (t) => deckHeight(z + 1.9 * t) + 0.76 - 0.16 * Math.sin(Math.PI * t);
        const dy = yy(b) - yy(a);
        const dz = 1.9 / 6;
        add('round', '#c8aa79', x, (yy(a) + yy(b)) / 2, z + 1.9 * ((a + b) / 2), 0.056, Math.hypot(dz, dy), 0.056, Math.PI / 2 - Math.atan2(dy, dz), 0, 0);
      }
    }
  }

  // Mooring post for the sampan boat on the east bank
  add('round', '#6a4d36', MOORING.x, 0.25, MOORING.z, 0.17, 1.35, 0.17, 0.06, 0, -0.05);
  add('round', '#c8aa79', MOORING.x, 0.62, MOORING.z, 0.21, 0.09, 0.21);

  // Subtle flat stepping stones leading from north bridge end to the Print Shop
  const pathStones = [
    [0, -6.5],
    [-0.9, -6.9],
    [-1.9, -7.2],
    [-2.9, -7.4],
    [-3.9, -7.3],
    [-4.8, -7.1],
    [0.2, 6.7],
    [1.1, 7.3],
    [2.2, 7.9],
  ];
  pathStones.forEach(([sx, sz], idx) => {
    const sy = surface(sx, sz);
    add('round', idx % 2 ? '#b7aa92' : '#c5b89e', sx, sy + 0.015, sz, 0.64, 0.05, 0.52, 0, idx * 0.7, 0);
  });

  // Traditional Vietnamese print shop & coastal cottages
  cabins.forEach(({ x, z, w, d }, i) => {
    const y = surface(x, z);
    const wall = i === 0 ? '#e8ca94' : i === 1 ? '#d5b786' : '#cfb081';
    // Raised stone foundation plinth
    add('box', '#8c7a64', x, y + 0.18, z, w + 0.34, 0.38, d + 0.38);
    add('box', '#a5937b', x, y + 0.36, z, w + 0.22, 0.08, d + 0.24);
    // Warm lime-washed walls
    add('box', wall, x, y + 1.52, z, w, 2.38, d);
    // Timber corner & mid pillars + horizontal fascia beam
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        add('box', '#6b4934', x + side * w * 0.48, y + 1.48, z + end * d * 0.51, 0.18, 2.58, 0.18);
      }
    }
    add('box', '#61412e', x, y + 2.66, z + d * 0.51, w + 0.28, 0.14, 0.18);
    // Carved wooden double door
    add('box', '#5b3e2d', x, y + 1.24, z + d * 0.506, 1.18, 2.08, 0.12);
    add('box', '#7b553d', x - 0.26, y + 1.24, z + d * 0.54, 0.44, 1.88, 0.06);
    add('box', '#7b553d', x + 0.26, y + 1.24, z + d * 0.54, 0.44, 1.88, 0.06);
    // Bronze door knockers
    add('round', '#b69454', x - 0.09, y + 1.24, z + d * 0.58, 0.06, 0.03, 0.06, Math.PI / 2, 0, 0);
    add('round', '#b69454', x + 0.09, y + 1.24, z + d * 0.58, 0.06, 0.03, 0.06, Math.PI / 2, 0, 0);

    // Wooden window frames (glow panes added separately for night lighting)
    for (const side of [-1, 1]) {
      const wx = x + side * (w * 0.32);
      add('box', '#6b4934', wx, y + 1.66, z + d * 0.515, 0.72, 0.9, 0.1);
      // Shutter louvers
      for (let j = -1; j <= 1; j++) {
        add('box', '#8a5c3f', wx + j * 0.18, y + 1.66, z + d * 0.545, 0.055, 0.78, 0.05);
      }
    }

    // Terracotta tiled pitched roof with layered rib tiles & ridge finials
    const slope = 0.52;
    const span = d * 0.37;
    const ridgeY = y + 3.36 + span * Math.tan(slope);
    for (const side of [-1, 1]) {
      add('box', '#8e4234', x, y + 3.24, z + side * span, w + 1.22, 0.17, (2.12 * span) / Math.cos(slope), side * slope);
      for (let j = 0; j < 21; j++) {
        add(
          'box',
          j % 3 ? '#a95541' : '#b8644c',
          x + (j / 20 - 0.5) * (w + 1.08),
          y + 3.36,
          z + side * span,
          0.088,
          0.11,
          (2.12 * span) / Math.cos(slope),
          side * slope
        );
      }
    }
    // Roof ridge beam & upturned Vietnamese gable horn ends
    add('box', '#703a2d', x, ridgeY, z, w + 1.26, 0.2, 0.25);
    for (const end of [-1, 1]) {
      add('box', '#9c7a3c', x + end * (w * 0.5 + 0.62), ridgeY + 0.14, z, 0.22, 0.28, 0.2, 0, 0, -end * 0.35);
    }

    // Print shop special details (cabin 0): Lacquer plaque, veranda steps, clay jars, paper stacks
    if (i === 0) {
      add('box', '#8e191b', x, y + 2.48, z + d * 0.56, 1.92, 0.46, 0.11);
      add('box', '#9c7a3c', x, y + 2.48, z + d * 0.55, 2.02, 0.54, 0.07);
      for (let j = -1; j <= 1; j++) {
        add('box', '#d6b474', x + j * 0.46, y + 2.48, z + d * 0.62, 0.17, 0.17, 0.04, 0, 0, Math.PI / 4);
      }
      for (let j = 0; j < 3; j++) {
        add('box', '#b6a07e', x, y + 0.07 * j, z + d / 2 + 1.02 - j * 0.28, 1.72, 0.14 * (j + 1), 0.34);
      }
    }
  });

  // Ceramic water jars (chum sành) and stacked Giấy Dó sheets outside the print shop
  for (let j = 0; j < 3; j++) {
    const jx = -7.9 + j * 0.68;
    const jz = -8.7 + (j % 2) * 0.24;
    const jy = surface(jx, jz);
    add('jar', j % 2 ? '#9c5d41' : '#aa6b4c', jx, jy + 0.34, jz, 0.58, 0.72, 0.58);
    add('round', '#7d4932', jx, jy + 0.72, jz, 0.36, 0.12, 0.36);
  }
  for (let j = 0; j < 5; j++) {
    add('box', j % 2 ? '#f1e7d2' : '#e5d6bc', -2.25, 0.79 + j * 0.075, -9, 0.78, 0.07, 1.12, 0, 0.045 * j);
  }
  // Wooden ink-drying rack next to the print shop
  add('box', '#6d4c36', -2.25, 1.25, -7.6, 0.09, 1.05, 0.09);
  add('box', '#6d4c36', -1.15, 1.25, -7.6, 0.09, 1.05, 0.09);
  add('box', '#6d4c36', -1.7, 1.72, -7.6, 1.28, 0.08, 0.08);
  add('box', '#f5efe4', -1.9, 1.44, -7.6, 0.36, 0.5, 0.025, 0.04, 0, 0.02);
  add('box', '#8e191b', -1.45, 1.46, -7.6, 0.34, 0.46, 0.025, -0.04, 0, -0.02);

  // Sculpted river boulders & beach stones nestled along the shoreline
  for (let i = 0; i < 34; i++) {
    const x = ((i * 11.73) % 58) - 29;
    const side = i % 2 ? 1 : -1;
    const z = edge(x, side) + side * (0.35 + ((i * 1.43) % 3.4));
    if (Math.abs(x) < 2.3) continue;
    const y = surface(x, z);
    const s = 0.55 + (i % 4) * 0.16;
    add('stone', i % 3 ? '#8d9281' : '#7b8473', x, y + 0.08 * s, z, 0.9 * s, 0.52 * s, 0.76 * s, 0.1 * i, i * 1.2, 0.08);
  }

  for (const { x, z, r } of riverRocks) {
    add('stone', '#76877e', x, -0.04, z, r * 2, r * 1.5, r * 2, 0, x, 0);
  }
  dressStorySites(add, surface);
  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  Object.values(seeds).forEach((g) => g.dispose());
  return merged;
}

export default function Harbor({ moodRef }) {
  const [shore, props] = useMemo(() => [bankMesh(), harborGeometry()], []);
  const windowMat = useMemo(
    () =>
      new T.MeshStandardMaterial({
        color: '#f6deb0',
        emissive: '#e8a152',
        emissiveIntensity: 0.2,
        roughness: 0.5,
      }),
    []
  );

  useEffect(() => {
    return () => {
      shore.dispose();
      props.dispose();
      windowMat.dispose();
    };
  }, [shore, props, windowMat]);

  useFrame(() => {
    if (!moodRef?.current) return;
    const nf = moodRef.current.nightFactor;
    // All cabin paper windows glow warmly together at dusk and night
    windowMat.emissiveIntensity = 0.12 + nf * 1.65;
  });

  return (
    <>
      <mesh receiveShadow>
        <primitive object={shore} attach="geometry" />
        <meshStandardMaterial vertexColors roughness={0.92} metalness={0.02} />
      </mesh>
      <mesh castShadow receiveShadow>
        <primitive object={props} attach="geometry" />
        <meshStandardMaterial vertexColors flatShading roughness={0.86} metalness={0.04} />
      </mesh>
      {/* Warm translucent rice-paper windows that glow softly as dusk falls */}
      <group>
        {cabins.map(({ x, z, w, d }, idx) => {
          const y = surface(x, z);
          return (
            <React.Fragment key={idx}>
              {[-1, 1].map((side) => (
                <mesh key={side} position={[x + side * (w * 0.32), y + 1.66, z + d * 0.525]} material={windowMat}>
                  <planeGeometry args={[0.54, 0.72]} />
                </mesh>
              ))}
            </React.Fragment>
          );
        })}
      </group>
    </>
  );
}
