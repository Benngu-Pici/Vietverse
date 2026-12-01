import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as T from 'three';
import { CHAPTERS, PRESS_STATION } from '../content/chapters';
import { cabins, edge, surface, waveHeight } from '../world/ground';

// Crisp canvas texture for the Vietverse Print Shop Lacquer Signboard
function createSignTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7e1618';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#c8ad78';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.strokeStyle = 'rgba(200,173,120,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 480, 96);
  ctx.fillStyle = '#faf7f0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText('VIETVERSE', 256, 48);
  ctx.fillStyle = '#e7cf9d';
  ctx.font = '600 18px sans-serif';
  ctx.fillText('XƯỞNG IN BẢN SẮC VIỆT', 256, 86);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

// Crisp canvas texture for vertical crimson silk banners bearing the Vietverse "V" crest
function createBannerTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8e191b';
  ctx.fillRect(0, 0, 128, 256);
  ctx.strokeStyle = '#c8ad78';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, 112, 240);
  // Subtle diamond motif
  ctx.beginPath();
  ctx.moveTo(64, 42);
  ctx.lineTo(100, 108);
  ctx.lineTo(64, 174);
  ctx.lineTo(28, 108);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(232,208,155,0.65)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#faf7f0';
  ctx.font = '700 66px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('V', 64, 112);
  ctx.fillStyle = '#e7cf9d';
  ctx.font = '700 15px sans-serif';
  ctx.fillText('VIETVERSE', 64, 212);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

