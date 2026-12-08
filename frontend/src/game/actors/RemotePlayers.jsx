// Tối đa 3 draw calls: một lô mỗi dáng nhân vật và một lô thuyền.
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { surface, WATER_LEVEL } from '../world/terrain';
import { ModelBoundary } from './GlbTravelers';
import { bakeRemoteAvatar, REMOTE_HATS, shadeRemoteAvatar } from './remoteAvatar';

export const MAX_REMOTE = 7;
const HIDE_DIST = 45; // m — xa hơn: không vẽ
const LABEL_DIST = 30; // m — xa hơn: ẩn nhãn
const LABEL_HZ = 15;
const LABEL_HEIGHT = 2.22;
const BOAT_DECK = 0.18;
const BOB_AMP = 0.04;
const BOB_HZ = 8;

// Bảng màu Sơn Mài (không neon) cho tên màu hồ sơ.
const LACQUER_COLORS = {
  blue: '#2e4a62',
  red: '#8e191b',
  green: '#235c47',
  jade: '#2f7a62',
  gold: '#9c7a3c',
  yellow: '#b08a45',
  orange: '#a4552b',
  pink: '#b5646b',
  purple: '#5b3d5e',
  plum: '#6b3a4f',
  teal: '#2b6467',
  brown: '#6b4a2f',
  black: '#1c1513',
  white: '#e9e1d2',
};
export const lacquerColorOf = (c) => {
  if (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) return c;
  return LACQUER_COLORS[c] || '#52433d';
};

function buildGeometries() {
  const body = new T.CylinderGeometry(0.2, 0.28, 0.86, 10, 1);
  body.translate(0, 0.43, 0);
  const head = new T.SphereGeometry(0.19, 12, 10);
  head.translate(0, 1.06, 0);
  const figure = mergeGeometries([body, head], false);
  body.dispose();
  head.dispose();

  const hat = new T.ConeGeometry(0.34, 0.2, 14, 1);
  hat.translate(0, 1.31, 0);

  const hull = new T.BoxGeometry(0.86, 0.22, 2.3);
  hull.translate(0, -0.08, 0);
  const prow = new T.ConeGeometry(0.43, 0.5, 4, 1);
  prow.rotateX(Math.PI / 2);
  prow.rotateY(Math.PI / 4);
  prow.scale(1, 0.36, 1);
  prow.translate(0, -0.08, 1.4);
  const boat = mergeGeometries([hull.toNonIndexed(), prow.toNonIndexed()], false);
  hull.dispose();
  prow.dispose();

  return { figure, hat, boat };
}

const MODEL_URLS = ['/game/models/traveler.glb?v=ao-dai', '/game/models/traveler-female.glb?v=ao-dai'];
const FORMS = ['nam', 'nu'];

function AvatarBatches({ batches }) {
  const models = useGLTF(MODEL_URLS);
  const resources = useMemo(() => models.map(({ scene }) => {
    const geometry = bakeRemoteAvatar(scene);
    const style = new T.InstancedBufferAttribute(new Float32Array(MAX_REMOTE * 2), 2);
    style.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('instanceStyle', style);
    const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.89, metalness: 0 });
    material.onBeforeCompile = shadeRemoteAvatar;
    const mesh = new T.InstancedMesh(geometry, material, MAX_REMOTE);
    for (let i = 0; i < MAX_REMOTE; i += 1) mesh.setColorAt(i, material.color);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.visible = false;
    return { mesh, style };
  }), [models[0].scene, models[1].scene]);

  useLayoutEffect(() => {
    batches.current = resources;
    return () => { batches.current = null; };
  }, [batches, resources]);
  useEffect(() => () => {
    for (const { mesh } of resources) {
      mesh.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }, [resources]);

  return resources.map(({ mesh }, i) => <primitive key={FORMS[i]} object={mesh} />);
}

/**
 * @param {{ remoteRef:React.MutableRefObject<Map<string, any>>, tick:(now:number)=>void, nowFn:()=>number,
 *           labelsRef:React.MutableRefObject<any[]>, colorOf?:(c:string)=>string,
 *           heightAt?:(x:number, z:number)=>number, visibleAt?:((x:number, z:number)=>boolean)|null }} props
 *   visibleAt: chỉ vẽ người chơi khi trả về true (đảo ẩn người ở sảnh, sảnh chỉ vẽ người ở sảnh)  heightAt: độ cao mặt đất (mặc định địa hình đảo; Sảnh Hội Làng dùng sân phẳng)
 */
