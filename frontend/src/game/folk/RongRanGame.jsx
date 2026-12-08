// Rồng Rắn Lên Mây 3D: cả đoàn nối đuôi vừa đi vừa đọc đồng dao, đối đáp với thầy thuốc (người chơi),
// rồi thầy thuốc đuổi bắt khúc đuôi trong 45 giây — người đầu dang tay chặn, cả đoàn uốn lượn.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as T from 'three';
import { Joystick } from '../controls/input';
import {
  RR_ARENA, RR_DIALOGUE, RR_SECONDS, chainFacing, createChain, createDoctor, headPlan, moveDoctor, stepChain, tailCaught,
} from './rongRan';
import { BambooRing, FolkKids, FolkLights, PlayerAvatar, YardGround, readMove } from './FolkProps';

const KID_COLORS = ['#5b3d5e', '#b08a45', '#2f7a62', '#b5646b', '#2e4a62', '#a4552b', '#8e191b'];

function CameraFollow({ simRef }) {
  const { camera } = useThree();
  const look = useMemo(() => new T.Vector3(), []);
  useFrame((_, delta) => {
    const d = simRef.current.doctor;
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 3.5);
    const tx = d.x * 0.6;
    const tz = d.z * 0.6;
    camera.position.x += (tx - camera.position.x) * k;
    camera.position.y += (11 - camera.position.y) * k;
    camera.position.z += (tz + 9.5 - camera.position.z) * k;
    look.set(camera.position.x, 0, camera.position.z - 9.5);
    camera.lookAt(look);
  });
  return null;
}

/** Khăn đỏ ở thắt lưng bạn cuối hàng (đánh dấu khúc đuôi). */
function TailScarf({ simRef }) {
  const m = useRef(null);
  useFrame((state) => {
    const chain = simRef.current.chain;
    const tail = chain[chain.length - 1];
    if (!m.current) return;
    const f = chainFacing(chain, chain.length - 1);
    m.current.position.set(tail.x - Math.sin(f) * 0.24, 0.62, tail.z - Math.cos(f) * 0.24);
    m.current.rotation.set(0.4 + Math.sin(state.clock.elapsedTime * 10) * 0.25, f, 0);
  });
  return (
    <mesh ref={m}>
      <boxGeometry args={[0.16, 0.42, 0.03]} />
      <meshStandardMaterial color="#c0262b" emissive="#8e191b" emissiveIntensity={0.3} />
    </mesh>
  );
}

function Scene({ simRef, look, equipment }) {
  const pose = useRef({ x: 0, z: 0, facing: 0, speed: 0 });
  const kids = useRef(KID_COLORS.map((color, i) => ({ x: 0, z: 0, facing: 0, color, scale: i === 0 ? 1.08 : 0.95, moving: true, lean: 0.12 })));
  useFrame(() => {
    const sim = simRef.current;
    sim.step?.();
    const d = sim.doctor;
    pose.current.x = d.x;
    pose.current.z = d.z;
    pose.current.facing = d.facing;
    pose.current.speed = sim.moving;
    pose.current.reach = sim.phase === 'chase' ? 0.5 : 0;
    sim.chain.forEach((n, i) => {
      const k = kids.current[i];
      k.x = n.x;
      k.z = n.z;
      k.facing = chainFacing(sim.chain, i);
      k.moving = sim.chainMoving;
    });
  });
  return (
    <>
      <color attach="background" args={['#e6dcc6']} />
      <fog attach="fog" args={['#e6dcc6', 26, 52]} />
      <FolkLights target={[0, 0, 0]} shadow={11} />
      <YardGround radius={RR_ARENA} />
      <BambooRing radius={RR_ARENA + 2.2} count={38} seed={21} />
      <FolkKids actorsRef={kids} max={KID_COLORS.length} />
      <TailScarf simRef={simRef} />
      <PlayerAvatar poseRef={pose} look={look} equipment={equipment} />
      <CameraFollow simRef={simRef} />
    </>
  );
}

