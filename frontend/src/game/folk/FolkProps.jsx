// Đạo cụ 3D dùng chung cho Sảnh Hội Làng & các trò dân gian (cảnh riêng, Canvas riêng).
// Trẻ em vẽ bằng 2 InstancedMesh (thân + đầu) — đông người mà vẫn ít draw call.
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Explorer } from '../actors/GlbTravelers';

function colored(geometry, color) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (g !== geometry) geometry.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  const n = g.attributes.position.count;
  const values = new Float32Array(n * 3);
  const c = new T.Color(color);
  for (let i = 0; i < n; i += 1) c.toArray(values, i * 3);
  g.setAttribute('color', new T.BufferAttribute(values, 3));
  return g;
}

/** Gộp các phần [geometry, màu] thành một geometry tô màu đỉnh; giải phóng mọi geometry đầu vào. */
export function mergeColored(parts) {
  const colorParts = parts.map(([g, c]) => colored(g, c));
  const geometry = mergeGeometries(colorParts);
  for (const g of colorParts) g.dispose();
  return geometry;
}

const SKIN = '#e9c29b';
const HAIR = '#1c1513';

function buildKidGeometries() {
  // Thân + tay tô trắng (nhân với instanceColor = màu áo); ống quần sẫm.
  const body = mergeColored([
    [new T.CylinderGeometry(0.17, 0.25, 0.62, 10).translate(0, 0.62, 0), '#ffffff'],
    [new T.CylinderGeometry(0.075, 0.07, 0.36, 6).rotateZ(0.5).translate(-0.24, 0.72, 0), '#ffffff'],
    [new T.CylinderGeometry(0.075, 0.07, 0.36, 6).rotateZ(-0.5).translate(0.24, 0.72, 0), '#ffffff'],
    [new T.CylinderGeometry(0.07, 0.065, 0.34, 6).translate(-0.09, 0.17, 0), '#3a2e2a'],
    [new T.CylinderGeometry(0.07, 0.065, 0.34, 6).translate(0.09, 0.17, 0), '#3a2e2a'],
  ]);
  const head = mergeColored([
    [new T.SphereGeometry(0.2, 12, 10).translate(0, 1.13, 0), SKIN],
    [new T.SphereGeometry(0.205, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42).translate(0, 1.15, -0.01), HAIR],
  ]);
  return { body, head };
}

/**
 * Đám trẻ (hoặc người lớn với scale > 1). `actorsRef.current` = mảng { x, y?, z, facing, moving, scale?, color, hidden? }.
 * @param {{ actorsRef: React.MutableRefObject<any[]>, max?: number, offset?: [number, number, number] }} props
 */
