// Sảnh Hội Làng (3D): sân đình có gốc đa, giếng, trống hội và 4 bệ truyền tống tới trò dân gian.
// Mọi thứ đặt quanh LOBBY (tọa độ thế giới) để người chơi khác trong cùng phòng hiện đúng chỗ.
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as T from 'three';
import RemotePlayers from '../actors/RemotePlayers';
import {
  FOLK_GAMES, LOBBY, LOBBY_OBSTACLES, createPortalTracker, isInLobby, lobbyToWorld, resolveLobbyMove,
} from './folkGames';
import {
  BambooRing, FolkKids, FolkLights, PlayerAvatar, YardGround, mergeColored, readMove, turnToward,
} from './FolkProps';

const WALK_SPEED = 3.4;
const FLAT = () => 0;
const STILL = Object.freeze({ x: 0, z: 0, len: 0 });
const IN_LOBBY = (x, z, aboard) => !aboard && isInLobby(x, z);

function BanyanTree() {
  const geo = useMemo(() => {
    const parts = [
      [new T.CylinderGeometry(0.42, 0.7, 3.2, 10).translate(0, 1.6, 0), '#5a3f2b'],
      [new T.CylinderGeometry(0.12, 0.2, 2.2, 6).rotateZ(0.9).translate(0.9, 2.6, 0), '#5a3f2b'],
      [new T.CylinderGeometry(0.12, 0.2, 2.0, 6).rotateZ(-0.8).translate(-0.85, 2.7, 0.2), '#5a3f2b'],
      [new T.SphereGeometry(2.1, 12, 10).scale(1.25, 0.72, 1.15).translate(0, 4.3, 0), '#476a3a'],
      [new T.SphereGeometry(1.5, 10, 8).scale(1.2, 0.7, 1).translate(1.7, 3.8, 0.6), '#56784a'],
      [new T.SphereGeometry(1.4, 10, 8).scale(1.2, 0.7, 1).translate(-1.6, 3.9, -0.5), '#3f5f33'],
      [new T.CylinderGeometry(1.5, 1.6, 0.36, 18).translate(0, 0.18, 0), '#9b8b74'],
    ];
    // rễ phụ buông xuống
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      parts.push([new T.CylinderGeometry(0.025, 0.025, 2.2, 4).translate(Math.sin(a) * 1.9, 2.4, Math.cos(a) * 1.7), '#6a5238']);
    }
    return mergeColored(parts);
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  const o = LOBBY_OBSTACLES[0];
  return (
    <mesh geometry={geo} position={[o.x, 0, o.z]} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.9} />
    </mesh>
  );
}

function WellAndDrum() {
  const geo = useMemo(() => {
    const well = LOBBY_OBSTACLES[1];
    const drum = LOBBY_OBSTACLES[2];
    return mergeColored([
      [new T.CylinderGeometry(0.72, 0.78, 0.7, 16, 1, true).translate(well.x, 0.35, well.z), '#8f8576'],
      [new T.CylinderGeometry(0.6, 0.6, 0.05, 16).translate(well.x, 0.55, well.z), '#24394a'],
      [new T.TorusGeometry(0.72, 0.07, 6, 18).rotateX(Math.PI / 2).translate(well.x, 0.7, well.z), '#a59a88'],
      [new T.BoxGeometry(0.08, 1.4, 0.08).translate(well.x - 0.6, 1.05, well.z), '#5a3f2b'],
      [new T.BoxGeometry(0.08, 1.4, 0.08).translate(well.x + 0.6, 1.05, well.z), '#5a3f2b'],
      [new T.CylinderGeometry(0.06, 0.06, 1.3, 6).rotateZ(Math.PI / 2).translate(well.x, 1.7, well.z), '#5a3f2b'],
      // trống hội trên giá
      [new T.CylinderGeometry(0.5, 0.5, 0.62, 18).rotateZ(Math.PI / 2).translate(drum.x, 1.05, drum.z), '#8e191b'],
      [new T.CylinderGeometry(0.47, 0.47, 0.64, 18).rotateZ(Math.PI / 2).translate(drum.x, 1.05, drum.z), '#e8d7b5'],
      [new T.BoxGeometry(0.08, 1.1, 0.08).translate(drum.x - 0.42, 0.55, drum.z + 0.35), '#5a3f2b'],
      [new T.BoxGeometry(0.08, 1.1, 0.08).translate(drum.x + 0.42, 0.55, drum.z + 0.35), '#5a3f2b'],
      [new T.BoxGeometry(0.08, 1.1, 0.08).translate(drum.x - 0.42, 0.55, drum.z - 0.35), '#5a3f2b'],
      [new T.BoxGeometry(0.08, 1.1, 0.08).translate(drum.x + 0.42, 0.55, drum.z - 0.35), '#5a3f2b'],
    ]);
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.85} />
    </mesh>
  );
}

