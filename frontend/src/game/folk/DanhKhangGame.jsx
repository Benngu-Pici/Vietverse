// Đánh Khăng 3D: hất khăng khỏi lỗ theo kim lực, canh lúc khăng rơi qua vùng sáng ngang hông để đánh thật xa.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as T from 'three';
import {
  GAY_LEN, KHANG_TURNS, STRIKE_ZONE, aiShot, flick, heightAt, needleAt, shotDistance, strikeQuality,
} from './danhKhang';
import { BambooRing, FolkKids, FolkLights, PlayerAvatar } from './FolkProps';

const SLOW = 0.62; // khăng bay chậm lại cho dễ canh nhịp
const OPP_NAME = 'Anh Cả Lộc';
const HOLE = { x: 0, z: 0 };
const MARKS = [5, 10, 15, 20];

function Field() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02} receiveShadow>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial color="#7f9a5c" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -11]} receiveShadow>
        <planeGeometry args={[9, 30]} />
        <meshStandardMaterial color="#c6a477" roughness={1} />
      </mesh>
      {/* lỗ khăng */}
      <mesh rotation-x={-Math.PI / 2} position={[HOLE.x, 0.006, HOLE.z]}>
        <circleGeometry args={[0.2, 20]} />
        <meshStandardMaterial color="#3b2a1e" roughness={1} />
      </mesh>
      {MARKS.map((m) => (
        <group key={m} position={[3.2, 0, -m * GAY_LEN * 2]}>
          <mesh position-y={0.45} castShadow>
            <boxGeometry args={[0.1, 0.9, 0.1]} />
            <meshStandardMaterial color="#5a3f2b" />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[-3.2, 0.01, 0]}>
            <planeGeometry args={[8.6, 0.05]} />
            <meshBasicMaterial color="#8a6a45" transparent opacity={0.6} />
          </mesh>
          <Html position={[0, 1.15, 0]} center distanceFactor={12} zIndexRange={[3, 0]}>
            <span className="folk-mark">{m * 2} gậy</span>
          </Html>
        </group>
      ))}
      <group position={[0, 0, -11]}>
        <BambooRing radius={19} count={40} seed={9} />
      </group>
    </group>
  );
}

/** Vùng sáng: dải cao độ đánh đẹp nhất, hiện khi khăng đang bay lên/xuống. */
function StrikeBand({ playRef }) {
  const g = useRef(null);
  const mat = useRef(null);
  useFrame((state) => {
    const p = playRef.current;
    if (!g.current) return;
    g.current.visible = p.phase === 'air';
    if (mat.current) mat.current.opacity = 0.18 + Math.sin(state.clock.elapsedTime * 10) * 0.06;
  });
  const h = STRIKE_ZONE.max - STRIKE_ZONE.min;
  return (
    <group ref={g} visible={false} position={[HOLE.x, STRIKE_ZONE.min + h / 2, HOLE.z]}>
      <mesh>
        <cylinderGeometry args={[0.55, 0.55, h, 24, 1, true]} />
        <meshBasicMaterial ref={mat} color="#f3d9a4" transparent opacity={0.2} side={T.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Khang({ playRef }) {
  const m = useRef(null);
  const flag = useRef(null);
  useFrame(() => {
    const p = playRef.current;
    const k = m.current;
    if (!k) return;
    const now = performance.now();
    if (p.phase === 'aim' || p.phase === 'wait') {
      k.position.set(HOLE.x, 0.05, HOLE.z);
      k.rotation.set(0, 0, Math.PI / 2);
    } else if (p.phase === 'air' || p.phase === 'miss') {
      const t = ((now - p.t0) / 1000) * SLOW;
      const y = p.phase === 'miss' && t > p.flight.airTime ? 0.04 : Math.max(0.04, heightAt(p.flight, t));
      k.position.set(HOLE.x + Math.min(t, p.flight.airTime) * 0.15, y, HOLE.z - Math.min(t, p.flight.airTime) * 0.1);
      k.rotation.set(t * 7, 0, Math.PI / 2 + t * 3);
    } else if (p.phase === 'fly' || p.phase === 'landed') {
      const u = p.phase === 'landed' ? 1 : Math.min(1, (now - p.t0) / p.flyMs);
      const d = p.shot.distance;
      k.position.set(p.startX + p.side * u * d * 0.12, p.startY * (1 - u) + Math.sin(u * Math.PI) * (1.6 + d * 0.2) + 0.04 * u, HOLE.z - u * d);
      k.rotation.set(u * 20, u * 6, Math.PI / 2);
    }
    if (flag.current) {
      flag.current.visible = p.phase === 'landed' && p.shot.distance > 0;
      if (flag.current.visible) flag.current.position.set(k.position.x, 0, k.position.z);
    }
  });
  return (
    <>
      <mesh ref={m} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 0.5, 8]} />
        <meshStandardMaterial color="#d8c08e" roughness={0.7} />
      </mesh>
      <group ref={flag} visible={false}>
        <mesh position-y={0.5}>
          <boxGeometry args={[0.04, 1, 0.04]} />
          <meshStandardMaterial color="#5a3f2b" />
        </mesh>
        <mesh position={[0.2, 0.85, 0]}>
          <boxGeometry args={[0.38, 0.24, 0.02]} />
          <meshStandardMaterial color="#8e191b" />
        </mesh>
      </group>
    </>
  );
}

/** Gậy dài trong tay người chơi: vung khi hất và khi đánh. */
function Stick({ playRef }) {
  const g = useRef(null);
  useFrame(() => {
    const p = playRef.current;
    if (!g.current) return;
    const since = (performance.now() - (p.swingAt || 0)) / 1000;
    const swing = since < 0.35 ? Math.sin((since / 0.35) * Math.PI) : 0;
    g.current.rotation.set(-0.9 - swing * 1.4, 0, 0.25);
  });
  return (
    <group ref={g} position={[-0.38, 0.95, 0.15]}>
      <mesh position={[0, 0, 0.55]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.03, 0.035, 1.1, 8]} />
        <meshStandardMaterial color="#c9ad77" roughness={0.7} />
      </mesh>
    </group>
  );
}

