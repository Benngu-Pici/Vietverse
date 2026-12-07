import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getNpcAnchor } from '../content/npcAnchors';
import { surface } from '../world/terrain';

const _mat = new T.Matrix4();
const _worldMat = new T.Matrix4();
const _quat = new T.Quaternion();
const _euler = new T.Euler();
const _pos = new T.Vector3();
const _scale = new T.Vector3(1, 1, 1);

function appendColoredPart(parts, rawGeo, color, pos, rot = [0, 0, 0], parentMatrix = null) {
  const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
  rawGeo.dispose();

  _mat.compose(
    _pos.set(pos[0], pos[1], pos[2]),
    _quat.setFromEuler(_euler.set(rot[0], rot[1], rot[2])),
    _scale
  );
  if (parentMatrix) {
    _worldMat.copy(parentMatrix).multiply(_mat);
    g.applyMatrix4(_worldMat);
  } else {
    g.applyMatrix4(_mat);
  }

  g.deleteAttribute('uv');
  g.computeVertexNormals();

  const c = new T.Color();
  try {
    c.set(color);
  } catch {
    c.set('#2e6b5b');
  }
  const count = g.attributes.position.count;
  const values = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) c.toArray(values, i * 3);
  g.setAttribute('color', new T.BufferAttribute(values, 3));
  parts.push(g);
}

function finalizeParts(parts) {
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  return merged;
}

function buildNpcGeometries({ coat = '#2e6b5b', accent = '#e6cfa3', hat = 'non', prop = 'none' }) {
  // 1. Static body + legs + left arm + non-emissive prop (1 draw call)
  const bodyParts = [];
  for (const lx of [-0.13, 0.13]) {
    appendColoredPart(bodyParts, new T.CylinderGeometry(0.095, 0.11, 0.52, 8), '#343339', [lx, 0.28, 0]);
    appendColoredPart(bodyParts, new T.SphereGeometry(0.11, 8, 6), '#4e382d', [lx, 0.03, 0.04]);
  }
  // Traditional Áo Ngũ Thân tunic, sash & collar
  appendColoredPart(bodyParts, new T.CylinderGeometry(0.25, 0.36, 0.84, 10), coat, [0, 0.88, 0]);
  appendColoredPart(bodyParts, new T.CylinderGeometry(0.29, 0.31, 0.1, 10), accent, [0, 0.78, 0]);
  appendColoredPart(bodyParts, new T.CylinderGeometry(0.22, 0.25, 0.11, 10), accent, [0, 1.24, 0.01]);

  // Left arm holding signature prop
  const leftArmMatrix = new T.Matrix4().compose(
    new T.Vector3(-0.31, 1.12, 0.05),
    new T.Quaternion().setFromEuler(new T.Euler(-0.55, 0, -0.14)),
    new T.Vector3(1, 1, 1)
  );
  appendColoredPart(bodyParts, new T.CylinderGeometry(0.075, 0.09, 0.36, 8), coat, [0, -0.16, 0], [0, 0, 0], leftArmMatrix);
  appendColoredPart(bodyParts, new T.SphereGeometry(0.08, 8, 6), '#e4b28a', [0, -0.36, 0.02], [0, 0, 0], leftArmMatrix);

  if (prop === 'book') {
    appendColoredPart(bodyParts, new T.BoxGeometry(0.24, 0.05, 0.3), '#8e191b', [0.06, -0.34, 0.13], [0.4, 0.2, 0], leftArmMatrix);
  } else if (prop === 'scroll') {
    appendColoredPart(bodyParts, new T.CylinderGeometry(0.055, 0.055, 0.42, 8), '#ebd8b2', [0.05, -0.34, 0.12], [0, 0, Math.PI / 2 - 0.2], leftArmMatrix);
  } else if (prop === 'postcards') {
    appendColoredPart(bodyParts, new T.BoxGeometry(0.26, 0.04, 0.19), '#f5ebd4', [0.05, -0.34, 0.12], [0.2, 0.3, 0.1], leftArmMatrix);
  }

  // 2. Right arm (animated waving, 1 draw call)
  const armRParts = [];
  appendColoredPart(armRParts, new T.CylinderGeometry(0.075, 0.09, 0.36, 8), coat, [0, -0.16, 0]);
  appendColoredPart(armRParts, new T.SphereGeometry(0.08, 8, 6), '#e4b28a', [0, -0.36, 0.02]);

  // 3. Head + hair + headgear + eyes (animated nod, 1 draw call)
  const headParts = [];
  appendColoredPart(headParts, new T.SphereGeometry(0.28, 12, 9), '#e4b28a', [0, 0.19, 0]);
  appendColoredPart(headParts, new T.SphereGeometry(0.295, 12, 8), '#2a2224', [0, 0.26, -0.04]);
  if (hat === 'bun') {
    appendColoredPart(headParts, new T.SphereGeometry(0.12, 8, 6), '#2a2224', [0, 0.24, -0.3]);
  } else if (hat === 'khandong') {
    appendColoredPart(headParts, new T.TorusGeometry(0.24, 0.065, 6, 16), '#3c5d72', [0, 0.37, 0], [0.12, 0, 0]);
  } else if (hat === 'non') {
    appendColoredPart(headParts, new T.ConeGeometry(0.52, 0.18, 14), '#e2c58e', [0, 0.42, -0.02]);
  }
  for (const ex of [-0.095, 0.095]) {
    appendColoredPart(headParts, new T.SphereGeometry(0.036, 6, 6), '#271c1e', [ex, 0.19, 0.25]);
  }

  return {
    bodyGeo: finalizeParts(bodyParts),
    armRGeo: finalizeParts(armRParts),
    headGeo: finalizeParts(headParts),
  };
}

