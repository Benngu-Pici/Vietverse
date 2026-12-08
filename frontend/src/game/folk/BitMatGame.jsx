// Bịt Mắt Bắt Dê 3D: sân tối, người chơi bịt khăn chỉ thấy quanh chân. Lần theo tiếng (và vòng sóng âm) để chộp,
// bắt được thì đoán tên bạn đó.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as T from 'three';
import { Joystick } from '../controls/input';
import {
  BM_ARENA, BM_SECONDS, BM_WIN_CORRECT, GOATS, createGoats, createSeeker, guessOptions, moveSeeker, releaseGoat, stepGoats, tryCatch,
} from './bitMat';
import { FolkKids, PlayerAvatar, YardGround, readMove } from './FolkProps';

const SEE_R = 1.75; // trong bán kính này mới lờ mờ thấy bạn
const RIPPLES = 6;
const RIPPLE_S = 1.3;

function Ripples({ ripplesRef }) {
  const meshes = useRef([]);
  useFrame(() => {
    const now = performance.now();
    const list = ripplesRef.current;
    for (let i = 0; i < RIPPLES; i += 1) {
      const m = meshes.current[i];
      const r = list[i];
      if (!m) continue;
      const age = r ? (now - r.at) / 1000 : 99;
      m.visible = age < RIPPLE_S;
      if (!m.visible) continue;
      const u = age / RIPPLE_S;
      m.position.set(r.x, 0.04, r.z);
      m.scale.setScalar(0.3 + u * 2.4);
      m.material.opacity = (1 - u) * 0.75;
      m.material.color.set(r.color);
    }
  });
  return Array.from({ length: RIPPLES }, (_, i) => (
    <mesh key={i} ref={(m) => { meshes.current[i] = m; }} rotation-x={-Math.PI / 2} visible={false}>
      <ringGeometry args={[0.85, 1, 40]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} fog={false} color="#f3d9a4" />
    </mesh>
  ));
}

function CameraFollow({ seekerRef }) {
  const { camera } = useThree();
  const look = useMemo(() => new T.Vector3(), []);
  useFrame((_, delta) => {
    const s = seekerRef.current;
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 4);
    camera.position.x += (s.x - camera.position.x) * k;
    camera.position.y += (6.2 - camera.position.y) * k;
    camera.position.z += (s.z + 5.6 - camera.position.z) * k;
    look.set(camera.position.x, 0.4, camera.position.z - 5.6);
    camera.lookAt(look);
  });
  return null;
}

/** Khăn bịt mắt đỏ gắn trên đầu nhân vật. */
function Blindfold() {
  return (
    <mesh position={[0, 1.62, 0.02]}>
      <torusGeometry args={[0.17, 0.04, 6, 18]} />
      <meshStandardMaterial color="#8e191b" roughness={0.7} />
    </mesh>
  );
}

function Scene({ simRef, look, equipment }) {
  const pose = useRef({ x: 0, z: 0, facing: 0, speed: 0 });
  const actors = useRef(GOATS.map((g) => ({ x: 0, z: 0, facing: 0, color: g.color, scale: 0.95, moving: true, hidden: true })));
  const lamp = useRef(null);
  useFrame(() => {
    const sim = simRef.current;
    const s = sim.seeker;
    pose.current.x = s.x;
    pose.current.z = s.z;
    pose.current.facing = s.facing;
    pose.current.speed = sim.moving;
    pose.current.reach = performance.now() - sim.grabAt < 350 ? 1 : 0;
    sim.goats.forEach((g, i) => {
      const a = actors.current[i];
      a.x = g.x;
      a.z = g.z;
      a.facing = g.heading;
      const d = Math.hypot(g.x - s.x, g.z - s.z);
      a.hidden = d > SEE_R && !sim.reveal;
      // Bịt mắt thì không phân biệt được áo ai: cùng một màu tối cho tới khi mở khăn.
      a.color = sim.reveal ? g.color : '#5b4c40';
    });
    if (lamp.current) lamp.current.position.set(s.x, 2.2, s.z + 0.4);
  });
  return (
    <>
      <color attach="background" args={['#0b0908']} />
      <hemisphereLight args={['#3a3550', '#0a0807', 0.18]} />
      <pointLight ref={lamp} intensity={9} distance={4.2} decay={1.6} color="#ffd9a8" castShadow={false} />
      <YardGround radius={BM_ARENA} color="#7a6650" rim="#1d2418" outer={30} />
      <Ripples ripplesRef={{ current: simRef.current.ripples }} />
      <FolkKids actorsRef={actors} max={GOATS.length} />
      <PlayerAvatar poseRef={pose} look={look} equipment={equipment} extra={<Blindfold />} />
      <CameraFollow seekerRef={{ current: simRef.current.seeker }} />
      <SimDriver simRef={simRef} />
    </>
  );
}

function SimDriver({ simRef }) {
  useFrame((_, delta) => {
    const sim = simRef.current;
    sim.step?.(Math.min(delta, 0.1));
  });
  return null;
}