export function FolkKids({ actorsRef, max = 12, offset = [0, 0, 0] }) {
  const bodyRef = useRef(null);
  const headRef = useRef(null);
  const res = useMemo(() => {
    const geo = buildKidGeometries();
    return {
      ...geo,
      bodyMat: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
      headMat: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
    };
  }, []);
  useEffect(() => () => {
    res.body.dispose();
    res.head.dispose();
    res.bodyMat.dispose();
    res.headMat.dispose();
  }, [res]);
  const tmp = useMemo(() => ({ o: new T.Object3D(), c: new T.Color() }), []);

  useLayoutEffect(() => {
    const b = bodyRef.current;
    if (!b) return;
    for (let i = 0; i < max; i += 1) b.setColorAt(i, tmp.c.set('#8e191b'));
    b.instanceColor.needsUpdate = true;
  }, [max, tmp]);

  useFrame((state) => {
    const b = bodyRef.current;
    const h = headRef.current;
    const list = actorsRef.current || [];
    if (!b || !h) return;
    const t = state.clock.elapsedTime;
    let n = 0;
    for (let i = 0; i < list.length && n < max; i += 1) {
      const a = list[i];
      if (!a || a.hidden) continue;
      const s = a.scale || 1;
      const bob = a.moving ? Math.abs(Math.sin(t * 9 + i)) * 0.07 * s : 0;
      tmp.o.position.set(a.x + offset[0], (a.y || 0) + offset[1] + bob, a.z + offset[2]);
      tmp.o.rotation.set(a.lean || 0, a.facing || 0, a.moving ? Math.sin(t * 9 + i) * 0.06 : 0);
      tmp.o.scale.setScalar(s);
      tmp.o.updateMatrix();
      b.setMatrixAt(n, tmp.o.matrix);
      h.setMatrixAt(n, tmp.o.matrix);
      if (a.colorKey !== a.color) {
        a.colorKey = a.color;
        a.colorHex = tmp.c.set(a.color || '#8e191b').getHex();
      }
      b.setColorAt(n, tmp.c.setHex(a.colorHex));
      n += 1;
    }
    b.count = n;
    h.count = n;
    b.instanceMatrix.needsUpdate = true;
    h.instanceMatrix.needsUpdate = true;
    if (b.instanceColor) b.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={bodyRef} args={[res.body, res.bodyMat, max]} castShadow frustumCulled={false} />
      <instancedMesh ref={headRef} args={[res.head, res.headMat, max]} castShadow frustumCulled={false} />
    </group>
  );
}

/** Ánh sáng chiều quê: trời ấm + nắng xiên có bóng. */
export function FolkLights({ target = [0, 0, 0], shadow = 12, intensity = 1.45, night = false }) {
  const sun = useRef(null);
  useLayoutEffect(() => {
    if (!sun.current) return;
    sun.current.target.position.set(...target);
    sun.current.target.updateMatrixWorld();
  }, [target]);
  return (
    <>
      <hemisphereLight args={[night ? '#2a3550' : '#f3e6cf', night ? '#0d0b10' : '#5b4a33', night ? 0.35 : 0.95]} />
      <directionalLight
        ref={sun}
        position={[target[0] + 8, 14, target[2] + 6]}
        intensity={night ? 0.25 : intensity}
        color={night ? '#9fb0d8' : '#ffe2b8'}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-camera-left={-shadow}
        shadow-camera-right={shadow}
        shadow-camera-top={shadow}
        shadow-camera-bottom={-shadow}
        shadow-camera-near={1}
        shadow-camera-far={50}
      />
    </>
  );
}

/** Sân đất nện tròn + viền cỏ. */
export function YardGround({ radius = 9, color = '#c6a477', rim = '#7f9a5c', outer = 40 }) {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02} receiveShadow>
        <circleGeometry args={[outer, 48]} />
        <meshStandardMaterial color={rim} roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0} receiveShadow>
        <circleGeometry args={[radius + 0.4, 64]} />
        <meshStandardMaterial color={color} roughness={0.96} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.005}>
        <ringGeometry args={[radius + 0.25, radius + 0.45, 64]} />
        <meshStandardMaterial color="#8a6a45" roughness={1} />
      </mesh>
    </group>
  );
}

/** Hàng tre quanh sân (1 InstancedMesh thân + 1 lá). */
export function BambooRing({ radius = 10.5, count = 46, seed = 3, gapAngle = null, openSouth = true }) {
  const res = useMemo(() => {
    const stalk = new T.CylinderGeometry(0.06, 0.08, 4.2, 6).translate(0, 2.1, 0);
    const leaves = new T.ConeGeometry(0.9, 2.4, 7).translate(0, 4.1, 0);
    const mats = [
      new T.MeshStandardMaterial({ color: '#7d8f4e', roughness: 0.8 }),
      new T.MeshStandardMaterial({ color: '#4f6b3a', roughness: 0.9 }),
    ];
    const matrices = [];
    let s = seed;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    const o = new T.Object3D();
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + rnd() * 0.08;
      if (gapAngle != null && Math.abs(Math.atan2(Math.sin(a - gapAngle), Math.cos(a - gapAngle))) < 0.32) continue;
      // Phía nam (+Z) là chỗ đặt camera: để trống cho khỏi che tầm nhìn.
      if (openSouth && Math.cos(a) > -0.15) continue;
      const r = radius + rnd() * 1.2;
      o.position.set(Math.sin(a) * r, 0, Math.cos(a) * r);
      o.rotation.set((rnd() - 0.5) * 0.12, rnd() * 6, (rnd() - 0.5) * 0.12);
      o.scale.setScalar(0.8 + rnd() * 0.5);
      o.updateMatrix();
      matrices.push(o.matrix.clone());
    }
    return { stalk, leaves, mats, matrices };
  }, [radius, count, seed, gapAngle, openSouth]);
  const a = useRef(null);
  const b = useRef(null);
  useLayoutEffect(() => {
    res.matrices.forEach((m, i) => {
      a.current.setMatrixAt(i, m);
      b.current.setMatrixAt(i, m);
    });
    a.current.instanceMatrix.needsUpdate = true;
    b.current.instanceMatrix.needsUpdate = true;
  }, [res]);
  useEffect(() => () => {
    res.stalk.dispose();
    res.leaves.dispose();
    res.mats.forEach((m) => m.dispose());
  }, [res]);
  return (
    <group>
      <instancedMesh ref={a} args={[res.stalk, res.mats[0], res.matrices.length]} castShadow />
      <instancedMesh ref={b} args={[res.leaves, res.mats[1], res.matrices.length]} castShadow />
    </group>
  );
}

