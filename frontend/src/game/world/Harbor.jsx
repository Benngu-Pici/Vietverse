import { dressStorySites, STORY_SITES_V2 } from './storySites';
import React, { useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BUILDINGS_V2, MOORING_V2 as MOORING, surface } from './terrain';

export const PRINT_SHOP = BUILDINGS_V2.find((building) => building.id === 'press_house');
const cabins = BUILDINGS_V2.filter((building) => building.region === 'lang');
const accessoryShop = cabins.find(({ id }) => id === 'village_shop');
export const SHOP_ENTRANCE = { x: accessoryShop.x, z: accessoryShop.z + accessoryShop.d / 2 + 1 };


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

  // Mooring post for the sampan boat on the east bank
  add('round', '#6a4d36', MOORING.x, 0.25, MOORING.z, 0.17, 1.35, 0.17, 0.06, 0, -0.05);
  add('round', '#c8aa79', MOORING.x, 0.62, MOORING.z, 0.21, 0.09, 0.21);

  // Subtle flat stepping stones leading from north bridge end to the Print Shop
  const pathStones = [
    [-6.2, -5.0], [-7.2, -5.3], [-8.2, -5.4], [-9.2, -5.4], [-10.4, -5.1],
    [0.2, 7.2], [0.2, 8.3], [0.1, 9.4], [0, 10.5],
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
    const jx = PRINT_SHOP.x - 1.25 + j * 0.68;
    const jz = PRINT_SHOP.z + 2.15 + (j % 2) * 0.24;
    const jy = surface(jx, jz);
    add('jar', j % 2 ? '#9c5d41' : '#aa6b4c', jx, jy + 0.34, jz, 0.58, 0.72, 0.58);
    add('round', '#7d4932', jx, jy + 0.72, jz, 0.36, 0.12, 0.36);
  }
  const rackX = PRINT_SHOP.x + 2.45;
  const rackZ = PRINT_SHOP.z + 1.35;
  const rackY = surface(rackX, rackZ);
  for (let j = 0; j < 5; j++) {
    add('box', j % 2 ? '#f1e7d2' : '#e5d6bc', rackX, rackY + 0.04 + j * 0.075, rackZ - 0.68, 0.78, 0.07, 1.12, 0, 0.045 * j);
  }
  // Wooden ink-drying rack next to the print shop
  add('box', '#6d4c36', rackX - 0.55, rackY + 0.53, rackZ, 0.09, 1.05, 0.09);
  add('box', '#6d4c36', rackX + 0.55, rackY + 0.53, rackZ, 0.09, 1.05, 0.09);
  add('box', '#6d4c36', rackX, rackY + 1, rackZ, 1.28, 0.08, 0.08);
  add('box', '#f5efe4', rackX - 0.20, rackY + 0.72, rackZ, 0.36, 0.5, 0.025, 0.04, 0, 0.02);
  add('box', '#8e191b', rackX + 0.25, rackY + 0.74, rackZ, 0.36, 0.5, 0.025, -0.04, 0, -0.02);

  dressStorySites(add, surface, STORY_SITES_V2);
  const { x: shopX, z: shopZ, d: shopDepth } = accessoryShop;
  const front = shopZ + shopDepth / 2;
  const shopY = surface(shopX, shopZ);
  add('box', '#8e191b', shopX, shopY + 2.42, front + 0.66, 3.36, 0.09, 1.3, 0.13);
  for (let i = -3; i <= 3; i++) {
    add('box', i % 2 ? '#c8ad78' : '#8e191b', shopX + i * 0.47, shopY + 2.24, front + 1.3, 0.47, 0.21, 0.047);
  }
  for (const side of [-1, 1]) {
    add('box', '#6b4934', shopX + side * 1.56, shopY + 1.18, front + 1.21, 0.10, 2.34, 0.10);
  }
  add('box', '#5f4232', shopX + 0.95, shopY + 0.46, front + 0.52, 1.26, 0.82, 0.62);
  add('box', '#b09360', shopX + 0.95, shopY + 0.92, front + 0.52, 1.35, 0.11, 0.72);
  add('taper', '#d6ba78', shopX + 0.63, shopY + 1.09, front + 0.57, 0.45, 0.25, 0.43);
  add('box', '#8e191b', shopX + 1.15, shopY + 1.02, front + 0.60, 0.34, 0.09, 0.36);
  add('box', '#235c47', shopX + 1.15, shopY + 1.10, front + 0.6, 0.31, 0.07, 0.31);
  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  Object.values(seeds).forEach((g) => g.dispose());
  return merged;
}

export default function Harbor({ moodRef }) {
  const props = useMemo(harborGeometry, []);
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
      props.dispose();
      windowMat.dispose();
    };
  }, [props, windowMat]);

  useFrame(() => {
    if (!moodRef?.current) return;
    const nf = moodRef.current.nightFactor;
    // All cabin paper windows glow warmly together at dusk and night
    windowMat.emissiveIntensity = 0.12 + nf * 1.65;
  });

  return (
    <>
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
