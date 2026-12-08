// Ô Ăn Quan 3D: bàn cờ khổng lồ vẽ trên sân đất. Mở màn đứng trong bàn, vào trận thì camera nhìn từ trên xuống.
// Chọn ô dân → chọn hướng → sỏi được thảy từng viên theo đúng luật (oAnQuan.js), dân làng Bà Tư đánh lại.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as T from 'three';
import {
  CELL_COUNT, QUAN_CELLS, SIDE_CELLS, applyEvent, beginTurn, chooseAiMove, cloneGame, createGame, isQuanCell,
  ownerOf, playMove, scoreOf,
} from './oAnQuan';
import { FolkKids, FolkLights, PlayerAvatar, mergeColored } from './FolkProps';

const C = 2.4; // cạnh ô dân (m)
const QUAN_R = C; // bán kính nửa vòng ô quan
const QUAN_X = 2.5 * C; // tâm nửa vòng (mép trong ô quan)
const DAN_TOTAL = 50;
const OPP_NAME = 'Bà Tư';
const DUR = { pick: 0.38, drop: 0.24, capture: 0.62, stop: 0.32, refill: 0.7, end: 0.9 };

/** Tâm từng ô trên sân (cục bộ). */
function cellCenter(i) {
  if (i === 0) return { x: -QUAN_X - QUAN_R * 0.45, z: 0 };
  if (i === 6) return { x: QUAN_X + QUAN_R * 0.45, z: 0 };
  if (i >= 1 && i <= 5) return { x: (i - 3) * C, z: C / 2 };
  return { x: (9 - i) * C, z: -C / 2 }; // 7 → +2C … 11 → -2C
}
const CENTERS = Array.from({ length: CELL_COUNT }, (_, i) => cellCenter(i));
const PILE = [{ x: -3.6, z: C + 1.45 }, { x: 3.6, z: -C - 1.45 }]; // bên trái người chơi / bên phải Bà Tư

/** Vị trí viên thứ k trong một ô (xoắn ốc, chồng lớp khi đông). Ghi vào `out` để không cấp phát mỗi khung. */
const SLOT = { x: 0, y: 0, z: 0 };
function slot(k, radius = 0.95, out = SLOT) {
  const layer = Math.floor(k / 22);
  const j = k % 22;
  const r = Math.min(radius, 0.2 * Math.sqrt(j + 0.5) + layer * 0.05);
  const a = j * 2.399 + layer * 0.9;
  out.x = Math.cos(a) * r;
  out.z = Math.sin(a) * r;
  out.y = 0.11 + layer * 0.13;
  return out;
}

function BoardLines() {
  const geo = useMemo(() => {
    const W = 0.09;
    const line = (x, z, w, d) => [new T.BoxGeometry(w, 0.02, d).translate(x, 0.012, z), '#5a3f2b'];
    const parts = [
      line(0, -C, 5 * C, W),
      line(0, C, 5 * C, W),
      line(0, 0, 5 * C, W),
    ];
    for (let k = 0; k <= 5; k += 1) parts.push(line((k - 2.5) * C, 0, W, 2 * C));
    // hai nửa vòng ô quan
    for (const s of [-1, 1]) {
      const arc = new T.RingGeometry(QUAN_R - W / 2, QUAN_R + W / 2, 32, 1, s < 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI);
      arc.rotateX(-Math.PI / 2).translate(s * QUAN_X, 0.012, 0);
      parts.push([arc, '#5a3f2b']);
    }
    // nền ô sáng hơn sân
    parts.push([new T.PlaneGeometry(5 * C, 2 * C).rotateX(-Math.PI / 2).translate(0, 0.004, 0), '#d8bb8c']);
    for (const s of [-1, 1]) {
      const half = new T.CircleGeometry(QUAN_R, 32, s < 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI);
      half.rotateX(-Math.PI / 2).translate(s * QUAN_X, 0.004, 0);
      parts.push([half, '#d3b083']);
    }
    return mergeColored(parts);
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.95} />
    </mesh>
  );
}

