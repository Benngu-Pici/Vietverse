import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { MAP_PICKUPS, TREASURES, treasureIsUnlocked, treasureIsVisible } from '../content/treasures';
import { colorPart, finishParts } from './Archipelago';
import { surface } from './terrain';

export const DIG_DURATION = 1.16;
export const DIG_IMPACT = 0.42;
export const TREASURE_SITES = TREASURES.map((treasure) => ({ ...treasure, y: surface(treasure.x, treasure.z) }));
export const MAP_PICKUP_SITES = MAP_PICKUPS.map((pickup) => ({ ...pickup, y: surface(pickup.x, pickup.z) }));

export function isTreasureLockLit(site, lantern, night) {
  return night && Math.hypot(site.x - lantern.x, site.y + 0.37 - lantern.y, site.z + 0.34 - lantern.z) < 2.65;
}

function makeChest() {
  const body = [];
  const lid = [];
  const lock = [];
  const box = (parts, color, x, y, z, w, h, d) =>
    colorPart(parts, new T.BoxGeometry(w, h, d).translate(x, y, z), color);
  box(body, '#8e191b', 0, 0.17, 0, 0.96, 0.34, 0.66);
  box(body, '#3d2220', 0, 0.337, 0, 0.91, 0.022, 0.62);
  box(body, '#9c7a3c', 0, 0.038, 0, 0.99, 0.065, 0.69);
  for (const x of [-0.32, 0.32]) {
    box(body, '#9c7a3c', x, 0.165, 0, 0.082, 0.34, 0.69);
    box(lid, '#c8ad78', x, 0.055, 0.34, 0.083, 0.15, 0.70);
  }
  box(lid, '#681012', 0, 0.06, 0.33, 0.99, 0.14, 0.69);
  box(lid, '#a43f33', 0, 0.143, 0.33, 0.88, 0.054, 0.53);
  box(lock, '#8e191b', 0, 0, 0, 0.21, 0.23, 0.045);
  colorPart(lock, new T.CylinderGeometry(0.076, 0.076, 0.023, 12).rotateX(Math.PI / 2).translate(0, 0.018, 0.03), '#c8ad78');
  colorPart(lock, new T.CylinderGeometry(0.024, 0.024, 0.011, 8).rotateX(Math.PI / 2).translate(0, 0.026, 0.044), '#38241c');
  box(lock, '#38241c', 0, -0.007, 0.044, 0.022, 0.056, 0.011);
  return { body: finishParts(body), lid: finishParts(lid), lock: finishParts(lock) };
}