// Individual stylized Vietnamese Story Keeper NPC standing at a station
function StoryKeeperActor({ chapter, heroPosRef, state, onSelect }) {
  const groupRef = useRef();
  const armRRef = useRef();
  const headRef = useRef();
  const sigilRef = useRef();
  const y = useMemo(() => surface(chapter.npc.x, chapter.npc.z), [chapter]);

  useFrame(({ clock }, elapsed) => {
    const dt = Math.min(elapsed, 0.05);
    const t = clock.elapsedTime;
    const g = groupRef.current;
    if (!g) return;

    // Smoothly turn toward the explorer when nearby
    let near = false;
    if (heroPosRef?.current) {
      const dx = heroPosRef.current.x - chapter.npc.x;
      const dz = heroPosRef.current.z - chapter.npc.z;
      const dist = Math.hypot(dx, dz);
      near = dist < 4.5;
      const wantYaw = near ? Math.atan2(dx, dz) : chapter.npc.facing;
      const diff = Math.atan2(Math.sin(wantYaw - g.rotation.y), Math.cos(wantYaw - g.rotation.y));
      g.rotation.y += diff * (1 - Math.exp(-dt * 5.5));
    }

    if (headRef.current) {
      headRef.current.rotation.x = Math.sin(t * 1.8 + chapter.npc.x) * 0.04;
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
      sigilRef.current.position.y = 2.26 + Math.sin(t * 3.2 + chapter.npc.z) * 0.07;
      sigilRef.current.rotation.y = t * 1.4;
    }
  });

  const sigilColor = state.printed ? '#2d7a5e' : state.solved ? '#d9a44c' : '#8e191b';

  return (
    <group
      ref={groupRef}
      position={[chapter.npc.x, y, chapter.npc.z]}
      rotation-y={chapter.npc.facing}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(chapter.id);
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
    >
      {/* Legs & Shoes */}
      {[-0.13, 0.13].map((lx, i) => (
        <group key={i} position={[lx, 0.28, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.095, 0.11, 0.52, 8]} />
            <meshStandardMaterial color="#343339" roughness={0.86} />
          </mesh>
          <mesh position={[0, -0.25, 0.04]} castShadow>
            <sphereGeometry args={[0.11, 8, 6]} />
            <meshStandardMaterial color="#4e382d" roughness={0.82} />
          </mesh>
        </group>
      ))}

      {/* Traditional Áo Ngũ Thân Tunic */}
      <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.25, 0.36, 0.84, 10]} />
        <meshStandardMaterial color={chapter.npc.coat} roughness={0.8} flatShading />
      </mesh>
      {/* Woven Sash / Collar */}
      <mesh position={[0, 0.78, 0]} castShadow>
        <cylinderGeometry args={[0.29, 0.31, 0.1, 10]} />
        <meshStandardMaterial color={chapter.npc.accent} roughness={0.72} />
      </mesh>
      <mesh position={[0, 1.24, 0.01]} castShadow>
        <cylinderGeometry args={[0.22, 0.25, 0.11, 10]} />
        <meshStandardMaterial color={chapter.npc.accent} roughness={0.8} />
      </mesh>

      {/* Left Arm Holding Signature Prop */}
      <group position={[-0.31, 1.12, 0.05]} rotation={[-0.55, 0, -0.14]}>
        <mesh position={[0, -0.16, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.09, 0.36, 8]} />
          <meshStandardMaterial color={chapter.npc.coat} roughness={0.82} />
        </mesh>
        <mesh position={[0, -0.36, 0.02]} castShadow>
          <sphereGeometry args={[0.08, 8, 6]} />
          <meshStandardMaterial color="#e4b28a" roughness={0.74} />
        </mesh>
        {/* Prop: notebook / nautical scroll / postcard stack */}
        {chapter.npc.prop === 'book' && (
          <mesh position={[0.06, -0.34, 0.13]} rotation={[0.4, 0.2, 0]} castShadow>
            <boxGeometry args={[0.24, 0.05, 0.3]} />
            <meshStandardMaterial color="#8e191b" roughness={0.75} />
          </mesh>
        )}
        {chapter.npc.prop === 'scroll' && (
          <mesh position={[0.05, -0.34, 0.12]} rotation={[0, 0, Math.PI / 2 - 0.2]} castShadow>
            <cylinderGeometry args={[0.055, 0.055, 0.42, 8]} />
            <meshStandardMaterial color="#ebd8b2" roughness={0.85} />
          </mesh>
        )}
        {chapter.npc.prop === 'postcards' && (
          <mesh position={[0.05, -0.34, 0.12]} rotation={[0.2, 0.3, 0.1]} castShadow>
            <boxGeometry args={[0.26, 0.04, 0.19]} />
            <meshStandardMaterial color="#f5ebd4" roughness={0.85} />
          </mesh>
        )}
      </group>

      {/* Right Arm (Waves when explorer approaches) */}
      <group ref={armRRef} position={[0.31, 1.12, 0]}>
        <mesh position={[0, -0.16, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.09, 0.36, 8]} />
          <meshStandardMaterial color={chapter.npc.coat} roughness={0.82} />
        </mesh>
        <mesh position={[0, -0.36, 0.02]} castShadow>
          <sphereGeometry args={[0.08, 8, 6]} />
          <meshStandardMaterial color="#e4b28a" roughness={0.74} />
        </mesh>
      </group>

      {/* Head & Hair/Turban */}
      <group ref={headRef} position={[0, 1.32, 0.02]}>
        <mesh position={[0, 0.19, 0]} castShadow>
          <sphereGeometry args={[0.28, 12, 9]} />
          <meshStandardMaterial color="#e4b28a" roughness={0.74} />
        </mesh>
        <mesh position={[0, 0.26, -0.04]} castShadow>
          <sphereGeometry args={[0.295, 12, 8]} />
          <meshStandardMaterial color="#2a2224" roughness={0.85} />
        </mesh>
        {/* Hair bun or traditional khăn đóng */}
        {chapter.id === 'hanoi' && (
          <mesh position={[0, 0.24, -0.3]} castShadow>
            <sphereGeometry args={[0.12, 8, 6]} />
            <meshStandardMaterial color="#2a2224" roughness={0.85} />
          </mesh>
        )}
        {chapter.id === 'danang' && (
          <mesh position={[0, 0.37, 0]} rotation={[0.12, 0, 0]} castShadow>
            <torusGeometry args={[0.24, 0.065, 6, 16]} />
            <meshStandardMaterial color="#3c5d72" roughness={0.82} />
          </mesh>
        )}
        {chapter.id === 'saigon' && (
          <mesh position={[0, 0.42, -0.02]} castShadow>
            <coneGeometry args={[0.52, 0.18, 14]} />
            <meshStandardMaterial color="#e2c58e" roughness={0.86} flatShading />
          </mesh>
        )}
        {/* Friendly Eyes */}
        {[-0.095, 0.095].map((ex, i) => (
          <mesh key={i} position={[ex, 0.19, 0.25]}>
            <sphereGeometry args={[0.036, 6, 6]} />
            <meshStandardMaterial color="#271c1e" roughness={0.25} />
          </mesh>
        ))}
      </group>

      {/* Floating Minimalist Quest Sigil */}
      <mesh ref={sigilRef} position={[0, 2.26, 0]}>
        <octahedronGeometry args={[0.14, 0]} />
        <meshStandardMaterial color={sigilColor} emissive={sigilColor} emissiveIntensity={0.4} roughness={0.35} />
      </mesh>

      {/* Clean Nameplate */}
      <Html position={[0, 2.58, 0]} center distanceFactor={16} zIndexRange={[8, 0]}>
        <div className={`harbor-npc-tag${state.printed ? ' is-done' : state.solved ? ' is-ready' : ''}`}>
          <span>{chapter.npc.name}</span>
          <em>{state.printed ? 'Đã in bài' : state.solved ? 'Đem về xưởng' : chapter.provinceName}</em>
        </div>
      </Html>
    </group>
  );
}