/** Vùng bấm chọn ô + ô đang chọn/được phép chọn sáng lên. */
function CellPads({ viewRef, uiRef, onPick }) {
  const mats = useRef([]);
  useFrame((state) => {
    const ui = uiRef.current;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < CELL_COUNT; i += 1) {
      const m = mats.current[i];
      if (!m) continue;
      const own = ui.canPick && ownerOf(i) === 0 && viewRef.current.cells[i].dan > 0;
      const sel = ui.selected === i;
      const hot = ui.flash === i;
      m.opacity = sel ? 0.55 : hot ? 0.45 : own ? 0.16 + Math.sin(t * 3) * 0.06 : 0;
      m.color.set(sel ? '#235c47' : hot ? '#9c7a3c' : '#f5efe4');
    }
  });
  return CENTERS.map((c, i) => {
    const quan = isQuanCell(i);
    return (
      <mesh
        key={i}
        position={[quan ? Math.sign(c.x) * QUAN_X : c.x, 0.03, quan ? 0 : c.z]}
        rotation-x={-Math.PI / 2}
        onPointerDown={(e) => { e.stopPropagation(); onPick(i); }}
      >
        {quan
          ? <circleGeometry args={[QUAN_R * 0.97, 24, c.x < 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI]} />
          : <planeGeometry args={[C * 0.94, C * 0.94]} />}
        <meshBasicMaterial ref={(m) => { mats.current[i] = m; }} transparent opacity={0} depthWrite={false} color="#f5efe4" />
      </mesh>
    );
  });
}

