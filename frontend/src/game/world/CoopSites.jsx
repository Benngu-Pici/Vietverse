// T24 · Vòng sáng các điểm hợp tác + Rương Đồng Tâm (docs/specs/T24.md mục 5).
// Ngân sách: 1 InstancedMesh vòng (chỉ hiện khi có đội) + 1 mesh gộp rương = tối đa +2 draw calls.
// Trạng thái đọc từ coopRef trong useFrame (không setState, không cấp phát mỗi khung hình).
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COOP_CHEST, COOP_SITE_LIST } from '../../online/logic/coop.js';
import { surface } from './terrain.js';

const RING_IDLE = new T.Color('#c9776b'); // son nhạt: chưa ai đứng
const RING_LIT = new T.Color('#9C7A3C'); // vàng đồng: đã có người trong cửa sổ
const CHEST_Y = surface(COOP_CHEST.x, COOP_CHEST.z);

function tintedPart(parts, geometry, color) {
  const part = geometry.index ? geometry.toNonIndexed() : geometry;
  if (part !== geometry) geometry.dispose();
  part.deleteAttribute('uv');
  const count = part.attributes.position.count;
  const values = new Float32Array(count * 3);
  const tint = new T.Color(color);
  for (let i = 0; i < count; i += 1) tint.toArray(values, i * 3);
  part.setAttribute('color', new T.BufferAttribute(values, 3));
  parts.push(part);
}

function mergeParts(parts) {
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return geometry;
}

/** Rương sơn mài gộp một hình học; `open` → nắp bật ra sau quanh bản lề. */
function makeChest(open) {
  const parts = [];
  tintedPart(parts, new T.BoxGeometry(1.0, 0.5, 0.64).translate(0, 0.25, 0), '#8e191b');
  tintedPart(parts, new T.BoxGeometry(1.04, 0.08, 0.68).translate(0, 0.04, 0), '#5a3a26');
  for (const x of [-0.36, 0, 0.36]) {
    tintedPart(parts, new T.BoxGeometry(0.07, 0.52, 0.67).translate(x, 0.26, 0), '#9c7a3c');
  }
  // Nắp: bản lề ở mép sau (z = -0.34), trên đỉnh thân (y = 0.5).
  const lid = new T.Group();
  const lidPieces = [];
  tintedPart(lidPieces, new T.BoxGeometry(1.04, 0.2, 0.68).translate(0, 0.1, 0.34), '#a3262a');
  tintedPart(lidPieces, new T.BoxGeometry(0.2, 0.1, 0.06).translate(0, 0.02, 0.69), '#9c7a3c');
  lid.position.set(0, 0.5, -0.34);
  lid.rotation.x = open ? -1.15 : 0;
  lid.updateMatrix();
  for (const piece of lidPieces) {
    piece.applyMatrix4(lid.matrix);
    parts.push(piece);
  }
  if (open) {
    // Ánh đồng trong lòng rương khi mở.
    tintedPart(parts, new T.BoxGeometry(0.84, 0.04, 0.5).translate(0, 0.49, 0), '#e2c27a');
  }
  return mergeParts(parts);
}

/**
 * @param {{ coopRef: React.MutableRefObject<{ teamActive:boolean, litMask:number, chestOpen:boolean }|null> }} props
 */
export default function CoopSites({ coopRef }) {
  const ringsRef = useRef(null);
  const chestRef = useRef(null);
  const state = useRef({ mask: -1, open: null, team: null });

  const ringGeometry = useMemo(() => new T.RingGeometry(0.62, 0.9, 32).rotateX(-Math.PI / 2), []);
  const ringMaterial = useMemo(() => new T.MeshBasicMaterial({
    color: '#ffffff', transparent: true, opacity: 0.82, depthWrite: false, side: T.DoubleSide,
  }), []);
  const chestClosed = useMemo(() => makeChest(false), []);
  const chestOpen = useMemo(() => makeChest(true), []);
  const chestMaterial = useMemo(() => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08 }), []);

  useEffect(() => () => {
    ringGeometry.dispose();
    ringMaterial.dispose();
    chestClosed.dispose();
    chestOpen.dispose();
    chestMaterial.dispose();
  }, [ringGeometry, ringMaterial, chestClosed, chestOpen, chestMaterial]);

  useLayoutEffect(() => {
    const rings = ringsRef.current;
    if (!rings) return;
    const pose = new T.Object3D();
    COOP_SITE_LIST.forEach(({ x, z }, i) => {
      pose.position.set(x, surface(x, z) + 0.04, z);
      pose.updateMatrix();
      rings.setMatrixAt(i, pose.matrix);
      rings.setColorAt(i, RING_IDLE);
    });
    rings.instanceMatrix.needsUpdate = true;
    if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
    rings.computeBoundingSphere();
    rings.visible = false;
    state.current.mask = 0;
  }, []);

  useFrame(() => {
    const c = coopRef?.current;
    const s = state.current;
    const team = Boolean(c?.teamActive);
    const rings = ringsRef.current;
    if (rings && team !== s.team) {
      s.team = team;
      rings.visible = team;
    }
    const mask = team ? (c.litMask | 0) : 0;
    if (rings && mask !== s.mask) {
      for (let i = 0; i < COOP_SITE_LIST.length; i += 1) {
        rings.setColorAt(i, (mask >> i) & 1 ? RING_LIT : RING_IDLE);
      }
      if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
      s.mask = mask;
    }
    const open = Boolean(c?.chestOpen);
    const chest = chestRef.current;
    if (chest && open !== s.open) {
      s.open = open;
      chest.geometry = open ? chestOpen : chestClosed;
    }
  });

  return (
    <group name="Thử thách hợp tác">
      <instancedMesh
        ref={ringsRef}
        args={[ringGeometry, ringMaterial, COOP_SITE_LIST.length]}
        renderOrder={2}
        name="Vòng hợp tác"
      />
      <mesh
        ref={chestRef}
        geometry={chestClosed}
        material={chestMaterial}
        position={[COOP_CHEST.x, CHEST_Y, COOP_CHEST.z]}
        receiveShadow
        name="Rương Đồng Tâm"
      />
    </group>
  );
}