/** Đình làng làm phông phía bắc (ngoài sân, không va chạm). */
function CommunalHouse() {
  const geo = useMemo(() => {
    const parts = [
      [new T.BoxGeometry(9, 0.5, 4).translate(0, 0.25, 0), '#9b8b74'],
      [new T.BoxGeometry(8, 2.2, 3).translate(0, 1.6, 0), '#7a4a2c'],
      [new T.BoxGeometry(2, 1.8, 0.1).translate(0, 1.4, 1.52), '#3b2418'],
      [new T.CylinderGeometry(0.0, 6.2, 2.0, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.55).translate(0, 3.7, 0), '#5d2a20'],
    ];
    for (const x of [-3.6, -1.2, 1.2, 3.6]) parts.push([new T.CylinderGeometry(0.13, 0.15, 2.4, 8).translate(x, 1.7, 1.7), '#8e191b']);
    // đầu đao cong
    for (const s of [-1, 1]) parts.push([new T.ConeGeometry(0.22, 1.1, 6).rotateZ(s * -0.9).translate(s * 4.6, 3.1, 1.6), '#5d2a20']);
    return mergeColored(parts);
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} position={[0, 0, -13.6]} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.82} />
    </mesh>
  );
}

/** Bệ truyền tống: đế đá, vòng màu trò chơi xoay, cột sáng lớn dần theo tiến độ đứng. */
function PortalPad({ game, progressRef }) {
  const ring = useRef(null);
  const beam = useRef(null);
  const beamMat = useRef(null);
  useFrame((state, delta) => {
    const p = progressRef.current.id === game.id ? progressRef.current.progress : 0;
    if (ring.current) ring.current.rotation.z += delta * (0.6 + p * 5);
    if (beam.current) {
      beam.current.visible = p > 0.001;
      beam.current.scale.set(0.6 + p * 0.4, 0.15 + p * 1.85, 0.6 + p * 0.4);
      beam.current.position.y = (0.15 + p * 1.85) * 1.5;
    }
    if (beamMat.current) beamMat.current.opacity = 0.1 + p * 0.35 + Math.sin(state.clock.elapsedTime * 8) * 0.04 * p;
  });
  return (
    <group position={[game.pad.x, 0, game.pad.z]}>
      <mesh position-y={0.06} receiveShadow>
        <cylinderGeometry args={[1.35, 1.45, 0.12, 28]} />
        <meshStandardMaterial color="#a2967f" roughness={0.9} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.125}>
        <circleGeometry args={[1.08, 28]} />
        <meshStandardMaterial color={game.color} roughness={0.7} />
      </mesh>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.135}>
        <ringGeometry args={[1.1, 1.28, 28, 1, 0, Math.PI * 1.6]} />
        <meshBasicMaterial color="#f5efe4" transparent opacity={0.85} />
      </mesh>
      <mesh ref={beam} visible={false}>
        <cylinderGeometry args={[1.05, 1.05, 3, 24, 1, true]} />
        <meshBasicMaterial ref={beamMat} color="#f3d9a4" transparent opacity={0.2} side={T.DoubleSide} depthWrite={false} />
      </mesh>
      {/* cột biển tên phía sau bệ (hướng ra mép sân) */}
      <mesh position={[0, 0.9, game.pad.z < 0 ? -1.55 : 1.55]} castShadow>
        <boxGeometry args={[0.1, 1.8, 0.1]} />
        <meshStandardMaterial color="#5a3f2b" />
      </mesh>
      <Html position={[0, 2.05, game.pad.z < 0 ? -1.55 : 1.55]} center distanceFactor={11} zIndexRange={[4, 0]}>
        <div className="folk-sign" style={{ '--folk-accent': game.color }}>
          <strong>{game.title}</strong>
          <span>{game.tagline}</span>
        </div>
      </Html>
    </group>
  );
}

/** Người dẫn trò đứng cạnh mỗi bệ + vài em nhỏ chơi quanh gốc đa. */
function useVillagers() {
  return useMemo(() => {
    const hosts = FOLK_GAMES.map((g) => ({
      x: g.pad.x + (g.pad.x < 0 ? -1.7 : 1.7),
      z: g.pad.z,
      facing: Math.atan2(-(g.pad.x < 0 ? -1.7 : 1.7), 0),
      color: g.color,
      scale: 1.32,
      moving: false,
    }));
    const kids = [0, 1, 2].map((i) => ({ x: 0, z: 0, facing: 0, color: ['#b08a45', '#2f7a62', '#b5646b'][i], scale: 0.95, moving: true, phase: i * 2.1 }));
    return { list: [...hosts, ...kids], kids };
  }, []);
}