function CameraRig({ playRef }) {
  const { camera } = useThree();
  const pos = useMemo(() => new T.Vector3(3.2, 1.9, 3.6), []);
  const look = useMemo(() => new T.Vector3(0, 0.8, -3), []);
  const tp = useMemo(() => new T.Vector3(), []);
  const tl = useMemo(() => new T.Vector3(), []);
  useFrame((_, delta) => {
    const p = playRef.current;
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 3.2);
    if ((p.phase === 'fly' || p.phase === 'landed') && p.shot.distance > 0) {
      const u = p.phase === 'landed' ? 1 : Math.min(1, (performance.now() - p.t0) / p.flyMs);
      const z = HOLE.z - u * p.shot.distance;
      tp.set(3.2, 3.4, z + 6.5);
      tl.set(0, 0.5, z - 1);
    } else {
      tp.set(3.2, 1.9, 3.6);
      tl.set(-0.3, 0.55, -2.4);
    }
    pos.lerp(tp, k);
    look.lerp(tl, k);
    camera.position.copy(pos);
    camera.lookAt(look);
  });
  return null;
}

function Scene({ playRef, look, equipment }) {
  const pose = useRef({ x: 0.8, z: 0.45, facing: Math.PI * 0.9, speed: 0 });
  const crowd = useRef([
    { x: -2.6, z: 1.6, facing: 2.4, color: '#235c47', scale: 1.3 },
    { x: -3.4, z: 0.4, facing: 2.0, color: '#b08a45', scale: 0.95 },
    { x: 3.6, z: 1.2, facing: -2.3, color: '#b5646b', scale: 0.95 },
  ]);
  useFrame((state) => {
    const p = playRef.current;
    const cheer = p.phase === 'fly' || (p.phase === 'landed' && p.shot.distance > 8);
    crowd.current.forEach((c, i) => {
      c.y = cheer ? Math.abs(Math.sin(state.clock.elapsedTime * 8 + i)) * 0.22 : 0;
    });
  });
  return (
    <>
      <color attach="background" args={['#dfe6df']} />
      <fog attach="fog" args={['#dfe6df', 30, 70]} />
      <FolkLights target={[0, 0, -6]} shadow={14} />
      <Field />
      <StrikeBand playRef={playRef} />
      <Khang playRef={playRef} />
      <PlayerAvatar poseRef={pose} look={look} equipment={equipment} extra={<Stick playRef={playRef} />} />
      <FolkKids actorsRef={crowd} max={3} />
      <CameraRig playRef={playRef} />
    </>
  );
}

function Meter({ playRef }) {
  const needle = useRef(null);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const p = playRef.current;
      if (!needle.current) return;
      const v = p.phase === 'aim' ? needleAt((performance.now() - p.aimAt) / 1000) : p.power ?? 0;
      needle.current.style.left = `${v * 100}%`;
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [playRef]);
  return <div className="folk-meter" aria-hidden="true"><i ref={needle} /></div>;
}