export default function RemotePlayers({ remoteRef, tick, nowFn, labelsRef, colorOf = lacquerColorOf, heightAt = surface, visibleAt = null }) {
  const figureRef = useRef(null);
  const hatRef = useRef(null);
  const boatRef = useRef(null);
  const batches = useRef(null);
  const { camera, size } = useThree();

  const res = useMemo(() => {
    const geo = buildGeometries();
    return {
      ...geo,
      figureMat: new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, metalness: 0 }),
      hatMat: new T.MeshStandardMaterial({ color: '#d9c7a1', roughness: 0.9, metalness: 0 }),
      boatMat: new T.MeshStandardMaterial({ color: '#6b4a2f', roughness: 0.88, metalness: 0 }),
    };
  }, []);

  useEffect(() => () => {
    res.figure.dispose();
    res.hat.dispose();
    res.boat.dispose();
    res.figureMat.dispose();
    res.hatMat.dispose();
    res.boatMat.dispose();
  }, [res]);

  // Biến tạm tái sử dụng — không cấp phát trong useFrame.
  const scratch = useMemo(() => ({
    dummy: new T.Object3D(),
    color: new T.Color(),
    proj: new T.Vector3(),
    n: 0,
    nb: 0,
    now: 0,
    t: 0,
    camX: 0,
    camZ: 0,
    labelAcc: 0,
    doLabels: false,
    halfW: 1,
    halfH: 1,
  }), []);

  // instanceColor phải tồn tại trước lần biên dịch shader đầu tiên.
  useLayoutEffect(() => {
    const fig = figureRef.current;
    if (!fig) return;
    for (let i = 0; i < MAX_REMOTE; i += 1) fig.setColorAt(i, scratch.color.set('#52433d'));
    fig.instanceColor.needsUpdate = true;
    fig.count = 0;
    if (hatRef.current) hatRef.current.count = 0;
    if (boatRef.current) boatRef.current.count = 0;
  }, [scratch]);

  // Ẩn mọi nhãn khi rời cảnh.
  useEffect(() => () => {
    const labels = labelsRef?.current;
    if (Array.isArray(labels)) for (const l of labels) l.visible = false;
  }, [labelsRef]);

  const visit = useMemo(() => (entry) => {
    const s = scratch;
    if (s.n >= MAX_REMOTE) return;
    const p = entry.buffer.sample(s.now);
    if (!p) return;
    const dx = p.x - s.camX;
    const dz = p.z - s.camZ;
    const d2 = dx * dx + dz * dz;
    if (d2 > HIDE_DIST * HIDE_DIST) return;
    const aboard = p.a === 1;
    if (visibleAt && !visibleAt(p.x, p.z, aboard)) return; // tách người ở Sảnh Hội Làng / ngoài đảo
    const base = aboard ? WATER_LEVEL + BOAT_DECK : heightAt(p.x, p.z);
    const bob = p.moving && !aboard ? Math.abs(Math.sin(s.t * BOB_HZ * Math.PI)) * BOB_AMP : 0;
    const i = s.n;
    s.dummy.position.set(p.x, base + bob, p.z);
    s.dummy.rotation.set(0, p.f, 0);
    s.dummy.scale.set(1, 1, 1);
    s.dummy.updateMatrix();
    const coat = entry.look?.coat || entry.color;
    if (entry.colorKey !== coat) {
      // Chỉ phân tích chuỗi màu khi đổi; khung thường dùng số hex đã lưu.
      entry.colorKey = coat;
      entry.colorHex = s.color.set(colorOf(coat)).getHex();
    }
    if (batches.current) {
      const { mesh, style } = batches.current[entry.look?.form === 'nu' ? 1 : 0];
      const index = mesh.count++;
      mesh.setMatrixAt(index, s.dummy.matrix);
      mesh.setColorAt(index, s.color.setHex(entry.colorHex));
      const swing = p.moving && !aboard ? Math.sin(s.t * BOB_HZ + i) * 0.38 : 0;
      style.setXY(index, REMOTE_HATS[entry.look?.hat] ?? REMOTE_HATS.non, swing);
    } else {
      figureRef.current.setMatrixAt(i, s.dummy.matrix);
      hatRef.current.setMatrixAt(i, s.dummy.matrix);
      figureRef.current.setColorAt(i, s.color.setHex(entry.colorHex));
    }
    if (aboard) {
      s.dummy.position.set(p.x, WATER_LEVEL + 0.06, p.z);
      s.dummy.updateMatrix();
      boatRef.current.setMatrixAt(s.nb, s.dummy.matrix);
      s.nb += 1;
    }

    if (s.doLabels) {
      const label = labelsRef?.current?.[i];
      if (label) {
        s.proj.set(p.x, base + LABEL_HEIGHT, p.z).project(camera);
        const behind = s.proj.z > 1 || s.proj.z < -1;
        label.uid = entry.uid;
        label.name = entry.name;
        label.isBot = Boolean(entry.isBot);
        label.sx = (s.proj.x + 1) * s.halfW;
        label.sy = (1 - s.proj.y) * s.halfH;
        label.visible = !behind && d2 <= LABEL_DIST * LABEL_DIST
          && s.proj.x > -1.2 && s.proj.x < 1.2 && s.proj.y > -1.2 && s.proj.y < 1.2;
        const b = entry.bubble;
        label.bubble = b && s.now < b.until ? b.text : null;
      }
    }
    s.n += 1;
  }, [scratch, camera, colorOf, labelsRef, heightAt, visibleAt]);

  useFrame((state, delta) => {
    const fig = figureRef.current;
    const hat = hatRef.current;
    const boat = boatRef.current;
    if (!fig || !hat || !boat) return;
    const s = scratch;
    s.now = nowFn();
    tick(s.now);
    s.t = state.clock.elapsedTime;
    s.camX = camera.position.x;
    s.camZ = camera.position.z;
    s.labelAcc += Math.min(delta, 0.1);
    s.doLabels = s.labelAcc >= 1 / LABEL_HZ;
    if (s.doLabels) {
      s.labelAcc = 0;
      s.halfW = size.width / 2;
      s.halfH = size.height / 2;
    }
    s.n = 0;
    s.nb = 0;
    const avatars = batches.current;
    if (avatars) for (const { mesh } of avatars) mesh.count = 0;
    remoteRef.current.forEach(visit);

    if (s.doLabels) {
      const labels = labelsRef?.current;
      if (Array.isArray(labels)) for (let i = s.n; i < labels.length; i += 1) labels[i].visible = false;
    }

    const showFallback = !avatars && s.n > 0;
    fig.count = showFallback ? s.n : 0;
    hat.count = fig.count;
    boat.count = s.nb;
    fig.visible = showFallback;
    hat.visible = showFallback;
    boat.visible = s.nb > 0;
    if (showFallback) {
      fig.instanceMatrix.needsUpdate = true;
      hat.instanceMatrix.needsUpdate = true;
      if (fig.instanceColor) fig.instanceColor.needsUpdate = true;
    }
    if (avatars) {
      for (const { mesh, style } of avatars) {
        mesh.visible = mesh.count > 0;
        if (!mesh.visible) continue;
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
        style.needsUpdate = true;
      }
    }
    if (s.nb > 0) boat.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="Người chơi khác">
      <ModelBoundary fallback={null}>
        <Suspense fallback={null}><AvatarBatches batches={batches} /></Suspense>
      </ModelBoundary>
      <instancedMesh
        ref={figureRef}
        args={[res.figure, res.figureMat, MAX_REMOTE]}
        frustumCulled={false}
        castShadow={false}
        receiveShadow={false}
        visible={false}
      />
      <instancedMesh
        ref={hatRef}
        args={[res.hat, res.hatMat, MAX_REMOTE]}
        frustumCulled={false}
        castShadow={false}
        receiveShadow={false}
        visible={false}
      />
      <instancedMesh
        ref={boatRef}
        args={[res.boat, res.boatMat, MAX_REMOTE]}
        frustumCulled={false}
        castShadow={false}
        receiveShadow={false}
        visible={false}
      />
    </group>
  );
}