export default React.memo(function Treasures({ progress, night, lanternPosRef, digRef, mistUnlocked }) {
  const mounds = useRef();
  const bodies = useRef();
  const lids = useRef();
  const glints = useRef();
  const locks = useRef();
  const dummy = useMemo(() => new T.Object3D(), []);
  const chest = useMemo(makeChest, []);
  const rockColor = useMemo(() => new T.Color('#898578'), []);
  const sandColor = useMemo(() => new T.Color('#ba9a6b'), []);

  useEffect(() => () => {
    chest.body.dispose();
    chest.lid.dispose();
    chest.lock.dispose();
  }, [chest]);

  useFrame(({ clock }) => {
    if (!mounds.current || !bodies.current || !lids.current || !glints.current || !locks.current) return;
    const t = clock.elapsedTime;
    const dig = digRef.current;
    let moundCount = 0;
    let bodyCount = 0;
    let glintCount = 0;
    let lockCount = 0;
    const place = (mesh, index, x, y, z, sx, sy, sz, pitch = 0, yaw = 0) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(pitch, yaw, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(index, dummy.matrix);
    };

    for (const site of TREASURE_SITES) {
      if ((!mistUnlocked && site.region === 'dao-suong-mu') || !treasureIsVisible(site, progress)) continue;
      const { id, type, x, y, z } = site;
      const found = progress.treasuresFound[id];
      const age = dig?.site.id === id ? t - dig.start : -1;
      const buried = type !== 'lock' && type !== 'hidden';
      const lit = type === 'lock' && (age >= 0 || isTreasureLockLit(site, lanternPosRef.current, night));
      const rising = age >= DIG_IMPACT;
      const size = type === 'heritage' ? 1.32 : 1;
      const mound = buried || (type === 'lock' && !lit);
      if (!found && !rising && mound) {
        mounds.current.setColorAt(moundCount, type === 'lock' ? rockColor : sandColor);
        place(mounds, moundCount++, x, y - 0.025, z, 0.78 * size, type === 'lock' ? 0.15 : 0.24, 0.61 * size);
      }
      if (found || rising || (type === 'hidden' || lit)) {
        const rise = buried && !found ? T.MathUtils.smoothstep(age, DIG_IMPACT, 0.73) : 1;
        const open = found ? 1 : T.MathUtils.smoothstep(age, 0.68, 1.06);
        const baseY = y - (1 - rise) * 0.52;
        place(bodies, bodyCount, x, baseY, z, size, size, size);
        place(lids, bodyCount++, x, baseY + 0.34 * size, z - 0.33 * size, size, size, size, -open * 1.95);
      }
      if (!found && !rising && lit) {
        place(locks, lockCount++, x, y + 0.31, z + 0.35, 1, 1, 1);
      }
      if (!found && !rising && type !== 'lock' && treasureIsUnlocked(site, progress)) {
        for (let i = 0; i < 3; i++) {
          const angle = t * 1.8 + i * 2.09;
          const pulse = 0.041 + (1 + Math.sin(t * 3.5 + i)) * 0.024;
          place(glints, glintCount++, x + Math.cos(angle) * 0.44, y + 0.40 + i * 0.08 + Math.sin(angle) * 0.12,
            z + Math.sin(angle) * 0.35, pulse, pulse * 1.45, pulse, 0, angle);
        }
      }
    }

    for (const site of MAP_PICKUP_SITES) {
      if (progress.mapFragments[site.id]) continue;
      place(glints, glintCount++, site.x, site.y + 0.5 + 0.1 * Math.sin(t * 3), site.z, 0.065, 0.095, 0.065, 0, t);
    }
    for (const [mesh, count] of [[mounds, moundCount], [bodies, bodyCount], [lids, bodyCount], [glints, glintCount], [locks, lockCount]]) {
      mesh.current.count = count;
      if (count) mesh.current.instanceMatrix.needsUpdate = true;
    }
    if (moundCount) mounds.current.instanceColor.needsUpdate = true;
  });

  const capacity = TREASURES.length;
  return (
    <>
      <instancedMesh ref={mounds} args={[null, null, capacity]} count={0} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
      <instancedMesh ref={bodies} args={[chest.body, null, capacity]} count={0} frustumCulled={false}>
        <meshStandardMaterial vertexColors roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={lids} args={[chest.lid, null, capacity]} count={0} frustumCulled={false}>
        <meshStandardMaterial vertexColors roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={glints} args={[null, null, capacity * 3 + MAP_PICKUP_SITES.length]} count={0} frustumCulled={false}>
        <octahedronGeometry />
        <meshBasicMaterial color="#e4ce9e" />
      </instancedMesh>
      <instancedMesh ref={locks} args={[chest.lock, null, capacity]} count={0} frustumCulled={false}>
        <meshStandardMaterial vertexColors emissive="#451a14" emissiveIntensity={0.6} />
      </instancedMesh>
      {MAP_PICKUP_SITES.filter(({ id }) => !progress.mapFragments[id]).map(({ id, x, y, z }) => (
        <group key={id} position={[x, y + 0.13, z]} rotation-z={0.42}>
          {id === 'river-bottle' ? (
            <>
              <mesh>
                <cylinderGeometry args={[0.10, 0.115, 0.28, 8]} />
                <meshStandardMaterial color="#386e5b" roughness={0.35} />
              </mesh>
              <mesh position-y={0.17}>
                <cylinderGeometry args={[0.047, 0.07, 0.10, 8]} />
                <meshStandardMaterial color="#b89769" />
              </mesh>
            </>
          ) : (
            <mesh rotation={[Math.PI * 0.42, 0, 0.55]}>
              <boxGeometry args={[0.39, 0.29, 0.035]} />
              <meshStandardMaterial color="#e7cf9b" roughness={0.94} />
            </mesh>
          )}
        </group>
      ))}
    </>
  );
});