export default function BitMatGame({ active, helm, audio, look, equipment, onFinish }) {
  const simRef = useRef(null);
  if (!simRef.current) {
    simRef.current = {
      goats: createGoats(Math.random),
      seeker: createSeeker(),
      ripples: [],
      rippleIdx: 0,
      moving: 0,
      grabAt: 0,
      paused: true,
      reveal: true,
      step: null,
    };
  }
  const [left, setLeft] = useState(BM_SECONDS);
  const [correct, setCorrect] = useState(0);
  const [guess, setGuess] = useState(null); // { goat, options }
  const [say, setSay] = useState('Lắng nghe tiếng các bạn rồi lần tới. Lại gần thì bấm Chộp!');
  const timeRef = useRef(BM_SECONDS);
  const correctRef = useRef(0);
  const doneRef = useRef(false);
  const lastSec = useRef(BM_SECONDS);
  const finishTimer = useRef(null);
  useEffect(() => () => clearTimeout(finishTimer.current), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    const sim = simRef.current;
    sim.paused = true;
    sim.reveal = true;
    const n = correctRef.current;
    onFinish({
      win: n >= BM_WIN_CORRECT,
      score: n * 10 + (n >= BM_WIN_CORRECT ? Math.round(timeRef.current) : 0),
      summary: `Bạn bắt và gọi đúng tên ${n} bạn${n >= GOATS.length ? ' — bắt trọn cả đàn dê!' : ''}.`,
    });
  }, [onFinish]);

  // Bước mô phỏng mỗi khung (gọi từ SimDriver trong Canvas).
  useEffect(() => {
    const sim = simRef.current;
    sim.step = (dt) => {
      if (sim.paused) return;
      const m = readMove(helm);
      moveSeeker(sim.seeker, m.x, m.z, dt);
      sim.moving = m.len;
      const calls = stepGoats(sim.goats, sim.seeker, dt, Math.random);
      for (const g of calls) {
        sim.ripples[sim.rippleIdx % RIPPLES] = { x: g.x, z: g.z, at: performance.now(), color: '#f3d9a4' };
        sim.rippleIdx += 1;
        const dx = g.x - sim.seeker.x;
        const dz = g.z - sim.seeker.z;
        const d = Math.hypot(dx, dz);
        audio.play(g.sound, { pan: Math.max(-1, Math.min(1, dx / 4)), gain: 1.4 / (1 + d * d * 0.06) });
      }
      timeRef.current = Math.max(0, timeRef.current - dt);
      const sec = Math.ceil(timeRef.current);
      if (sec !== lastSec.current) {
        lastSec.current = sec;
        setLeft(sec);
        if (sec <= 5 && sec > 0) audio.play('tick');
      }
      if (timeRef.current <= 0) finish();
    };
    return () => { sim.step = null; };
  }, [audio, finish, helm]);

  useEffect(() => {
    const sim = simRef.current;
    sim.paused = !active || Boolean(guess) || doneRef.current;
    sim.reveal = !active || doneRef.current;
  }, [active, guess]);

  const grab = useCallback(() => {
    const sim = simRef.current;
    if (sim.paused || performance.now() - sim.grabAt < 700) return;
    sim.grabAt = performance.now();
    audio.play('grab');
    const g = tryCatch(sim.seeker, sim.goats);
    if (!g) {
      setSay('Hụt rồi! Nghe kỹ tiếng rồi thử lại.');
      return;
    }
    g.caught = true;
    setGuess({ goat: g, options: guessOptions(g, Math.random) });
    setSay('Bắt được một bạn! Đó là ai nhỉ?');
  }, [audio]);

  const answer = useCallback((id) => {
    const sim = simRef.current;
    const g = guess?.goat;
    // releaseGoat đặt caught = false ngay lập tức → bấm đúp không tính điểm hai lần.
    if (!g || !g.caught) return;
    if (id === g.id) {
      correctRef.current += 1;
      setCorrect(correctRef.current);
      audio.play('capture');
      setSay(`Đúng rồi, là ${g.name}! (${g.soundLabel})`);
    } else {
      audio.play('miss');
      setSay(`Sai mất rồi, đó là ${g.name} — tiếng ${g.soundLabel}.`);
    }
    releaseGoat(g, sim.seeker);
    setGuess(null);
    if (correctRef.current >= GOATS.length) finishTimer.current = setTimeout(finish, 600);
  }, [audio, finish, guess]);

  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (tag === 'BUTTON' && e.code !== 'KeyE') return;
      if ((e.code === 'Space' || e.code === 'KeyE') && !e.repeat) {
        e.preventDefault();
        grab();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, grab]);

  return (
    <>
      <Canvas shadows dpr={[1, 1.75]} camera={{ fov: 42, near: 0.2, far: 60, position: [0, 6.2, 5.6] }}>
        <Scene simRef={simRef} look={look} equipment={equipment} />
      </Canvas>
      <div className="folk-blindfold" aria-hidden="true" />
      {active && (
        <div className="folk-hud">
          <div className="folk-score" aria-live="polite">
            <span className="folk-timer">{left}s</span>
            <span>Gọi đúng tên: <b>{correct}</b> / cần {BM_WIN_CORRECT}</span>
          </div>
          <ul className="folk-legend" aria-label="Tiếng của từng bạn">
            {GOATS.map((g) => (
              <li key={g.id}>
                <button type="button" onClick={() => audio.play(g.sound)} title={`Nghe thử tiếng ${g.name}`}>
                  ♪ {g.name} · {g.soundLabel}
                </button>
              </li>
            ))}
          </ul>
          <p className="folk-say" role="status">{say}</p>
          <div className="folk-stick-slot"><Joystick helm={helm} /></div>
          <div className="folk-bottom folk-bottom--side">
            {guess ? (
              <div className="folk-guess" role="group" aria-label="Đoán tên bạn vừa bắt">
                {guess.options.map((o) => (
                  <button key={o.id} type="button" className="folk-btn is-primary folk-big-btn" onClick={() => answer(o.id)}>{o.name}</button>
                ))}
              </div>
            ) : (
              <button type="button" className="folk-btn is-primary folk-big-btn folk-grab"
                onClick={(e) => { e.currentTarget.blur(); grab(); }}>Chộp! <kbd>Space</kbd></button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