export default function DanhKhangGame({ active, audio, look, equipment, onFinish }) {
  const opp = useMemo(() => Array.from({ length: KHANG_TURNS }, () => aiShot(Math.random)), []);
  const target = opp.reduce((s, x) => s + x.points, 0);
  const playRef = useRef({ phase: 'wait', aimAt: performance.now(), t0: 0, flight: null, shot: { distance: 0, points: 0 }, power: 0, side: 0 });
  const [phase, setPhase] = useState('wait');
  const [turn, setTurn] = useState(1);
  const [shots, setShots] = useState([]);
  const [say, setSay] = useState(`${OPP_NAME} đánh được ${target} gậy. Bạn có ${KHANG_TURNS} lượt để vượt qua!`);
  const timers = useRef([]);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const setP = useCallback((next, patch = {}) => {
    Object.assign(playRef.current, patch, { phase: next });
    setPhase(next);
  }, []);

  useEffect(() => {
    if (active && playRef.current.phase === 'wait') setP('aim', { aimAt: performance.now() });
  }, [active, setP]);

  const total = shots.reduce((s, x) => s + x.points, 0);

  const shotsRef = useRef([]);
  const endTurn = useCallback((shot) => {
    const list = [...shotsRef.current, shot];
    shotsRef.current = list;
    setShots(list);
    const sum = list.reduce((s, x) => s + x.points, 0);
    if (list.length >= KHANG_TURNS) {
      later(() => onFinish({
        win: sum > target,
        draw: sum === target,
        score: sum,
        summary: `Bạn ${sum} gậy (${list.map((x) => x.points).join(' + ')}) – ${OPP_NAME} ${target} gậy (${opp.map((x) => x.points).join(' + ')}).`,
      }), 1800);
    } else {
      later(() => {
        setTurn(list.length + 1);
        setP('aim', { aimAt: performance.now(), power: 0 });
        setSay(`Lượt ${list.length + 1}/${KHANG_TURNS}. Còn cần ${Math.max(0, target - sum + 1)} gậy để thắng.`);
      }, 1900);
    }
  }, [onFinish, opp, setP, target]);

  // Hết giờ bay mà chưa đánh → trượt.
  useEffect(() => {
    if (phase !== 'air') return undefined;
    const p = playRef.current;
    const ms = (p.flight.airTime / SLOW) * 1000 + 60;
    const id = setTimeout(() => {
      if (playRef.current.phase !== 'air') return;
      audio.play('miss');
      setP('miss');
      setSay('Khăng rơi xuống đất mất rồi! Lượt này 0 gậy.');
      endTurn({ points: 0, distance: 0 });
    }, ms);
    return () => clearTimeout(id);
  }, [audio, endTurn, phase, setP]);

  const press = useCallback(() => {
    const p = playRef.current;
    if (!active) return;
    const now = performance.now();
    if (p.phase === 'aim') {
      const power = needleAt((now - p.aimAt) / 1000);
      audio.play('flick');
      setP('air', { flight: flick(power), power, t0: now, swingAt: now });
      setSay(power > 0.75 ? 'Hất mạnh! Chờ khăng rơi vào vùng sáng rồi đánh.' : 'Khăng bật lên — đánh khi nó rơi qua vùng sáng!');
    } else if (p.phase === 'air') {
      const t = ((now - p.t0) / 1000) * SLOW;
      const q = strikeQuality(p.flight, t);
      p.swingAt = now;
      if (q.q <= 0) {
        audio.play('miss');
        setP('miss');
        setSay(`${q.label} Lượt này 0 gậy.`);
        endTurn({ points: 0, distance: 0 });
        return;
      }
      const shot = shotDistance(p.power, q.q, Math.random() * 2 - 1);
      audio.play('whack', { gain: 0.6 + q.q * 0.5 });
      setP('fly', {
        shot, t0: now, flyMs: 900 + shot.distance * 70, startY: q.height, startX: HOLE.x + 0.1, side: Math.random() - 0.5,
      });
      setSay(`${q.label} Khăng bay…`);
      later(() => {
        setP('landed');
        setSay(`${q.label} ${shot.points} gậy (${shot.distance} m).`);
        endTurn(shot);
      }, 900 + shot.distance * 70);
    }
  }, [active, audio, endTurn, setP]);

  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (!e.repeat) press();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, press]);

  return (
    <>
      <Canvas shadows dpr={[1, 1.75]} camera={{ fov: 45, near: 0.1, far: 120, position: [2.4, 2, 4.2] }}
        onPointerDown={() => { if (phase === 'aim' || phase === 'air') press(); }}>
        <Scene playRef={playRef} look={look} equipment={equipment} />
      </Canvas>
      {active && (
        <div className="folk-hud">
          <div className="folk-score" aria-live="polite">
            <span>Lượt <b>{Math.min(turn, KHANG_TURNS)}/{KHANG_TURNS}</b></span>
            <span>Bạn: <b>{total}</b> gậy</span>
            <span>{OPP_NAME}: <b>{target}</b> gậy</span>
          </div>
          <p className="folk-say" role="status">{say}</p>
          <div className="folk-bottom">
            {(phase === 'aim' || phase === 'air') && <Meter playRef={playRef} />}
            <button type="button" className="folk-btn is-primary folk-big-btn"
              disabled={phase !== 'aim' && phase !== 'air'}
              onClick={(e) => { e.currentTarget.blur(); press(); }}>
              {phase === 'air' ? 'Đánh!' : 'Hất khăng'} <kbd>Space</kbd>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