/** Mũi tên hướng rải ở ô đang chọn. */
function DirArrows({ uiRef }) {
  const g = useRef(null);
  const geo = useMemo(() => {
    const shape = new T.Shape();
    shape.moveTo(0, 0.5); shape.lineTo(0.45, 0); shape.lineTo(0.18, 0); shape.lineTo(0.18, -0.45);
    shape.lineTo(-0.18, -0.45); shape.lineTo(-0.18, 0); shape.lineTo(-0.45, 0); shape.closePath();
    return new T.ShapeGeometry(shape).rotateX(-Math.PI / 2);
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame((state) => {
    const ui = uiRef.current;
    if (!g.current) return;
    const show = ui.selected != null;
    g.current.visible = show;
    if (!show) return;
    const c = CENTERS[ui.selected];
    g.current.position.set(c.x, 0.06, c.z);
    const s = 1 + Math.sin(state.clock.elapsedTime * 6) * 0.08;
    g.current.children[0].position.x = C * 0.62 * s;
    g.current.children[1].position.x = -C * 0.62 * s;
  });
  return (
    <group ref={g} visible={false}>
      <mesh geometry={geo} rotation-y={-Math.PI / 2}><meshBasicMaterial color="#8e191b" /></mesh>
      <mesh geometry={geo} rotation-y={Math.PI / 2}><meshBasicMaterial color="#8e191b" /></mesh>
    </group>
  );
}

/** Sỏi dân (1 InstancedMesh 50 viên + 1 viên bay) và 2 viên quan. */
function Stones({ viewRef, animRef }) {
  const dan = useRef(null);
  const flyer = useRef(null);
  const quans = [useRef(null), useRef(null)];
  const res = useMemo(() => ({
    geo: new T.DodecahedronGeometry(0.15, 0).scale(1, 0.72, 1),
    mat: new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 }),
    quanGeo: new T.DodecahedronGeometry(0.44, 1).scale(1, 0.75, 1),
    quanMat: new T.MeshStandardMaterial({ color: '#3a3533', roughness: 0.35, metalness: 0.1 }),
  }), []);
  useEffect(() => () => {
    res.geo.dispose(); res.mat.dispose(); res.quanGeo.dispose(); res.quanMat.dispose();
  }, [res]);
  const tmp = useMemo(() => ({ o: new T.Object3D(), c: new T.Color(), n: 0, pile: [0, 0] }), []);
  useEffect(() => {
    const m = dan.current;
    if (!m) return;
    const tones = ['#7d7671', '#9a918a', '#5f5a57', '#b3aaa0', '#8a7f74'];
    for (let i = 0; i < DAN_TOTAL; i += 1) m.setColorAt(i, tmp.c.set(tones[i % tones.length]));
    m.instanceColor.needsUpdate = true;
  }, [tmp]);

  const putStone = useMemo(() => (x, y, z, spin) => {
    const m = dan.current;
    if (!m || tmp.n >= DAN_TOTAL) return;
    tmp.o.position.set(x, y, z);
    tmp.o.rotation.set(0, spin, 0);
    tmp.o.scale.setScalar(1);
    tmp.o.updateMatrix();
    m.setMatrixAt(tmp.n, tmp.o.matrix);
    tmp.n += 1;
  }, [tmp]);

  useFrame((state) => {
    const m = dan.current;
    if (!m) return;
    const v = viewRef.current;
    const a = animRef.current;
    const t = state.clock.elapsedTime;
    tmp.n = 0;
    const put = putStone;
    for (let i = 0; i < CELL_COUNT; i += 1) {
      const c = CENTERS[i];
      const cnt = v.cells[i].dan;
      const shift = isQuanCell(i) && v.cells[i].quan ? Math.sign(c.x) * 0.55 : 0;
      for (let k = 0; k < cnt; k += 1) {
        const p = slot(k, isQuanCell(i) ? 0.8 : 0.95);
        put(c.x + p.x + shift, p.y, c.z + p.z, k * 1.7 + i);
      }
    }
    // sỏi trên tay (bay lơ lửng trên ô đang rải)
    const hc = CENTERS[a.handCell ?? 3];
    const flying = a.cur?.type === 'drop' ? 1 : 0;
    for (let k = 0; k < (v.hand || 0) - flying; k += 1) {
      const p = slot(k, 0.5);
      put(hc.x + p.x * 0.6, 1.25 + p.y + Math.sin(t * 5 + k) * 0.03, hc.z + p.z * 0.6, t * 2 + k);
    }
    // phần đã ăn của hai bên
    for (const pl of [0, 1]) {
      const pile = PILE[pl];
      for (let k = 0; k < v.captured[pl].dan; k += 1) {
        const p = slot(k, 1.3);
        put(pile.x + p.x * 1.6, p.y, pile.z + p.z * 0.45, k);
      }
    }
    m.count = tmp.n;
    m.instanceMatrix.needsUpdate = true;

    // viên đang bay (thảy đá) theo đường parabol
    const f = flyer.current;
    if (f) {
      f.visible = Boolean(flying);
      if (flying) {
        const from = CENTERS[a.cur.from ?? a.cur.cell];
        const to = CENTERS[a.cur.cell];
        const u = Math.min(1, a.t / DUR.drop);
        const slotTo = slot(v.cells[a.cur.cell].dan, 0.9);
        f.position.set(
          T.MathUtils.lerp(from.x, to.x + slotTo.x, u),
          1.25 * (1 - u) + 0.12 + Math.sin(u * Math.PI) * 1.1,
          T.MathUtils.lerp(from.z, to.z + slotTo.z, u),
        );
        f.rotation.set(u * 6, u * 4, 0);
      }
    }
    // viên quan: trên ô hoặc trong phần đã ăn
    const shownPile = tmp.pile;
    shownPile[0] = 0;
    shownPile[1] = 0;
    for (const [qi, cell] of QUAN_CELLS.entries()) {
      const q = quans[qi].current;
      if (!q) continue;
      const c = CENTERS[cell];
      if (v.cells[cell].quan > 0) {
        q.position.set(c.x - Math.sign(c.x) * 0.35, 0.3, c.z);
        q.visible = true;
      } else {
        // tìm bên đã ăn quan này
        const owner = v.captured[0].quan > shownPile[0] ? 0 : v.captured[1].quan > shownPile[1] ? 1 : -1;
        if (owner < 0) { q.visible = false; continue; }
        shownPile[owner] += 1;
        q.visible = true;
        const out = owner === 0 ? -1 : 1;
        q.position.set(PILE[owner].x + out * (1.9 + shownPile[owner] * 1.0), 0.3, PILE[owner].z);
      }
    }
  });

  return (
    <group>
      <instancedMesh ref={dan} args={[res.geo, res.mat, DAN_TOTAL]} castShadow frustumCulled={false} />
      <mesh ref={flyer} geometry={res.geo} visible={false} castShadow>
        <meshStandardMaterial color="#9a918a" roughness={0.5} />
      </mesh>
      {quans.map((r, i) => <mesh key={i} ref={r} geometry={res.quanGeo} material={res.quanMat} castShadow />)}
    </group>
  );
}