/** Vector di chuyển (x, z) ≤ 1 từ bàn phím/joystick; camera cố định nhìn về −Z. */
const MOVE = { x: 0, z: 0, len: 0 };
/** Trả về một đối tượng dùng lại (đọc ngay, không giữ tham chiếu) — không cấp phát mỗi khung hình. */
export function readMove(helm) {
  const h = helm.current;
  let x = 0;
  let z = 0;
  if (h.keys.has('KeyW') || h.keys.has('ArrowUp')) z -= 1;
  if (h.keys.has('KeyS') || h.keys.has('ArrowDown')) z += 1;
  if (h.keys.has('KeyA') || h.keys.has('ArrowLeft')) x -= 1;
  if (h.keys.has('KeyD') || h.keys.has('ArrowRight')) x += 1;
  x += h.stick?.x || 0;
  z += h.stick?.y || 0;
  const len = Math.hypot(x, z);
  if (len > 1) {
    x /= len;
    z /= len;
  }
  MOVE.x = x;
  MOVE.z = z;
  MOVE.len = Math.min(1, len);
  return MOVE;
}

/** Tiến góc `cur` về `target` theo đường ngắn nhất. */
export function turnToward(cur, target, k) {
  let d = target - cur;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  return cur + d * k;
}

/**
 * Nhân vật người chơi (GLB như ngoài đảo) đọc vị trí từ `poseRef.current` {x, z, facing, speed} mỗi khung,
 * kèm hoạt ảnh bước đi đơn giản trên rig.
 */
export function PlayerAvatar({ poseRef, look, equipment, offset = [0, 0, 0], extra = null }) {
  const group = useRef(null);
  const rig = useRef({});
  const stride = useRef(0);
  useFrame((_, delta) => {
    const g = group.current;
    const p = poseRef.current;
    if (!g || !p) return;
    const dt = Math.min(delta, 0.1);
    g.position.set(p.x + offset[0], (p.y || 0) + offset[1], p.z + offset[2]);
    g.rotation.y = p.facing || 0;
    const speed = Math.min(1, p.speed || 0);
    stride.current += dt * (4 + 8 * speed) * (speed > 0.05 ? 1 : 0);
    const s = Math.sin(stride.current) * speed;
    const r = rig.current || {};
    const k = 1 - Math.exp(-dt * 14);
    if (r.legL && r.legR) {
      r.legL.rotation.x = T.MathUtils.lerp(r.legL.rotation.x, s * 0.62, k);
      r.legR.rotation.x = T.MathUtils.lerp(r.legR.rotation.x, -s * 0.62, k);
    }
    if (r.armL && r.armR) {
      const reach = p.reach || 0;
      r.armL.rotation.x = T.MathUtils.lerp(r.armL.rotation.x, -s * 0.5 - reach * 1.3, k);
      r.armR.rotation.x = T.MathUtils.lerp(r.armR.rotation.x, s * 0.5 - reach * 1.3, k);
    }
    if (r.hips) r.hips.position.y = Math.abs(s) * 0.06;
  });
  return (
    <group ref={group}>
      <Explorer look={look} rig={rig} equipment={equipment} />
      {extra}
    </group>
  );
}