// Vietverse Brand Signage + Swaying Silk Banners + Press Station Beacon at Xưởng In
function VietverseBrandSignage({ readyCount, printedHanoi, onOpenPress }) {
  const shop = cabins[0];
  const shopY = useMemo(() => surface(shop.x, shop.z), [shop]);
  const signTex = useMemo(() => createSignTexture(), []);
  const bannerTex = useMemo(() => createBannerTexture(), []);
  const bannerLRef = useRef();
  const bannerRRef = useRef();
  const sealRef = useRef();

  useEffect(() => {
    return () => {
      signTex.dispose();
      bannerTex.dispose();
    };
  }, [signTex, bannerTex]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (bannerLRef.current) {
      bannerLRef.current.rotation.x = 0.07 * Math.sin(t * 2.1);
      bannerLRef.current.rotation.z = 0.05 * Math.cos(t * 1.7);
    }
    if (bannerRRef.current) {
      bannerRRef.current.rotation.x = 0.07 * Math.sin(t * 2.1 + 1.1);
      bannerRRef.current.rotation.z = -0.05 * Math.cos(t * 1.7 + 0.6);
    }
    if (sealRef.current) {
      sealRef.current.position.y = 0.92 + Math.sin(t * 3.4) * 0.06;
      sealRef.current.rotation.y = t * 1.2;
    }
  });

  return (
    <group>
      {/* Crisp VIETVERSE · XƯỞNG IN BẢN SẮC Lacquer Plaque over the Print Shop Door */}
      <mesh position={[shop.x, shopY + 2.48, shop.z + shop.d * 0.56 + 0.068]}>
        <planeGeometry args={[1.92, 0.46]} />
        <meshStandardMaterial
          map={signTex}
          emissive="#8e191b"
          emissiveIntensity={printedHanoi ? 0.35 : 0.08}
          roughness={0.52}
        />
      </mesh>

      {/* Two Fluttering Crimson Silk VIETVERSE Banners Flanking the Print Shop */}
      {[-1, 1].map((side) => (
        <group key={side} position={[shop.x + side * 2.55, shopY, shop.z + shop.d * 0.55 + 0.35]}>
          <mesh position={[0, 1.55, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.058, 3.1, 7]} />
            <meshStandardMaterial color="#5d3f2c" roughness={0.88} />
          </mesh>
          <mesh position={[0, 3.14, 0]}>
            <sphereGeometry args={[0.09, 8, 6]} />
            <meshStandardMaterial color="#b48f4e" roughness={0.45} metalness={0.35} />
          </mesh>
          <mesh position={[side * -0.28, 2.94, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.028, 0.028, 0.65, 6]} />
            <meshStandardMaterial color="#6e4b34" roughness={0.88} />
          </mesh>
          <group ref={side === -1 ? bannerLRef : bannerRRef} position={[side * -0.32, 2.92, 0]}>
            <mesh position={[0, -0.58, 0]} castShadow>
              <planeGeometry args={[0.56, 1.12]} />
              <meshStandardMaterial map={bannerTex} side={T.DoubleSide} roughness={0.72} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Bàn Triện Rồng Vàng (Interactive Printing Press Table right at Print Shop porch) */}
      <group
        position={[PRESS_STATION.x, surface(PRESS_STATION.x, PRESS_STATION.z), PRESS_STATION.z]}
        onClick={(e) => {
          e.stopPropagation();
          onOpenPress?.();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
        }}
      >
        <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 0.72, 0.68]} />
          <meshStandardMaterial color="#714b34" roughness={0.84} />
        </mesh>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.22, 0.08, 0.78]} />
          <meshStandardMaterial color="#966544" roughness={0.78} />
        </mesh>
        {/* Sheet of Giấy Dó waiting on the press */}
        <mesh position={[-0.12, 0.79, 0]} rotation={[-Math.PI / 2, 0, 0.06]}>
          <planeGeometry args={[0.42, 0.56]} />
          <meshStandardMaterial color="#faf4e4" roughness={0.9} />
        </mesh>
        {/* Red-Lacquer Golden Dragon Stamp */}
        <group ref={sealRef} position={[0.28, 0.92, 0.04]}>
          <mesh castShadow>
            <boxGeometry args={[0.18, 0.16, 0.18]} />
            <meshStandardMaterial color="#8e191b" emissive="#8e191b" emissiveIntensity={readyCount > 0 ? 0.5 : 0.1} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.13, 0]}>
            <octahedronGeometry args={[0.09, 0]} />
            <meshStandardMaterial color="#c9a45c" emissive="#b58d42" emissiveIntensity={readyCount > 0 ? 0.55 : 0.1} roughness={0.35} metalness={0.3} />
          </mesh>
        </group>
        {readyCount > 0 && (
          <Html position={[0, 1.55, 0]} center distanceFactor={15} zIndexRange={[9, 0]}>
            <div className="harbor-npc-tag is-press">
              <span>Bàn Triện Vietverse</span>
              <em>Dập triện in bài ({readyCount})</em>
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}

// Persistent 3D World Restoration unlocked as each chapter card is minted!
function WorldRestoration({ printed, moodRef }) {
  const junkRef = useRef();
  const hoaDangRefs = useRef([]);
  const skyLanternRefs = useRef([]);
  const shop = cabins[0];
  const shopY = useMemo(() => surface(shop.x, shop.z), [shop]);

  const hoaDangSeeds = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        baseX: -14 + i * 2.55,
        zOff: ((i % 3) - 1) * 1.15,
        speed: 0.24 + (i % 4) * 0.06,
        phase: i * 1.15,
      })),
    []
  );

  const skySeeds = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => ({
        x: ((i * 5.7) % 20) - 10,
        z: ((i * 4.3) % 14) - 7,
        phase: i * 1.9,
        speed: 0.42 + (i % 3) * 0.12,
      })),
    []
  );

  const allPrinted = Boolean(printed.hanoi && printed.danang && printed.saigon);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const nf = moodRef?.current?.nightFactor ?? 0;

    // 1. Đà Nẵng restoration: Traditional Junk Sailboat gently bobbing in western river channel
    if (printed.danang && junkRef.current) {
      const jx = -6.2 + Math.sin(t * 0.35) * 0.18;
      const jz = 0.2 + Math.cos(t * 0.3) * 0.14;
      const hc = waveHeight(jx, jz, t);
      const hb = waveHeight(jx + 1.6, jz, t);
      const hs = waveHeight(jx - 1.6, jz, t);
      junkRef.current.position.set(jx, hc + 0.16, jz);
      junkRef.current.rotation.z = Math.atan2(hb - hs, 3.2) * 1.3;
      junkRef.current.rotation.x = 0.04 * Math.sin(t * 1.3);
    }

    // 2. TP.HCM restoration: 12 Lotus Water Lanterns (Hoa Đăng) drifting gracefully along the river
    if (printed.saigon) {
      for (let i = 0; i < hoaDangSeeds.length; i++) {
        const g = hoaDangRefs.current[i];
        if (!g) continue;
        const s = hoaDangSeeds[i];
        const x = ((s.baseX + t * s.speed + 18) % 36) - 18;
        const midZ = (edge(x, -1) + edge(x, 1)) * 0.5 + s.zOff;
        const y = waveHeight(x, midZ, t) + 0.06;
        g.position.set(x, y, midZ);
        g.rotation.y = t * 0.35 + s.phase;
        g.scale.setScalar(0.95 + nf * 0.18);
      }
    }

    // 3. Full Harbor Restoration (3/3): Celebratory gentle sky lanterns ascending
    if (allPrinted) {
      for (let i = 0; i < skySeeds.length; i++) {
        const g = skyLanternRefs.current[i];
        if (!g) continue;
        const s = skySeeds[i];
        const cycle = (t * s.speed + s.phase) % 9.5;
        g.position.set(s.x + Math.sin(t * 0.6 + s.phase) * 0.8, 2.2 + cycle * 0.95, s.z + Math.cos(t * 0.5 + s.phase) * 0.6);
        const fade = cycle < 1.2 ? cycle / 1.2 : cycle > 8.2 ? Math.max(0, (9.5 - cycle) / 1.3) : 1;
        g.scale.setScalar(0.85 * fade);
      }
    }
  });

  return (
    <group>
      {/* Restoration 1 (Hà Nội): Festive Lacquer-Red Lantern Garland & Warm Glow at Print Shop */}
      {printed.hanoi && (
        <group position={[shop.x, shopY + 2.82, shop.z + shop.d * 0.58 + 0.35]}>
          {[-1.8, -0.9, 0, 0.9, 1.8].map((lx, idx) => (
            <group key={idx} position={[lx, -0.15 * Math.cos((lx / 1.8) * 1.1), 0]}>
              <mesh scale={[1, 1.18, 1]}>
                <sphereGeometry args={[0.14, 10, 8]} />
                <meshStandardMaterial
                  color={idx % 2 === 0 ? '#a92224' : '#e8c482'}
                  emissive="#f2a24a"
                  emissiveIntensity={0.85}
                  roughness={0.45}
                />
              </mesh>
            </group>
          ))}
          <pointLight position={[0, -0.2, 0.6]} color="#f5b062" distance={10} decay={2} intensity={2.2} />
        </group>
      )}

      {/* Restoration 2 (Đà Nẵng): Handcrafted Wooden Junk Sailboat Moored West of Bridge */}
      {printed.danang && (
        <group ref={junkRef} position={[-6.2, 0.16, 0.2]} rotation-y={0.22}>
          {/* Hull */}
          <mesh scale={[3.8, 0.62, 1.48]} castShadow receiveShadow>
            <sphereGeometry args={[0.5, 12, 8, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52]} />
            <meshStandardMaterial color="#6e452b" roughness={0.84} flatShading side={T.DoubleSide} />
          </mesh>
          {/* Deck */}
          <mesh position={[0, 0.04, 0]} scale={[3.1, 0.08, 1.1]} receiveShadow>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#b38255" roughness={0.88} />
          </mesh>
          {/* Wooden cabin */}
          <mesh position={[-0.75, 0.38, 0]} castShadow>
            <boxGeometry args={[1.05, 0.62, 0.9]} />
            <meshStandardMaterial color="#875538" roughness={0.86} />
          </mesh>
          {/* Mast + Traditional Ribbed Ochre Bat-Wing Junk Sail */}
          <mesh position={[0.25, 1.55, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.065, 3.0, 7]} />
            <meshStandardMaterial color="#583824" roughness={0.9} />
          </mesh>
          <mesh position={[0.25, 1.72, 0.06]} rotation={[0, 0.25, 0.04]} castShadow>
            <boxGeometry args={[1.65, 1.75, 0.045]} />
            <meshStandardMaterial color="#d8ae6e" roughness={0.88} />
          </mesh>
          {/* Sail bamboo ribs */}
          {[-0.55, -0.15, 0.25, 0.65].map((ry, idx) => (
            <mesh key={idx} position={[0.25, 1.72 + ry, 0.09]} rotation={[0, 0.25, 0.04]}>
              <boxGeometry args={[1.7, 0.04, 0.04]} />
              <meshStandardMaterial color="#6d4830" roughness={0.9} />
            </mesh>
          ))}
          {/* Crimson Lacquer Mast Pennant */}
          <mesh position={[0.55, 2.95, 0]} rotation={[0, 0.2, 0]}>
            <boxGeometry args={[0.65, 0.16, 0.025]} />
            <meshStandardMaterial color="#8e191b" roughness={0.7} />
          </mesh>
        </group>
      )}

      {/* Restoration 3 (TP.HCM): Floating Lotus Water Lanterns (Hoa Đăng) */}
      {printed.saigon && (
        <group>
          {hoaDangSeeds.map((_, idx) => (
            <group
              key={idx}
              ref={(el) => {
                hoaDangRefs.current[idx] = el;
              }}
            >
              <mesh position={[0, 0.02, 0]}>
                <cylinderGeometry args={[0.2, 0.13, 0.08, 6]} />
                <meshStandardMaterial
                  color={idx % 2 === 0 ? '#f3d8b8' : '#e79aa2'}
                  emissive="#e89a4c"
                  emissiveIntensity={0.65}
                  roughness={0.55}
                />
              </mesh>
              <mesh position={[0, 0.09, 0]}>
                <sphereGeometry args={[0.055, 6, 6]} />
                <meshStandardMaterial color="#fff3d1" emissive="#f4b65c" emissiveIntensity={1.6} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Grand Finale (3/3): Ascending Warm Sky Lanterns */}
      {allPrinted && (
        <group>
          {skySeeds.map((_, idx) => (
            <group
              key={idx}
              ref={(el) => {
                skyLanternRefs.current[idx] = el;
              }}
            >
              <mesh scale={[1, 1.25, 1]}>
                <cylinderGeometry args={[0.16, 0.11, 0.26, 8]} />
                <meshStandardMaterial
                  color="#f5d59c"
                  emissive="#eb9c48"
                  emissiveIntensity={1.25}
                  roughness={0.45}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

export default function StoryKeepers({ heroPosRef, progress, moodRef, onSelectChapter, onOpenPress }) {
  const readyCount = CHAPTERS.filter((c) => progress.solved[c.id] && !progress.printed[c.id]).length;
  return (
    <>
      {CHAPTERS.map((chapter) => (
        <StoryKeeperActor
          key={chapter.id}
          chapter={chapter}
          heroPosRef={heroPosRef}
          state={{
            rubbing: Boolean(progress.rubbings[chapter.id]),
            solved: Boolean(progress.solved[chapter.id]),
            printed: Boolean(progress.printed[chapter.id]),
          }}
          onSelect={onSelectChapter}
        />
      ))}
      <VietverseBrandSignage
        readyCount={readyCount}
        printedHanoi={Boolean(progress.printed.hanoi)}
        onOpenPress={onOpenPress}
      />
      <WorldRestoration printed={progress.printed} moodRef={moodRef} />
    </>
  );
}
