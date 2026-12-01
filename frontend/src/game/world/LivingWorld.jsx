import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { trees, edge, surface, deckHeight, waveHeight, cabins, SKIFF_START } from './ground';

const DUMMY = new T.Object3D();
const COLOR = new T.Color();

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
function SwayingReeds() {
  const meshRef = useRef();
  const blades = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 42; i++) {
      const cx = ((i * 11.17) % 56) - 28;
      const side = i % 2 ? 1 : -1;
      const cz = edge(cx, side) + side * (0.45 + ((i * 1.37) % 3.2));
      if (Math.abs(cx) < 2.2) continue;
      const cy = surface(cx, cz);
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
    return arr;
  }, []);

  useEffect(() => {
    const inst = meshRef.current;
    if (!inst) return;
    blades.forEach((_, i) => {
      COLOR.set(i % 3 === 0 ? '#8a9a58' : i % 3 === 1 ? '#72894f' : '#9aa664');
      inst.setColorAt(i, COLOR);
    });
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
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

// Buoyant handcrafted Vietnamese sampan boat gently rocking on the river waves
function FloatingSampan({ boatPosRef, moodRef, skiff }) {
  const boatRef = useRef();
  const oarRef = useRef();
  const lanternRef = useRef();
  const lanternMatRef = useRef();
  const lanternLightRef = useRef();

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
    <group ref={boatRef} position={[SKIFF_START.x, 0.12, SKIFF_START.z]}>
      {/* Curved wooden sampan hull */}
      <mesh position={[0, 0.05, 0]} scale={[2.8, 0.48, 1.12]} castShadow receiveShadow>
        <sphereGeometry args={[0.5, 12, 8, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52]} />
        <meshStandardMaterial color="#7b5237" roughness={0.86} flatShading side={T.DoubleSide} />
      </mesh>
      {/* Inner floorboard */}
      <mesh position={[0, -0.02, 0]} scale={[2.1, 0.07, 0.72]} receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#a6754d" roughness={0.9} />
      </mesh>
      {/* Gunwale wooden trim */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, 0.14, side * 0.48]} rotation={[0, 0, 0]} castShadow>
          <boxGeometry args={[2.3, 0.07, 0.07]} />
          <meshStandardMaterial color="#5e3d28" roughness={0.88} />
        </mesh>
      ))}
      {/* Cross bench seats */}
      {[-0.55, 0.35].map((sx, idx) => (
        <mesh key={idx} position={[sx, 0.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 0.055, 0.88]} />
          <meshStandardMaterial color="#b98657" roughness={0.88} />
        </mesh>
      ))}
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
      <mesh position={[1.18, 0.45, 0]} rotation={[0, 0, -0.28]} castShadow>
        <cylinderGeometry args={[0.025, 0.032, 0.9, 6]} />
        <meshStandardMaterial color="#5c3d29" roughness={0.9} />
      </mesh>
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

  const anchors = useMemo(() => {
    const shop = cabins[0];
    const shopY = surface(shop.x, shop.z);
    return [
      { pos: [-1.34, deckHeight(-1.9) + 1.55, -1.9], armX: 0.22, color: '#be3428' },
      { pos: [1.34, deckHeight(1.9) + 1.55, 1.9], armX: -0.22, color: '#e6c281' },
      { pos: [shop.x - 1.32, shopY + 2.52, shop.z + shop.d * 0.56 + 0.14], armX: 0, color: '#be3428' },
      { pos: [shop.x + 1.32, shopY + 2.52, shop.z + shop.d * 0.56 + 0.14], armX: 0, color: '#be3428' },
    ];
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
      {/* Warm atmospheric point lights on the bridge & print shop porch at night */}
      <pointLight ref={bridgeLightRef} position={[0, 2.2, 0]} color="#f5b46b" distance={11} decay={2} intensity={0} />
      <pointLight ref={shopLightRef} position={[-5, 2.9, -6.5]} color="#f4ad62" distance={10} decay={2} intensity={0} />
    </group>
  );
}

// Graceful koi fish swimming visibly just beneath the shallow turquoise water
function SwimmingFish() {
  const fishRefs = useRef([]);
  const tailRefs = useRef([]);
  const school = useMemo(
    () => [
      { cx: -4.2, cz: 0.4, rx: 2.2, rz: 1.1, speed: 0.48, phase: 0.2, color: '#e56a3c', scale: 1.0 },
      { cx: -5.1, cz: -0.7, rx: 1.8, rz: 0.9, speed: 0.56, phase: 2.1, color: '#f2e8d5', scale: 0.85 },
      { cx: 3.1, cz: 1.4, rx: 1.7, rz: 0.8, speed: 0.52, phase: 1.1, color: '#d95734', scale: 0.92 },
      { cx: 8.6, cz: -0.4, rx: 2.3, rz: 1.2, speed: 0.44, phase: 3.4, color: '#e8a855', scale: 1.05 },
      { cx: -9.5, cz: -0.2, rx: 2.5, rz: 1.1, speed: 0.42, phase: 4.5, color: '#e56a3c', scale: 0.95 },
      { cx: 2.6, cz: -1.6, rx: 1.5, rz: 0.7, speed: 0.6, phase: 5.2, color: '#f3e5cf', scale: 0.78 },
    ],
    []
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < school.length; i++) {
      const f = school[i];
      const g = fishRefs.current[i];
      if (!g) continue;
      const a = t * f.speed + f.phase;
      // Smooth figure-8 path in the channel
      const x = f.cx + Math.sin(a) * f.rx;
      const z = f.cz + Math.sin(a * 2) * 0.5 * f.rz;
      const vx = Math.cos(a) * f.rx * f.speed;
      const vz = Math.cos(a * 2) * f.rz * f.speed;
      g.position.set(x, -0.09 + 0.02 * Math.sin(t * 2 + i), z);
      g.rotation.y = Math.atan2(vx, vz);
      const tail = tailRefs.current[i];
      if (tail) tail.rotation.y = 0.42 * Math.sin(t * 9.5 + i * 1.7);
    }
  });

  return (
    <group>
      {school.map((f, idx) => (
        <group
          key={idx}
          ref={(el) => {
            fishRefs.current[idx] = el;
          }}
          scale={f.scale}
        >
          <mesh scale={[0.13, 0.1, 0.36]}>
            <sphereGeometry args={[0.5, 8, 6]} />
            <meshStandardMaterial color={f.color} roughness={0.5} />
          </mesh>
          <mesh
            ref={(el) => {
              tailRefs.current[idx] = el;
            }}
            position={[0, 0, -0.2]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <coneGeometry args={[0.09, 0.18, 4]} />
            <meshStandardMaterial color={f.color} roughness={0.55} />
          </mesh>
        </group>
      ))}
    </group>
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

export default function LivingWorld({ moodRef, boatPosRef, skiff, vfxQueueRef }) {
  return (
    <>
      <SwayingTrees />
      <SwayingReeds />
      <FloatingSampan boatPosRef={boatPosRef} moodRef={moodRef} skiff={skiff} />
      <SwingingLanterns moodRef={moodRef} />
      <SwimmingFish />
      <AtmosphereParticles moodRef={moodRef} />
      <EffectParticles vfxQueueRef={vfxQueueRef} />
    </>
  );
}
