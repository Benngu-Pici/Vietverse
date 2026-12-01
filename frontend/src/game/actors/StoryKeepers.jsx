import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as T from 'three';
import { CHAPTERS } from '../content/chapters';
import { PRINT_SHOP } from '../world/Harbor';
import { PRESS_POSITION_V2 } from '../world/storySites';
import { surface, waveHeight } from '../world/terrain';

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

// Vietverse Brand Signage + Swaying Silk Banners + Press Station Beacon at Xưởng In
function VietverseBrandSignage({ readyCount, printedHanoi, onOpenPress }) {
  const shop = PRINT_SHOP;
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
        position={[PRESS_POSITION_V2.x, surface(PRESS_POSITION_V2.x, PRESS_POSITION_V2.z), PRESS_POSITION_V2.z]}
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
  const lotusBases = useRef();
  const lotusLights = useRef();
  const skyLanterns = useRef();
  const transform = useMemo(() => new T.Object3D(), []);
  const shop = PRINT_SHOP;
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

  useEffect(() => {
    if (!printed.saigon || !lotusBases.current) return;
    const color = new T.Color();
    for (let i = 0; i < hoaDangSeeds.length; i++) {
      lotusBases.current.setColorAt(i, color.set(i % 2 === 0 ? '#f3d8b8' : '#e79aa2'));
    }
    if (lotusBases.current.instanceColor) lotusBases.current.instanceColor.needsUpdate = true;
  }, [printed.saigon, hoaDangSeeds]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const nf = moodRef?.current?.nightFactor ?? 0;

    // 1. Đà Nẵng restoration: Traditional junk sailboat gently bobbing off the east cove
    if (printed.danang && junkRef.current) {
      const jx = 24.5 + Math.sin(t * 0.35) * 0.18;
      const jz = 12.5 + Math.cos(t * 0.3) * 0.14;
      const hc = waveHeight(jx, jz, t);
      const hb = waveHeight(jx + 1.6, jz, t);
      const hs = waveHeight(jx - 1.6, jz, t);
      junkRef.current.position.set(jx, hc + 0.16, jz);
      junkRef.current.rotation.z = Math.atan2(hb - hs, 3.2) * 1.3;
      junkRef.current.rotation.x = 0.04 * Math.sin(t * 1.3);
    }

    // 2. TP.HCM restoration: 12 Lotus Water Lanterns (Hoa Đăng) drifting gracefully along the river
    if (printed.saigon && lotusBases.current && lotusLights.current) {
      for (let i = 0; i < hoaDangSeeds.length; i++) {
        const s = hoaDangSeeds[i];
        const x = (s.baseX + t * s.speed + 18) % 36 - 18;
        const z = 19.2 + s.zOff * 0.5;
        const y = waveHeight(x, z, t) + 0.06;
        const scale = 0.95 + nf * 0.18;
        transform.position.set(x, y + 0.02 * scale, z);
        transform.rotation.set(0, t * 0.35 + s.phase, 0);
        transform.scale.setScalar(scale);
        transform.updateMatrix();
        lotusBases.current.setMatrixAt(i, transform.matrix);
        transform.position.y = y + 0.09 * scale;
        transform.updateMatrix();
        lotusLights.current.setMatrixAt(i, transform.matrix);
      }
      lotusBases.current.instanceMatrix.needsUpdate = true;
      lotusLights.current.instanceMatrix.needsUpdate = true;
    }

    // 3. Full Harbor Restoration (3/3): Celebratory gentle sky lanterns ascending
    if (allPrinted && skyLanterns.current) {
      for (let i = 0; i < skySeeds.length; i++) {
        const s = skySeeds[i];
        const cycle = (t * s.speed + s.phase) % 9.5;
        transform.position.set(
          s.x + Math.sin(t * 0.6 + s.phase) * 0.8, 2.2 + cycle * 0.95, s.z + Math.cos(t * 0.5 + s.phase) * 0.6,
        );
        transform.rotation.set(0, 0, 0);
        const scale = 0.85 * Math.min(1, cycle / 1.2, (9.5 - cycle) / 1.3);
        transform.scale.set(scale, scale * 1.25, scale);
        transform.updateMatrix();
        skyLanterns.current.setMatrixAt(i, transform.matrix);
      }
      skyLanterns.current.instanceMatrix.needsUpdate = true;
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

      {/* Restoration 2 (Đà Nẵng): Handcrafted wooden junk sailboat */}
      {printed.danang && (
        <group ref={junkRef} position={[24.5, 0.16, 12.5]} rotation-y={0.22}>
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
        <>
          <instancedMesh ref={lotusBases} args={[null, null, hoaDangSeeds.length]} frustumCulled={false}>
            <cylinderGeometry args={[0.2, 0.13, 0.08, 6]} />
            <meshStandardMaterial emissive="#e89a4c" emissiveIntensity={0.65} roughness={0.55} />
          </instancedMesh>
          <instancedMesh ref={lotusLights} args={[null, null, hoaDangSeeds.length]} frustumCulled={false}>
            <sphereGeometry args={[0.055, 6, 6]} />
            <meshStandardMaterial color="#fff3d1" emissive="#f4b65c" emissiveIntensity={1.6} />
          </instancedMesh>
        </>
      )}

      {/* Grand Finale (3/3): Ascending Warm Sky Lanterns */}
      {allPrinted && (
        <instancedMesh ref={skyLanterns} args={[null, null, skySeeds.length]} frustumCulled={false}>
          <cylinderGeometry args={[0.16, 0.11, 0.26, 8]} />
          <meshStandardMaterial color="#f5d59c" emissive="#eb9c48" emissiveIntensity={1.25} roughness={0.45} />
        </instancedMesh>
      )}
    </group>
  );
}

export default function StoryKeepers({ progress, moodRef, onOpenPress }) {
  const readyCount = CHAPTERS.filter((c) => progress.solved[c.id] && !progress.printed[c.id]).length;
  return (
    <>
      <VietverseBrandSignage
        readyCount={readyCount}
        printedHanoi={Boolean(progress.printed.hanoi)}
        onOpenPress={onOpenPress}
      />
      <WorldRestoration printed={progress.printed} moodRef={moodRef} />
    </>
  );
}