/** Camera: mở màn đứng trên bàn sau lưng nhân vật; vào trận chuyển dần sang nhìn từ trên xuống. */
function CameraRig({ active, onLayout }) {
  const { camera, size } = useThree();
  const blend = useRef(0);
  const look = useMemo(() => new T.Vector3(), []);
  const layout = useRef(null);
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    blend.current = Math.min(1, Math.max(0, blend.current + (active ? dt / 1.8 : -dt)));
    const k = blend.current * blend.current * (3 - 2 * blend.current);
    const aspect = size.width / Math.max(1, size.height);
    const portrait = aspect < 0.9;
    if (layout.current !== portrait) {
      layout.current = portrait;
      onLayout(portrait);
    }
    const tan = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const longFit = 21.5;
    const shortFit = 13;
    const dist = portrait
      ? Math.max(longFit / (2 * tan), shortFit / (2 * tan * aspect))
      : Math.max(shortFit / (2 * tan), longFit / (2 * tan * aspect));
    // mở màn: sau lưng nhân vật, ngang tầm mắt, xoay nhẹ
    const orbit = state.clock.elapsedTime * 0.12;
    const ix = Math.sin(orbit) * 1.5;
    const iy = 2.8;
    const iz = C + 6.2;
    camera.position.set(
      T.MathUtils.lerp(ix, 0, k),
      T.MathUtils.lerp(iy, dist, k),
      T.MathUtils.lerp(iz, portrait ? 0.01 : 0.9, k),
    );
    if (portrait) camera.up.set(T.MathUtils.lerp(0, 1, k), T.MathUtils.lerp(1, 0, k), 0).normalize();
    else camera.up.set(0, 1, 0);
    look.set(0, T.MathUtils.lerp(0.6, 0, k), T.MathUtils.lerp(-1.5, 0, k));
    camera.lookAt(look);
  });
  return null;
}

function Scene({ active, viewRef, animRef, uiRef, onPick, onLayout, look, equipment }) {
  const playerPose = useRef({ x: 0, z: C + 1.0, facing: Math.PI, speed: 0 });
  const opp = useRef([{ x: 0, z: -C - 0.95, facing: 0, color: '#6b3a4f', scale: 1.3, moving: false }]);
  useFrame(() => {
    // Bà Tư lắc lư khi đến lượt; người chơi với tay khi đang rải.
    const ui = uiRef.current;
    const o = opp.current[0];
    o.moving = ui.turn === 1 && ui.busy;
    o.lean = ui.turn === 1 ? 0.18 : 0;
    playerPose.current.reach = ui.turn === 0 && ui.busy ? 0.8 : 0;
    playerPose.current.speed = 0;
  });
  return (
    <>
      <color attach="background" args={['#e7d6b8']} />
      <fog attach="fog" args={['#e7d6b8', 40, 90]} />
      <FolkLights target={[0, 0, 0]} shadow={14} />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow>
        <circleGeometry args={[40, 48]} />
        <meshStandardMaterial color="#c6a477" roughness={1} />
      </mesh>
      <BoardLines />
      <CellPads viewRef={viewRef} uiRef={uiRef} onPick={onPick} />
      <DirArrows uiRef={uiRef} />
      <Stones viewRef={viewRef} animRef={animRef} />
      <PlayerAvatar poseRef={playerPose} look={look} equipment={equipment} />
      <FolkKids actorsRef={opp} max={1} />
      <CameraRig active={active} onLayout={onLayout} />
      <AnimDriver animRef={animRef} viewRef={viewRef} />
    </>
  );
}

/** Chạy hàng đợi sự kiện từng bước (pick/drop/capture…) và áp lên bản hiển thị. */
function AnimDriver({ animRef, viewRef }) {
  useFrame((_, delta) => {
    const a = animRef.current;
    const dt = Math.min(delta, 0.1) * (a.fast ? 2.2 : 1);
    if (!a.cur) {
      if (!a.queue.length) return;
      a.cur = a.queue.shift();
      a.t = 0;
      if (a.cur.type === 'drop') a.cur.from = a.handCell;
      if (a.cur.type === 'pick') a.handCell = a.cur.cell;
      a.onStart?.(a.cur);
    }
    a.t += dt;
    if (a.t >= (DUR[a.cur.type] ?? 0.3)) {
      const ev = a.cur;
      applyEvent(viewRef.current, ev);
      if (ev.type === 'drop') a.handCell = ev.cell;
      a.cur = null;
      a.onApplied?.(ev);
      if (!a.queue.length) a.onIdle?.();
    }
  });
  return null;
}