function CameraFollow({ poseRef }) {
  const { camera, size } = useThree();
  const look = useMemo(() => new T.Vector3(), []);
  const first = useRef(true);
  useFrame((_, delta) => {
    const p = poseRef.current;
    // Màn dọc (điện thoại) hẹp ngang: lùi camera để vẫn thấy các bệ hai bên.
    const aspect = size.width / Math.max(1, size.height);
    const far = aspect < 1 ? Math.min(1.9, 1 / Math.max(0.45, aspect)) : 1;
    const back = 10.5 * far;
    const high = 10.5 * far;
    const tx = LOBBY.x + p.x * (aspect < 1 ? 0.5 : 1);
    const tz = LOBBY.z + p.z;
    const k = first.current ? 1 : 1 - Math.exp(-Math.min(delta, 0.1) * 5);
    first.current = false;
    camera.position.x += (tx - camera.position.x) * k;
    camera.position.y += (high - camera.position.y) * k;
    camera.position.z += (tz + back - camera.position.z) * k;
    look.set(camera.position.x, 0.6, camera.position.z - back);
    camera.lookAt(look);
  });
  return null;
}

/**
 * @param {{ helm, poseRef, progressRef, onPortal:(game)=>void, onPad:(info)=>void, mapStateRef, remote, look, equipment, locked:boolean }} props
 */
export default function LobbyScene({ helm, poseRef, progressRef, onPortal, onPad, mapStateRef, remote, look, equipment, locked }) {
  const tracker = useMemo(() => createPortalTracker(), []);
  const villagers = useVillagers();
  const villagersRef = useRef(villagers.list);
  const lastPad = useRef({ id: null, sec: -1 });

  useEffect(() => { tracker.reset(); }, [tracker, locked]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const p = poseRef.current;
    const m = locked ? STILL : readMove(helm);
    if (m.len > 0.05) {
      const next = resolveLobbyMove(p.x + m.x * WALK_SPEED * dt, p.z + m.z * WALK_SPEED * dt);
      p.x = next.x;
      p.z = next.z;
      p.facing = turnToward(p.facing, Math.atan2(m.x, m.z), 1 - Math.exp(-dt * 12));
    }
    p.speed = m.len;
    const w = lobbyToWorld(p.x, p.z);
    const ms = mapStateRef?.current;
    if (ms) {
      ms.x = w.x;
      ms.z = w.z;
      ms.facing = p.facing;
      ms.aboard = false;
    }

    // Em nhỏ chạy vòng quanh gốc đa.
    const t = state.clock.elapsedTime;
    for (const k of villagers.kids) {
      const a = t * 0.5 + k.phase;
      k.x = Math.sin(a) * 2.3;
      k.z = -0.6 + Math.cos(a) * 2.3;
      k.facing = a + Math.PI / 2;
    }

    if (locked) return;
    const now = performance.now();
    const info = tracker.update(p.x, p.z, now);
    progressRef.current.id = info.game?.id || null;
    progressRef.current.progress = info.progress;
    const sec = info.game ? Math.ceil(info.leftMs / 1000) : -1;
    if (lastPad.current.id !== (info.game?.id || null) || lastPad.current.sec !== sec) {
      lastPad.current = { id: info.game?.id || null, sec };
      onPad(info.game ? { game: info.game, secondsLeft: sec } : null);
    }
    if (info.ready) onPortal(info.game);
  });

  return (
    <>
      <color attach="background" args={['#e9dcc4']} />
      <fog attach="fog" args={['#e9dcc4', 22, 46]} />
      <FolkLights target={[LOBBY.x, 0, LOBBY.z]} shadow={13} />
      <CameraFollow poseRef={poseRef} />
      <group position={[LOBBY.x, 0, LOBBY.z]}>
        <YardGround radius={LOBBY.radius} />
        <BambooRing radius={LOBBY.radius + 2.4} count={40} gapAngle={Math.PI} />
        <BanyanTree />
        <WellAndDrum />
        <CommunalHouse />
        {FOLK_GAMES.map((g) => <PortalPad key={g.id} game={g} progressRef={progressRef} />)}
        <FolkKids actorsRef={villagersRef} max={8} />
        <PlayerAvatar poseRef={poseRef} look={look} equipment={equipment} />
      </group>
      {remote && <RemotePlayers {...remote} heightAt={FLAT} visibleAt={IN_LOBBY} />}
    </>
  );
}