export default function RongRanGame({ active, helm, audio, look, equipment, onFinish }) {
  const simRef = useRef(null);
  if (!simRef.current) {
    const doctor = createDoctor();
    simRef.current = {
      chain: createChain(),
      doctor: { ...doctor, facing: 0 },
      phase: 'idle',
      moving: 0,
      chainMoving: true,
      circleT: 0,
      last: performance.now(),
      step: null,
    };
  }
  const [phase, setPhase] = useState('idle'); // idle → dialogue → countdown → chase → done
  const [line, setLine] = useState(0);
  const [say, setSay] = useState('');
  const [left, setLeft] = useState(RR_SECONDS);
  const [count, setCount] = useState(3);
  const timeRef = useRef(RR_SECONDS);
  const lastSec = useRef(RR_SECONDS);
  const blockedAt = useRef(0);
  const doneRef = useRef(false);
  const timers = useRef([]);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const setP = useCallback((p) => {
    simRef.current.phase = p;
    setPhase(p);
  }, []);

  useEffect(() => {
    if (active && simRef.current.phase === 'idle') setP('dialogue');
  }, [active, setP]);

  const finish = useCallback((win) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setP('done');
    const used = RR_SECONDS - timeRef.current;
    onFinish({
      win,
      score: win ? Math.max(1, Math.round(timeRef.current * 2)) : 0,
      summary: win
        ? `Thầy thuốc bắt được khúc đuôi sau ${used.toFixed(1)} giây!`
        : 'Hết giờ — đoàn rồng rắn bảo vệ khúc đuôi thành công.',
    });
  }, [onFinish, setP]);

  // Vòng mô phỏng (gọi từ useFrame trong Scene).
  useEffect(() => {
    const sim = simRef.current;
    sim.step = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - sim.last) / 1000);
      sim.last = now;
      if (sim.phase === 'countdown') {
        sim.chainMoving = false;
        sim.moving = 0;
        return;
      }
      if (sim.phase === 'idle' || sim.phase === 'dialogue') {
        // Cả đoàn đi vòng đọc đồng dao; thầy thuốc đứng chờ.
        sim.circleT += dt * 0.45;
        const r = 3.6;
        stepChain(sim.chain, { x: Math.sin(sim.circleT) * r, z: Math.cos(sim.circleT) * r * 0.8 + 1, speed: 2 }, dt);
        sim.chainMoving = true;
        sim.moving = 0;
        const d = sim.doctor;
        d.facing = Math.atan2(sim.chain[0].x - d.x, sim.chain[0].z - d.z);
        return;
      }
      if (sim.phase !== 'chase') {
        sim.chainMoving = false;
        sim.moving = 0;
        return;
      }
      const m = readMove(helm);
      const { blocked } = moveDoctor(sim.doctor, m.x, m.z, dt, sim.chain);
      if (m.len > 0.05) sim.doctor.facing = Math.atan2(m.x, m.z);
      sim.moving = m.len;
      stepChain(sim.chain, headPlan(sim.chain, sim.doctor), dt);
      sim.chainMoving = true;
      if (blocked && now - blockedAt.current > 1500) {
        blockedAt.current = now;
        setSay('Người đầu dang tay chặn! Vòng qua bên kia.');
      }
      if (tailCaught(sim.chain, sim.doctor)) {
        audio.play('capture');
        finish(true);
        return;
      }
      timeRef.current = Math.max(0, timeRef.current - dt);
      const sec = Math.ceil(timeRef.current);
      if (sec !== lastSec.current) {
        lastSec.current = sec;
        setLeft(sec);
        if (sec <= 5 && sec > 0) audio.play('tick');
      }
      if (timeRef.current <= 0) finish(false);
    };
    return () => { sim.step = null; };
  }, [audio, finish, helm]);

  // Đối đáp: lời của đoàn tự sang câu sau, lời thầy thuốc chờ người chơi chọn.
  const cur = RR_DIALOGUE[line];
  useEffect(() => {
    if (phase !== 'dialogue' || !cur || cur.who !== 'ran') return undefined;
    const isLast = line === RR_DIALOGUE.length - 1;
    const id = setTimeout(() => {
      if (isLast) {
        // Xếp lại hàng thẳng, đầu rồng đối mặt thầy thuốc, rồi mới đếm ngược.
        const sim = simRef.current;
        sim.chain = createChain();
        Object.assign(sim.doctor, createDoctor(), { facing: 0 });
        setP('countdown');
        setCount(3);
        [2, 1, 0].forEach((n, i) => later(() => {
          setCount(n);
          audio.play('tick');
          if (n === 0) {
            simRef.current.last = performance.now();
            setP('chase');
            setSay('Đuổi bắt bạn khăn đỏ cuối hàng!');
          }
        }, (i + 1) * 800));
      } else {
        setLine((l) => l + 1);
      }
    }, isLast ? 1400 : 2600);
    return () => clearTimeout(id);
  }, [audio, cur, line, phase, setP]);

  const reply = (idx) => {
    if (!cur || cur.who !== 'thay') return;
    if (idx === cur.answer) {
      audio.play('tick');
      setSay('');
      setLine((l) => l + 1);
    } else {
      audio.play('miss');
      setSay('Cả đoàn cười ồ: "Không phải thế đâu thầy ơi!" — đáp lại nhé.');
    }
  };
  const skip = () => {
    if (phase !== 'dialogue') return;
    setLine(RR_DIALOGUE.length - 1);
  };

  return (
    <>
      <Canvas shadows dpr={[1, 1.75]} camera={{ fov: 42, near: 0.2, far: 80, position: [0, 11, 9.5] }}>
        <Scene simRef={simRef} look={look} equipment={equipment} />
      </Canvas>
      {active && (
        <div className="folk-hud">
          <div className="folk-score" aria-live="polite">
            <span className="folk-timer">{phase === 'chase' || phase === 'done' ? `${left}s` : 'Đối đáp'}</span>
            <span>Bạn là <b>Thầy thuốc</b></span>
          </div>
          {say && <p className="folk-say" role="status">{say}</p>}
          {phase === 'countdown' && <p className="folk-countdown" aria-live="assertive">{count > 0 ? count : 'Đuổi!'}</p>}
          {phase === 'dialogue' && cur && (
            <div className="folk-dialogue">
              <small>{cur.who === 'ran' ? 'Cả đoàn rồng rắn' : 'Thầy thuốc (bạn) đáp'}</small>
              {cur.who === 'ran' ? (
                <p>“{cur.text}”</p>
              ) : (
                <div className="folk-actions">
                  {cur.options.map((o, i) => (
                    <button key={o} type="button" className="folk-btn is-primary" onClick={() => reply(i)}>{o}</button>
                  ))}
                </div>
              )}
              <div className="folk-actions">
                <button type="button" className="folk-btn" onClick={skip}>Bỏ qua đối đáp</button>
              </div>
            </div>
          )}
          {phase === 'chase' && <div className="folk-stick-slot"><Joystick helm={helm} /></div>}
        </div>
      )}
    </>
  );
}