export default function OAnQuanGame({ active, audio, look, equipment, onFinish }) {
  const stateRef = useRef(createGame({ turn: 0 }));
  const viewRef = useRef({ ...cloneGame(stateRef.current), hand: 0 });
  const animRef = useRef({ queue: [], cur: null, t: 0, handCell: 3 });
  const uiRef = useRef({ canPick: false, selected: null, flash: null, turn: 0, busy: false });
  const [selected, setSelected] = useState(null);
  const [turn, setTurn] = useState(0);
  const [busy, setBusy] = useState(false);
  const [scores, setScores] = useState([0, 0]);
  const [say, setSay] = useState('Chọn một ô dân phía bạn (sáng nhấp nháy) để bốc sỏi.');
  const [portrait, setPortrait] = useState(false);
  const [ready, setReady] = useState(false); // chờ camera hạ xuống nhìn từ trên rồi mới cho chọn ô
  const rng = useMemo(() => Math.random, []);
  const doneRef = useRef(false);
  const aiTimer = useRef(null);
  const doMoveRef = useRef(null);
  const startTurnRef = useRef(null);

  const sync = useCallback(() => {
    const s = stateRef.current;
    setScores([scoreOf(s, 0), scoreOf(s, 1)]);
    setTurn(s.turn);
    uiRef.current.turn = s.turn;
  }, []);

  const run = useCallback((events, next) => {
    const a = animRef.current;
    a.queue.push(...events);
    uiRef.current.busy = true;
    setBusy(true);
    a.onIdle = () => {
      a.onIdle = null;
      uiRef.current.busy = false;
      setBusy(false);
      next();
    };
    if (!events.length) a.onIdle();
  }, []);

  const finishIfOver = useCallback(() => {
    const s = stateRef.current;
    if (!s.over || doneRef.current) return false;
    doneRef.current = true;
    const a = scoreOf(s, 0);
    const b = scoreOf(s, 1);
    onFinish({
      win: s.winner === 0,
      draw: s.winner === 'draw',
      score: a,
      summary: `Bạn ${a} điểm – ${OPP_NAME} ${b} điểm.`,
    });
    return true;
  }, [onFinish]);

  const startTurn = useCallback(() => {
    const pre = beginTurn(stateRef.current);
    stateRef.current = pre.state;
    if (pre.events.some((e) => e.type === 'refill')) {
      const who = pre.state.turn === 0 ? 'Bạn' : OPP_NAME;
      const ev = pre.events.find((e) => e.type === 'refill');
      setSay(`${who} hết sỏi bên mình, rải lại 5 viên${ev.borrowed ? ` (vay ${ev.borrowed} viên)` : ''}.`);
    }
    run(pre.events, () => {
      sync();
      if (finishIfOver()) return;
      const s = stateRef.current;
      if (s.turn === 1) {
        setSay(`${OPP_NAME} đang tính nước…`);
        aiTimer.current = setTimeout(() => {
          const m = chooseAiMove(stateRef.current, { rng, level: 'vua' });
          if (!m) return;
          uiRef.current.flash = m.cell;
          doMoveRef.current?.(m.cell, m.dir, true);
        }, 900);
      } else {
        uiRef.current.canPick = true;
        setSay((prev) => (prev.includes('hết sỏi') ? prev : 'Đến lượt bạn: chọn một ô dân để bốc sỏi.'));
      }
    });
  }, [finishIfOver, rng, run, sync]);

  const doMove = useCallback((cell, dir, byAi = false) => {
    const before = stateRef.current;
    const res = playMove(before, cell, dir);
    stateRef.current = res.state;
    uiRef.current.canPick = false;
    uiRef.current.selected = null;
    setSelected(null);
    const who = byAi ? OPP_NAME : 'Bạn';
    const stop = res.events.find((e) => e.type === 'stop');
    const anim = animRef.current;
    anim.onApplied = (ev) => {
      if (ev.type === 'drop') audio.play('drop', { gain: 0.8 });
      if (ev.type === 'pick') audio.play('pick');
      if (ev.type === 'capture') {
        audio.play('capture');
        setSay(`${who} ăn ${ev.dan} sỏi${ev.quan ? ' và 1 quan!' : '!'}`);
      }
    };
    setSay(`${who} bốc ${before.cells[cell].dan} sỏi, rải ${dir > 0 ? 'xuôi' : 'ngược'} chiều.`);
    run(res.events, () => {
      uiRef.current.flash = null;
      if (res.gained <= 0) {
        setSay(stop?.reason === 'quan' ? `${who} gặp ô quan, mất lượt.` : `${who} gặp hai ô trống, mất lượt.`);
      } else {
        setSay(`${who} được ${res.gained} điểm.`);
      }
      sync();
      if (finishIfOver()) return;
      aiTimer.current = setTimeout(() => startTurnRef.current?.(), 500);
    });
  }, [audio, finishIfOver, run, sync]);
  doMoveRef.current = doMove;
  startTurnRef.current = startTurn;

  // Bắt đầu khi trận được kích hoạt (chờ camera hạ xuống nhìn từ trên).
  useEffect(() => {
    if (!active) return undefined;
    const t = setTimeout(() => {
      const s = stateRef.current;
      if (!uiRef.current.busy && s.turn === 0 && s.moves === 0) uiRef.current.canPick = true;
      setReady(true);
    }, 1800);
    return () => clearTimeout(t);
  }, [active]);
  useEffect(() => () => {
    clearTimeout(aiTimer.current);
    animRef.current.onIdle = null;
    animRef.current.onApplied = null;
  }, []);

  const onPick = useCallback((i) => {
    const ui = uiRef.current;
    if (!ui.canPick || stateRef.current.turn !== 0) return;
    if (ownerOf(i) !== 0) {
      if (isQuanCell(i)) setSay('Không được bốc ô quan.');
      else setSay('Đó là ô của Bà Tư. Hãy chọn ô phía bạn.');
      return;
    }
    if (stateRef.current.cells[i].dan <= 0) {
      setSay('Ô này trống, chọn ô khác nhé.');
      return;
    }
    ui.selected = i;
    setSelected(i);
    setSay(`Ô có ${stateRef.current.cells[i].dan} sỏi. Chọn hướng rải.`);
    audio.play('tick');
  }, [audio]);

  const choose = useCallback((dir) => {
    const ui = uiRef.current;
    if (ui.selected == null || !ui.canPick) return;
    doMove(ui.selected, dir);
  }, [doMove]);

  // Bàn phím: ←/→ (hoặc ↑/↓ khi dọc) chọn hướng, 1–5 chọn ô, Esc bỏ chọn, Space tua nhanh.
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (/^Digit[1-5]$/.test(e.code)) onPick(Number(e.code.slice(5)));
      else if (e.code === 'Escape' && uiRef.current.selected != null) {
        uiRef.current.selected = null;
        setSelected(null);
      } else if (e.code === (portrait ? 'ArrowDown' : 'ArrowLeft') || e.code === 'KeyA') choose(-1);
      else if (e.code === (portrait ? 'ArrowUp' : 'ArrowRight') || e.code === 'KeyD') choose(1);
    };
    const fastOn = (e) => { if (e.code === 'Space') animRef.current.fast = true; };
    const fastOff = (e) => { if (e.code === 'Space') animRef.current.fast = false; };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keydown', fastOn);
    window.addEventListener('keyup', fastOff);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keydown', fastOn);
      window.removeEventListener('keyup', fastOff);
    };
  }, [active, choose, onPick, portrait]);

  const myCells = SIDE_CELLS[0];
  return (
    <>
      <Canvas shadows dpr={[1, 1.75]} camera={{ fov: 40, near: 0.2, far: 120, position: [0, 3, 9] }}>
        <Scene
          active={active}
          viewRef={viewRef}
          animRef={animRef}
          uiRef={uiRef}
          onPick={onPick}
          onLayout={setPortrait}
          look={look}
          equipment={equipment}
        />
      </Canvas>
      {active && (
        <div className="folk-hud">
          <div className="folk-score" aria-live="polite">
            <span className={turn === 0 ? 'is-turn' : ''}>Bạn: <b>{scores[0]}</b></span>
            <span className={turn === 1 ? 'is-turn' : ''}>{OPP_NAME}: <b>{scores[1]}</b></span>
          </div>
          <p className="folk-say" role="status">{say}</p>
          <div className="folk-bottom">
            {selected != null && !busy ? (
              <>
                <button type="button" className="folk-btn is-primary folk-big-btn" onClick={() => choose(-1)}>
                  {portrait ? '▼ Rải xuống' : '◀ Rải trái'}
                </button>
                <button type="button" className="folk-btn is-primary folk-big-btn" onClick={() => choose(1)}>
                  {portrait ? 'Rải lên ▲' : 'Rải phải ▶'}
                </button>
              </>
            ) : turn === 0 && !busy ? (
              <div className="folk-cell-picker" aria-label="Chọn ô dân">
                {myCells.map((c, idx) => (
                  <button key={c} type="button" className="folk-btn"
                    disabled={!ready || !stateRef.current.cells[c].dan}
                    onClick={() => onPick(c)}>
                    Ô {idx + 1} · {stateRef.current.cells[c].dan}
                  </button>
                ))}
              </div>
            ) : (
              <span className="folk-keys">{busy ? 'Giữ Space để rải nhanh' : `Lượt ${OPP_NAME}`}</span>
            )}
          </div>
        </div>
      )}
    </>
  );
}