function RegistryNpcActor({ npc, anchor, heroPosRef, state, onSelect }) {
  const groupRef = useRef();
  const armRRef = useRef();
  const headRef = useRef();
  const sigilRef = useRef();
  const y = useMemo(() => surface(anchor.x, anchor.z), [anchor.x, anchor.z]);
  const pos = useMemo(() => [anchor.x, y, anchor.z], [anchor.x, y, anchor.z]);

  const appearance = npc.appearance || {};
  const { coat = '#2e6b5b', accent = '#e6cfa3', hat = 'non', prop = 'none' } = appearance;
  const storyteller = Boolean(npc.source);

  const geos = useMemo(() => {
    const parts = buildNpcGeometries({ coat, accent, hat, prop });
    if (!storyteller) return parts;
    const { bodyGeo, armRGeo, headGeo } = parts;
    return { bodyGeo: finalizeParts([
      bodyGeo, armRGeo.rotateX(-0.15).translate(0.31, 1.12, 0),
      headGeo.translate(0, 1.32, 0.02),
    ]) };
  }, [coat, accent, hat, prop, storyteller]);

  const actorMat = useMemo(
    () => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
    []
  );

  useEffect(() => {
    return () => {
      geos.bodyGeo?.dispose();
      geos.armRGeo?.dispose();
      geos.headGeo?.dispose();
    };
  }, [geos]);

  useEffect(() => {
    return () => {
      actorMat.dispose();
    };
  }, [actorMat]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = '';
    };
  }, []);

  useFrame(({ clock }, elapsed) => {
    const dt = Math.min(elapsed, 0.05);
    const t = clock.elapsedTime;
    const g = groupRef.current;
    if (!g) return;

    let near = false;
    if (heroPosRef?.current) {
      const dx = heroPosRef.current.x - anchor.x;
      const dz = heroPosRef.current.z - anchor.z;
      const dist = Math.hypot(dx, dz);
      near = dist < 4.5;
      const wantYaw = near ? Math.atan2(dx, dz) : anchor.facing;
      const diff = Math.atan2(Math.sin(wantYaw - g.rotation.y), Math.cos(wantYaw - g.rotation.y));
      g.rotation.y += diff * (1 - Math.exp(-dt * 5.5));
    }

    if (headRef.current) {
      headRef.current.rotation.x = Math.sin(t * 1.8 + anchor.x) * 0.04;
      headRef.current.rotation.z = near ? Math.sin(t * 3.1) * 0.06 : 0;
    }

    if (armRRef.current) {
      const waveX = near ? -1.85 : -0.15;
      const waveZ = near ? 0.35 + Math.sin(t * 7.5) * 0.25 : 0.12;
      const a = 1 - Math.exp(-dt * 9);
      armRRef.current.rotation.x += (waveX - armRRef.current.rotation.x) * a;
      armRRef.current.rotation.z += (waveZ - armRRef.current.rotation.z) * a;
    }

    if (sigilRef.current) {
      sigilRef.current.position.y = 2.26 + Math.sin(t * 3.2 + anchor.z) * 0.07;
      sigilRef.current.rotation.y = t * 1.4;
    }
  });

  const isChapterNpc = Boolean(npc.chapterId);
  const done = isChapterNpc ? state.printed : state.solved;
  const ready = isChapterNpc && state.solved && !state.printed;
  const sigilColor = done ? '#2d7a5e' : ready ? '#d9a44c' : '#8e191b';
  const statusLabel = isChapterNpc
    ? state.printed
      ? 'Đã in bài'
      : state.solved
        ? 'Đem về xưởng'
        : npc.provinceName
    : state.solved
      ? 'Đã trò chuyện'
      : npc.debugOnly
        ? `${npc.provinceName} · Debug`
        : npc.provinceName;

  return (
    <group
      ref={groupRef}
      name={`NPC · ${npc.name}`}
      position={pos}
      rotation-y={anchor.facing}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(npc.id);
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
    >
      {/* Merged Body + Legs + Left Arm + Non-Emissive Prop */}
      <mesh geometry={geos.bodyGeo} material={actorMat} castShadow={!storyteller} receiveShadow />

      {/* Emissive Lantern Prop (kept separate for warm glow) */}
      {prop === 'lantern' && !storyteller && (
        <group position={[-0.31, 1.12, 0.05]} rotation={[-0.55, 0, -0.14]}>
          <mesh position={[0.05, -0.44, 0.14]} scale={[1, 1.2, 1]} castShadow>
            <sphereGeometry args={[0.13, 10, 8]} />
            <meshStandardMaterial
              color="#a92224"
              emissive="#e8a148"
              emissiveIntensity={0.65}
              roughness={0.48}
            />
          </mesh>
        </group>
      )}

      {/* Right Arm (Waves when explorer approaches) */}
      {!storyteller && <group ref={armRRef} position={[0.31, 1.12, 0]}>
        <mesh geometry={geos.armRGeo} material={actorMat} castShadow />
      </group>}

      {/* Head & Hair/Headgear */}
      {!storyteller && <group ref={headRef} position={[0, 1.32, 0.02]}>
        <mesh geometry={geos.headGeo} material={actorMat} castShadow />
      </group>}

      {/* Floating Minimalist Quest Sigil */}
      {!storyteller && <mesh ref={sigilRef} position={[0, 2.26, 0]}>
        <octahedronGeometry args={[0.14, 0]} />
        <meshStandardMaterial
          color={sigilColor}
          emissive={sigilColor}
          emissiveIntensity={0.4}
          roughness={0.35}
        />
      </mesh>}

      {/* Clean Nameplate */}
      <Html position={[0, 2.58, 0]} center distanceFactor={16} zIndexRange={[8, 0]}>
        <div className={`harbor-npc-tag${done ? ' is-done' : ready ? ' is-ready' : ''}`}>
          <span>{npc.name}</span>
          <em>{statusLabel}</em>
        </div>
      </Html>
    </group>
  );
}

export default function NpcManager({ npcs = [], heroPosRef, progress, onSelectNpc }) {
  return (
    <>
      {npcs.map((npc) => {
        const anchor = getNpcAnchor(npc.anchorId, 'v2');
        if (!anchor) return null;
        const progressKey = npc.chapterId || npc.id;
        return (
          <RegistryNpcActor
            key={npc.id}
            npc={npc}
            anchor={anchor}
            heroPosRef={heroPosRef}
            state={{
              rubbing: Boolean(progress?.rubbings?.[progressKey]),
              solved: Boolean(progress?.solved?.[progressKey]),
              printed: Boolean(progress?.printed?.[progressKey]),
            }}
            onSelect={onSelectNpc}
          />
        );
      })}
    </>
  );
}
