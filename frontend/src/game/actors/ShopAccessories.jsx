import React, { useEffect, useMemo } from 'react';
import * as T from 'three';
import { colorPart, finishParts } from '../world/Archipelago';

function paintedMesh(shapes) {
  const parts = [];
  for (const [geometry, color] of shapes) colorPart(parts, geometry, color);
  return finishParts(parts);
}

function palmHat(mini) {
  if (mini) {
    return paintedMesh([
      [new T.ConeGeometry(0.30, 0.24, 24).translate(0, 0.12, 0), '#ead5a1'],
      [new T.CylinderGeometry(0.300, 0.307, 0.028, 24), '#b79455'],
      [new T.TorusGeometry(0.24, 0.009, 5, 24).rotateX(Math.PI / 2).translate(0, 0.052, 0), '#c8ad78'],
      [new T.SphereGeometry(0.03, 9, 6).translate(0, 0.237, 0), '#8e191b'],
    ]);
  }
  return paintedMesh([
    [new T.CylinderGeometry(0.63, 0.68, 0.09, 36), '#d4bc84'],
    [new T.CylinderGeometry(0.335, 0.36, 0.12, 24).translate(0, 0.045, 0), '#b79557'],
    [new T.TorusGeometry(0.635, 0.02, 6, 36).rotateX(Math.PI / 2).translate(0, 0.035, 0), '#9c7a3c'],
    [new T.TorusGeometry(0.285, 0.015, 6, 18, Math.PI).rotateZ(Math.PI).translate(0, -0.063, 0.18), '#8e191b'],
  ]);
}

function lanternGeometry(id) {
  const pieces = [[new T.CylinderGeometry(0.016, 0.016, 0.13, 8).translate(0, -0.065, 0), '#9c7a3c']];
  if (id === 'carp-lantern') {
    pieces.push(
      [new T.SphereGeometry(0.15, 14, 9).scale(1.25, 0.73, 0.66).translate(0, -0.21, 0), '#e0a76f'],
      [new T.ConeGeometry(0.10, 0.13, 4).scale(1, 1, 0.32).rotateZ(Math.PI / 2).translate(-0.21, -0.21, 0), '#b54b3f'],
      [new T.SphereGeometry(0.04, 8, 6).scale(1, 1.25, 0.35).translate(-0.04, -0.27, 0.079), '#8e191b'],
    );
    for (const side of [-1, 1]) pieces.push([new T.SphereGeometry(0.014, 7, 5).translate(0.11, -0.185, side * 0.076), '#1c1513']);
  } else {
    pieces.push([new T.SphereGeometry(0.11, 12, 8).scale(1, 0.9, 1).translate(0, -0.205, 0), '#f5d6aa']);
    for (let i = 0; i < 8; i++) {
      const angle = i / 8 * Math.PI * 2;
      const petal = new T.SphereGeometry(0.11, 10, 6).scale(0.54, 1.18, 0.29)
        .rotateX(0.46).translate(0, -0.23, 0.086).rotateY(angle);
      pieces.push([petal, i % 2 ? '#b95661' : '#d38587']);
    }
    pieces.push([new T.CylinderGeometry(0.078, 0.044, 0.045, 10).translate(0, -0.343, 0), '#235c47']);
  }
  return paintedMesh(pieces);
}

function neckwearGeometry(scarf, necklace) {
  const pieces = [];
  if (scarf) {
    pieces.push(
      [new T.CylinderGeometry(0.354, 0.382, 0.145, 24).translate(0, 0.258, 0.015), '#8e191b'],
      [new T.TorusGeometry(0.366, 0.013, 5, 26).rotateX(Math.PI / 2).translate(0, 0.229, 0.015), '#c8ad78'],
    );
  }
  if (necklace) {
    for (let i = 0; i < 16; i++) {
      const angle = i / 16 * Math.PI * 2;
      const droop = Math.max(0, Math.cos(angle));
      pieces.push([new T.SphereGeometry(0.051, 8, 6).translate(
        Math.sin(angle) * 0.37, 0.124 - 0.09 * droop, Math.cos(angle) * (0.4 + 0.08 * droop),
      ), i % 2 ? '#235c47' : '#4c8471']);
    }
    pieces.push([new T.TorusGeometry(0.073, 0.022, 6, 14).translate(0, -0.048, 0.485), '#9c7a3c']);
  }
  return paintedMesh(pieces);
}

function scarfTailGeometry() {
  return paintedMesh([
    [new T.BoxGeometry(0.15, 0.31, 0.042).rotateX(0.3).rotateZ(0.14).translate(0.042, -0.135, -0.064), '#8e191b'],
    [new T.BoxGeometry(0.132, 0.026, 0.048).rotateX(0.3).rotateZ(0.14).translate(0.062, -0.261, -0.105), '#c8ad78'],
  ]);
}

function AccessoryMesh({ geometry, position, rotation, matRef, glow }) {
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} position={position} rotation={rotation}>
      <meshStandardMaterial ref={matRef} vertexColors roughness={0.7} emissive={glow} emissiveIntensity={glow ? 0.18 : 0} />
    </mesh>
  );
}

export function ShopHat({ mini = false, prototype = false }) {
  const geometry = useMemo(() => palmHat(mini), [mini]);
  const horn = prototype ? [0.40, 0.74, -0.02] : [0.39, 0.69, -0.16];
  return <AccessoryMesh geometry={geometry} position={mini ? horn : [0, 0.49, -0.035]} rotation={mini ? [0.11, 0, -0.18] : [0.06, 0, -0.04]} />;
}

export function ShopLantern({ id, matRef }) {
  const geometry = useMemo(() => lanternGeometry(id), [id]);
  return <AccessoryMesh geometry={geometry} matRef={matRef} glow={id === 'carp-lantern' ? '#bb602e' : '#a44654'} />;
}

export function DragonNeckwear({ scarf, necklace }) {
  const geometry = useMemo(() => neckwearGeometry(scarf, necklace), [scarf, necklace]);
  return <AccessoryMesh geometry={geometry} />;
}

export function DragonScarfTail() {
  const geometry = useMemo(scarfTailGeometry, []);
  return <AccessoryMesh geometry={geometry} />;
}
