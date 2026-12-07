import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as T from 'three';
import Archipelago, { DRUM_PLAZA, MIST_SHRINE } from './Archipelago';
import { DEMO_WAYPOINTS } from '../content/demoScript';
import Harbor, { SHOP_ENTRANCE } from './Harbor';
import { PRESS_POSITION_V2, STORY_SITES_V2 } from './storySites';
import Water from './Water';
import MemoryInk from './MemoryInk';
import { useHarborQuality } from './useHarborQuality';
import LivingWorld from './LivingWorld';
import Treasures, { DIG_DURATION, DIG_IMPACT, MAP_PICKUP_SITES, TREASURE_SITES, isTreasureLockLit } from './Treasures';
import Puzzles from './Puzzles';
import BoatRace from './BoatRace';
import CoopSites from './CoopSites';
import { coopAvailable, coopSiteNear } from '../../online/logic/coop.js';
import { advanceRace, createRaceTrack, effectiveBoatSpeed, raceInputLocked, raceScore, slotHandicapMs } from '../../online/logic/raceMatch.js';
import { activatePuzzle, advancePuzzles, createPuzzleActivity, expeditionSurface as surface, findPuzzleAction, lighthouseWalkOverride } from './puzzleActivity';
import { treasureIsUnlocked, treasureIsVisible } from '../content/treasures';
import { FISHING_DURATION, fishingCatch, fishingNeedle } from '../content/fishing';
import { RACE_BOOST, RACE_GATES, RACE_MOORING, RACE_SECONDS, crossesRaceGate, raceBoostAt } from '../content/boatRace';
import { SHOP_ITEM_BY_ID, SHOP_NAME } from '../content/shopItems';
import StoryKeepers from '../actors/StoryKeepers';
import NpcManager from '../actors/NpcManager';
import RemotePlayers from '../actors/RemotePlayers';
import { getNpcAnchor } from '../content/npcAnchors';
import { MIST_SHRINE_SEAL } from '../content/chapters';
import { getDefaultNpcs } from '../content/npcRegistry';
import { Explorer, LittleDragon } from '../actors/GlbTravelers';
import { usePlayerLook } from '../actors/usePlayerLook';
import {
  CAMERA_ANGLE, PLAYER_RADIUS, SPAWN_V2 as SPAWN, SKIFF_START_V2 as SKIFF_START,
  TELEPORT_SPOTS_V2, MIST_BARRIER, canRow, landingFor, regionMetaAt, routeTo, walkable,
  isWading, isOnBridge, terrainHeight, waveHeight,
} from './terrain';

const PITCH = (49 * Math.PI) / 180;
const COS = Math.cos(CAMERA_ANGLE);
const SIN = Math.sin(CAMERA_ANGLE);
const DRUM_SITE = { ...DRUM_PLAZA, id: 'drum', y: surface(DRUM_PLAZA.x, DRUM_PLAZA.z) };
const FISHING_HUT = getNpcAnchor('south_fishing', 'v2');
const RACE_START = RACE_GATES[0];
const RACE_GATE_COUNT = RACE_GATES.length - 1;
const CAST_OFFSETS = [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2, Math.PI, 3 * Math.PI / 4, -3 * Math.PI / 4];
const CAST_DISTANCES = { boat: [2.1, 1.25], hut: [3.4, 5.2, 6.3], bridge: [3.4] };

function findFishingWater(player, facing, aboard) {
  const byHut = Math.hypot(player.x - FISHING_HUT.x, player.z - FISHING_HUT.z) <= 3.5;
  if (!aboard && !byHut && !isOnBridge(player.x, player.z)) return null;

  const distances = aboard ? CAST_DISTANCES.boat : byHut ? CAST_DISTANCES.hut : CAST_DISTANCES.bridge;
  for (const distance of distances) {
    for (const offset of CAST_OFFSETS) {
      const x = player.x + Math.sin(facing + offset) * distance;
      const z = player.z + Math.cos(facing + offset) * distance;
      if (terrainHeight(x, z) < -0.16 && !isOnBridge(x, z)) return { x, z };
    }
  }
  return null;
}

const MOOD_PRESETS = {
  day: {
    bg: new T.Color('#d4dbc1'),
    fog: new T.Color('#d4dbc1'),
    hemiSky: new T.Color('#fff9e8'),
    hemiGround: new T.Color('#958b76'),
    hemiIntensity: 1.48,
    sunColor: new T.Color('#ffedc7'),
    sunIntensity: 2.35,
    sunPos: new T.Vector3(-14, 21, 13),
    rimColor: new T.Color('#cfe4df'),
    rimIntensity: 0.45,
    waterShallow: new T.Color('#7bc9be'),
    waterMid: new T.Color('#3f9c94'),
    waterDeep: new T.Color('#256a71'),
    waterFoam: new T.Color('#f5f3e8'),
    nightFactor: 0,
  },
  dusk: {
    bg: new T.Color('#c8a287'),
    fog: new T.Color('#c8a287'),
    hemiSky: new T.Color('#ffd3a8'),
    hemiGround: new T.Color('#6a5856'),
    hemiIntensity: 1.18,
    sunColor: new T.Color('#f7a469'),
    sunIntensity: 1.95,
    sunPos: new T.Vector3(-22, 11, 14),
    rimColor: new T.Color('#969bc4'),
    rimIntensity: 0.55,
    waterShallow: new T.Color('#7ca39c'),
    waterMid: new T.Color('#42717a'),
    waterDeep: new T.Color('#264558'),
    waterFoam: new T.Color('#f7dfca'),
    nightFactor: 0.52,
  },
  night: {
    bg: new T.Color('#1f2d3e'),
    fog: new T.Color('#1f2d3e'),
    hemiSky: new T.Color('#7292bd'),
    hemiGround: new T.Color('#2c333f'),
    hemiIntensity: 0.72,
    sunColor: new T.Color('#a4c1e6'),
    sunIntensity: 0.78,
    sunPos: new T.Vector3(12, 19, -11),
    rimColor: new T.Color('#6a85a8'),
    rimIntensity: 0.35,
    waterShallow: new T.Color('#356d72'),
    waterMid: new T.Color('#1e4957'),
    waterDeep: new T.Color('#132f3f'),
    waterFoam: new T.Color('#b9ced4'),
    nightFactor: 1,
  },
};

const BOOP_QUIPS = [
  'Ơ kìa, cù lét tui hả!',
  'Hì hì, Rồng Hồng sẵn sàng!',
  'Đi qua cầu tre ngắm cá đi~',
  'Gió sông mát ghê luôn!',
];

function lerpAngle(current, target, alpha) {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * alpha;
}

export default function Voyage({
  helm,
  onRegion,
  mood = 'day',
  emoteCommand,
  onEmoteEnd,
  onSkiffAction,
  onReveal,
  playSound,
  onDpr,
  onSceneReady,
  qualityMode,
  progress,
  npcs,
  onSelectChapter,
  onSelectNpc,
  onOpenPress,
  onOpenSealStation,
  onMistShrine,
  onNearAction,
  onFieldAction,
  onTreasure,
  onMapFragment,
  onExpeditionProgress,
  onPuzzleNotice,
  onFishingChange,
  onFishingCatch,
  onRaceChange,
  onRaceFinish,
  onOpenShop,
  shop,
  modalOpen = false,
  celebrateSeq = 0,
  debugEnabled = false,
  mistUnlocked = false,
  festivalActive = false,
  festivalStartedAt = null,
  onDebugStats,
  teleportCommand = null,
  demo = false,
  mapStateRef = null,
  remote = null,
  // T24: ref { teamActive, teamInRoom, litMask, chestOpen, onActivate(challengeId, siteId) } do GameRoute cập nhật.
  coopRef = null,
  // T26: { stage, startAt, endAt, nowFn, slot:{x,z,facing,row}, onProgress } khi đang trong trận đua nhiều người, ngược lại null.
  mpRace = null,
}) {
  const look = usePlayerLook();
  const shrineReady = mistUnlocked && !progress.heritageSeals[MIST_SHRINE_SEAL];
  const equipment = shop?.equipped;
  // T26: trong trận đua nhiều người bỏ Mái Chèo Nhanh (tốc độ công bằng); ngoài trận giữ hành vi cũ.
  const boatSpeed = effectiveBoatSpeed({
    ownsFastOar: Boolean(shop?.owned['fast-oar']),
    fastOarSpeed: SHOP_ITEM_BY_ID['fast-oar'].speed,
    inMatch: Boolean(mpRace?.stage),
  });
  const mpRaceRef = useRef(mpRace);
  mpRaceRef.current = mpRace;
  // Trạng thái đua nhiều người: track tạo một lần mỗi trận (không cấp phát mỗi khung hình).
  const mpStateRef = useRef({ key: null, track: null, handicap: 0, placed: false, sent: false, closed: false });
  const mpGateRef = useRef({ nextGate: 1 });
  // Đèn cổng của BoatRace: trỏ vào đua solo hoặc đua nhiều người (BoatRace không cần sửa).
  const gateLightRef = useRef(null);
  const radarRange = shop?.owned['wide-dragon-radar'] ? SHOP_ITEM_BY_ID['wide-dragon-radar'].range : 12;
  const heroGroup = useRef();
  const dragonGroup = useRef();
  const markerOuter = useRef();
  const markerInner = useRef();
  const terrainRef = useRef();
  const bridgeRef = useRef();
  const stairsRef = useRef();
  const sunRef = useRef();
  const hemiRef = useRef();
  const rimRef = useRef();
  const bgRef = useRef();
  const fogRef = useRef();

  const heroRig = useRef({});
  const dragonRig = useRef({});

  const { gl, camera, size, scene } = useThree();
  const compact = Math.min(size.width,size.height) <= 640;
  const { shadowSize, low } = useHarborQuality(compact, sunRef, onDpr, qualityMode);
  useEffect(() => { onSceneReady?.(true); }, [onSceneReady]);
  const [heroBubble, setHeroBubble] = useState('');
  const [dragonBubble, setDragonBubble] = useState('');
  const bubbleTimers = useRef({ hero: 0, dragon: 0 });

  // Live interpolated mood state shared with Water, Harbor, and LivingWorld
  const initialMood = useRef(MOOD_PRESETS[mood] || MOOD_PRESETS.day).current;
  const moodRef = useRef({
    fogColor: initialMood.fog.clone(),
    sunColor: initialMood.sunColor.clone(),
    sunPos: initialMood.sunPos.clone(),
    waterShallow: initialMood.waterShallow.clone(),
    waterMid: initialMood.waterMid.clone(),
    waterDeep: initialMood.waterDeep.clone(),
    waterFoam: initialMood.waterFoam.clone(),
    nightFactor: initialMood.nightFactor,
  });

  // Shared refs for water shader & pooled VFX (zero React allocations in useFrame)
  const lanternPosRef = useRef(new T.Vector3(SPAWN.x, 1.2, SPAWN.z));
  const boatPosRef = useRef(new T.Vector3(SKIFF_START.x, 0, SKIFF_START.z));
  const heroPosRef = useRef(new T.Vector3(SPAWN.x, surface(SPAWN.x, SPAWN.z), SPAWN.z));
  const nearActionRef = useRef('');
  const fieldActionRef = useRef('');
  const digRef = useRef(null);
  const fishingRef = useRef(null);
  const floatRef = useRef();
  const raceRef = useRef(null);
  const raceReadyRef = useRef(false);
  const radarRingRef = useRef();
  const radar = useRef({ site: null, lastPing: -Infinity });
  const puzzleActivity = useRef(createPuzzleActivity());
  const activeNpcs = useMemo(
    () => (Array.isArray(npcs) ? npcs : getDefaultNpcs({ includeDebug: debugEnabled })),
    [npcs, debugEnabled]
  );
  const npcsRef = useRef(activeNpcs);
  useEffect(() => {
    npcsRef.current = activeNpcs;
  }, [activeNpcs]);
  const navigation = useMemo(() => {
    const options = { mistUnlocked };
    return {
      walk: (x, z) => lighthouseWalkOverride(x, z) ?? (walkable(x, z, options)
        && Math.hypot(x - DRUM_PLAZA.x, z - DRUM_PLAZA.z) >= DRUM_PLAZA.drumRadius + PLAYER_RADIUS
        && !STORY_SITES_V2.some((site) => Math.abs(x - site.x) < 1.18 + PLAYER_RADIUS
          && Math.abs(z - site.z) < 0.53 + PLAYER_RADIUS)),
      row: (x, z) => canRow(x, z, options),
      land: (x, z) => landingFor(x, z, options),
    };
  }, [mistUnlocked]);
  const landingSample = useRef({});
  const modalOpenRef = useRef(modalOpen);
  useEffect(() => {
    modalOpenRef.current = modalOpen;
    if (modalOpen) {
      helm.current.path = [];
      helm.current.jumpQueued = false;
      helm.current.useQueued = false;
      helm.current.fieldQueued = null;
    }
  }, [modalOpen, helm]);
  const skiff = useRef({ aboard: false, action: '', stroke: 0, rowing: false });
  const ripplesRef = useRef([
    new T.Vector4(0, 0, 0, -10),
    new T.Vector4(0, 0, 0, -10),
    new T.Vector4(0, 0, 0, -10),
    new T.Vector4(0, 0, 0, -10),
  ]);
  const rippleIdx = useRef(0);
  const vfxQueueRef = useRef([]);

  // Camera state
  const focus = useMemo(() => new T.Vector3(SPAWN.x, surface(SPAWN.x, SPAWN.z) + 0.78, SPAWN.z), []);
  const targetFocus = useMemo(() => new T.Vector3(), []);
  const initialHeroPos = useMemo(() => [SPAWN.x, surface(SPAWN.x, SPAWN.z), SPAWN.z], []);
  const initialDragonPos = useMemo(() => [SPAWN.x + 1.5, 2.3, SPAWN.z - 1.2], []);
  const zoomTarget = useRef(size.width < size.height ? 18.5 : 20.5);
  const zoomCurrent = useRef(size.width < size.height ? 18.5 : 20.5);

  const onDebugStatsRef = useRef(onDebugStats);
  useEffect(() => {
    onDebugStatsRef.current = onDebugStats;
  }, [onDebugStats]);

  const debugPerfRef = useRef({ frames: 0, elapsed: 0, avgFps: 0, forceReport: false });
  useEffect(() => {
    if (!debugEnabled) {
      debugPerfRef.current.frames = 0;
      debugPerfRef.current.elapsed = 0;
      debugPerfRef.current.avgFps = 0;
      debugPerfRef.current.forceReport = false;
    }
  }, [debugEnabled]);
  const lastTeleportSeqRef = useRef(null);

  // Player locomotion & expressive state
  const phys = useRef({
    vx: 0,
    vz: 0,
    vy: 0,
    jumpY: 0,
    grounded: true,
    squash: 0,
    stride: 0,
    lastStepHalf: 0,
    facing: SPAWN.facing,
    turnRate: 0,
    idleTime: 0,
    blinkTimer: 2.6,
    lookTargetYaw: 0,
    lookTimer: 2.2,
    sitBlend: 0,
    previousRegion: '',
  });

  // Pink Dragon autonomous flight AI state
  const dragonAI = useRef({
    pos: new T.Vector3(SPAWN.x + 1.5, 2.3, SPAWN.z - 1.2),
    vel: new T.Vector3(),
    target: new T.Vector3(),
    yaw: SPAWN.facing,
    bank: 0,
    pitch: 0,
    turnLag: 0,
    wingPhase: 0,
    blinkTimer: 3.1,
    boopSpin: 0,
    spiralAngle: 0,
    orbitSeed: 0.6,
  });

  // Synchronized emote state
  const emoteState = useRef({
    active: null, // 'wave' | 'pet' | 'cheer' | 'sit' | 'boop' | null
    time: 0,
    duration: 0,
    lastBurst: -1,
    baseFacing: 0,
  });

  const emitParticles = (kind, x, y, z, count = 4, spread = 0.5, up = 0.9) => {
    const q = vfxQueueRef.current;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * spread;
      q.push({
        kind,
        x: x + (Math.random() - 0.5) * 0.25,
        y: y + (Math.random() - 0.5) * 0.15,
        z: z + (Math.random() - 0.5) * 0.25,
        vx: Math.cos(ang) * spd,
        vy: up * (0.65 + Math.random() * 0.65),
        vz: Math.sin(ang) * spd,
        life: kind === 'dust' ? 0.52 + Math.random() * 0.2 : 0.95 + Math.random() * 0.45,
        size: kind === 'dust' ? 0.08 + Math.random() * 0.05 : 0.095 + Math.random() * 0.055,
      });
    }
  };

  const triggerRipple = (x, z, time) => {
    ripplesRef.current[rippleIdx.current].set(x, 0, z, time);
    rippleIdx.current = (rippleIdx.current + 1) % 4;
  };

  const showBubbles = (heroText, dragonText, duration = 2.6) => {
    const now = performance.now() / 1000;
    if (heroText) {
      setHeroBubble(heroText);
      bubbleTimers.current.hero = now + duration;
    }
    if (dragonText) {
      setDragonBubble(dragonText);
      bubbleTimers.current.dragon = now + duration;
    }
  };

  // Handle emote trigger from keyboard or HUD buttons
  useEffect(() => {
    if (!emoteCommand || !emoteCommand.type) return;
    if (digRef.current) {
      onEmoteEnd?.();
      return;
    }
    const type = emoteCommand.type;
    const es = emoteState.current;
    if (type === 'sit' && es.active === 'sit') {
      es.active = null;
      es.time = 0;
      onEmoteEnd?.();
      return;
    }
    es.active = type;
    es.time = 0;
    es.lastBurst = -1;
    es.baseFacing = phys.current.facing;
    helm.current.path = [];

    if (type === 'wave') {
      es.duration = 2.6;
      showBubbles('Chào bạn nhỏ!', 'Đi khám phá Bến Vạn Sắc nào!', 2.5);
    } else if (type === 'pet') {
      es.duration = 3.2;
      showBubbles('Lại đây nào bé Rồng~', 'Hì hì, nhột quá đi!', 3.0);
    } else if (type === 'cheer') {
      es.duration = 2.4;
      if (!skiff.current.aboard) {
        phys.current.vy = 4.6;
        phys.current.grounded = false;
      }
      showBubbles('Tuyệt vời quá!', 'Bay lên nào~!', 2.3);
    } else if (type === 'sit') {
      es.duration = Infinity;
      showBubbles('Hóng gió sông chút nha...', 'Gió bến mát rượi...', 2.8);
    }
  }, [emoteCommand, helm, onEmoteEnd]);

  const handleDragonBoop = () => {
    const es = emoteState.current;
    dragonAI.current.boopSpin = Math.PI * 2;
    const dp = dragonAI.current.pos;
    emitParticles('heart', dp.x, dp.y + 0.45, dp.z, 7, 1.1, 1.3);
    emitParticles('spark', dp.x, dp.y + 0.25, dp.z, 6, 1.3, 1.1);
    const quip = BOOP_QUIPS[Math.floor(Math.random() * BOOP_QUIPS.length)];
    showBubbles('', quip, 2.3);
    if (!es.active) {
      es.active = 'boop';
      es.time = 0;
      es.duration = 1.4;
    }
  };

  // Celebratory particle burst & dragon joy spiral when a Bản Sắc Việt card is minted!
  useEffect(() => {
    if (!celebrateSeq || !heroGroup.current) return;
    const p = heroGroup.current.position;
    emitParticles('spark', p.x, p.y + 1.4, p.z, 16, 1.7, 1.8);
    emitParticles('heart', dragonAI.current.pos.x, dragonAI.current.pos.y + 0.4, dragonAI.current.pos.z, 8, 1.2, 1.3);
    const es = emoteState.current;
    es.active = 'cheer';
    es.time = 0;
    es.duration = 2.3;
    es.lastBurst = 1;
    es.baseFacing = phys.current.facing;
    showBubbles('Bến Vạn Sắc hồi sinh rồi!', 'Tuyệt quá! Bản Sắc Việt rực sáng!', 3.2);
  }, [celebrateSeq]);

  function frameCamera() {
    const dist = zoomCurrent.current;
    camera.position.set(
      focus.x + dist * Math.cos(PITCH) * SIN,
      focus.y + dist * Math.sin(PITCH),
      focus.z + dist * Math.cos(PITCH) * COS
    );
    camera.lookAt(focus);
    camera.updateMatrixWorld();
  }

  useLayoutEffect(() => {
    frameCamera();
  }, [camera]);

  useLayoutEffect(() => {
    if ((!debugEnabled && !demo) || !teleportCommand || teleportCommand.seq === lastTeleportSeqRef.current) return;
    if (demo && teleportCommand.id === 'shrine' && !mistUnlocked) return;
    const demoSpot = demo ? DEMO_WAYPOINTS[teleportCommand.id] : null;
    const spot = demoSpot || (debugEnabled && TELEPORT_SPOTS_V2.find(({ id }) => id === teleportCommand.id));
    if (!spot || !heroGroup.current) return;
    lastTeleportSeqRef.current = teleportCommand.seq;

    const ps = phys.current;
    const craft = skiff.current;
    const dai = dragonAI.current;
    const y = surface(spot.x, spot.z);

    if (craft.aboard) {
      craft.aboard = false;
      craft.rowing = false;
      craft.action = '';
      onSkiffAction?.('');
    }
    helm.current.path = [];
    helm.current.jumpQueued = false;
    helm.current.useQueued = false;
    helm.current.fieldQueued = null;
    if (fishingRef.current) {
      fishingRef.current = null;
      onFishingChange?.(null);
    }
    raceRef.current = null;
    raceReadyRef.current = false;
    onRaceChange?.(null);
    if (spot.id === 'cho-noi' || spot.id === 'lang') {
      const mooring = spot.id === 'cho-noi' ? RACE_MOORING : SKIFF_START;
      boatPosRef.current.set(mooring.x, 0, mooring.z);
    }
    digRef.current = null;
    puzzleActivity.current.drum = null;
    puzzleActivity.current.fireflies = null;

    ps.vx = 0;
    ps.vz = 0;
    ps.vy = 0;
    ps.jumpY = 0;
    ps.grounded = true;
    ps.squash = 0;
    ps.facing = spot.facing ?? 0.45;
    ps.previousRegion = '';

    heroGroup.current.position.set(spot.x, y, spot.z);
    heroGroup.current.rotation.y = ps.facing;
    heroPosRef.current.set(spot.x, y, spot.z);

    dai.pos.set(spot.x + 1.5, Math.max(2.3, y + 1.55), spot.z - 1.2);
    dai.vel.set(0, 0, 0);
    dai.yaw = ps.facing;
    if (dragonGroup.current) {
      dragonGroup.current.position.copy(dai.pos);
      dragonGroup.current.rotation.y = dai.yaw;
    }

    if (emoteState.current.active) {
      emoteState.current.active = null;
      emoteState.current.time = 0;
      onEmoteEnd?.();
    }

    focus.set(spot.x, y + 0.78, spot.z);
    targetFocus.copy(focus);
    frameCamera();
    debugPerfRef.current.forceReport = true;
  }, [debugEnabled, demo, mistUnlocked, teleportCommand, helm, focus, targetFocus, onSkiffAction, onEmoteEnd, onFishingChange, onRaceChange]);

  useLayoutEffect(() => {
    gl.toneMapping = T.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.04;
  }, [gl]);

  useEffect(() => {
    const light = sunRef.current;
    if (!light) return;
    scene.add(light.target);
    return () => {
      scene.remove(light.target);
    };
  }, [scene]);

  // Ground click-to-move + smooth scroll-wheel zoom
  useEffect(() => {
    const canvas = gl.domElement;
    const ray = new T.Raycaster();
    const plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
    const point = new T.Vector3();
    const pointer = new T.Vector2();

    function pick(e) {
      if (modalOpenRef.current || digRef.current || fishingRef.current) return;
      if (!e.isPrimary || e.button !== 0) return;
      const r = canvas.getBoundingClientRect();
      pointer.set((2 * (e.clientX - r.left)) / r.width - 1, 1 - (2 * (e.clientY - r.top)) / r.height);
      ray.setFromCamera(pointer, camera);
      if (skiff.current.aboard) {
        if (ray.ray.intersectPlane(plane, point)) {
          helm.current.path = routeTo(boatPosRef.current, point, navigation.row);
        }
        return;
      }
      if (!terrainRef.current || !bridgeRef.current || !heroGroup.current) return;
      const targets = [terrainRef.current, bridgeRef.current];
      if (stairsRef.current) targets.push(stairsRef.current);
      const [hit] = ray.intersectObjects(targets, true);
      if (!hit) return;
      const route = routeTo(heroGroup.current.position, hit.point, navigation.walk);
      helm.current.path = route;
      if (route.length) {
        const end = route[route.length - 1];
        emitParticles('spark', end.x, surface(end.x, end.z) + 0.12, end.z, 4, 0.55, 0.6);
      }
    }

    function onWheel(e) {
      e.preventDefault();
      zoomTarget.current = T.MathUtils.clamp(zoomTarget.current + e.deltaY * 0.01, 14.5, 27);
    }

    canvas.addEventListener('pointerdown', pick);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      canvas.removeEventListener('pointerdown', pick);
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [camera, gl, helm, navigation]);

  useFrame(({ clock }, elapsed) => {
    const dt = Math.min(elapsed, 0.05);
    const t = clock.elapsedTime;
    const p = heroGroup.current.position;
    const h = helm.current;
    const keys = h.keys;
    const ps = phys.current;
    const es = emoteState.current;
    const hr = heroRig.current;
    const dr = dragonRig.current;
    const dai = dragonAI.current;
    const craft = skiff.current;
    const boat = boatPosRef.current;
    const night = mood === 'night';
    const pressTime = h.fieldQueued;
    const nowMs = performance.now();
    let dig = digRef.current;
    let cast = fishingRef.current;
    let race = raceRef.current;
    const startRace = () => {
      raceRef.current = race = { startedAt: nowMs, nextGate: 1, remaining: RACE_SECONDS };
      raceReadyRef.current = false;
      playSound('chime');
      onRaceChange?.({ stage: 'racing', passed: 0, remaining: RACE_SECONDS });
    };
    // T26 · đua thuyền nhiều người: stage suy từ đồng hồ máy chủ (nowFn) để khóa/mở đúng mốc, không chờ React.
    const mp = mpRaceRef.current;
    const mpst = mpStateRef.current;
    let mpStage = null;
    let mpElapsed = 0;
    if (mp && mp.stage && typeof mp.nowFn === 'function' && mp.slot) {
      const mpNow = mp.nowFn();
      mpElapsed = mpNow - mp.startAt;
      mpStage = mpNow < mp.startAt ? 'countdown' : mpNow < mp.endAt ? 'playing' : 'finishing';
      if (mpst.key !== mp.startAt) {
        mpst.key = mp.startAt;
        mpst.track = createRaceTrack();
        mpst.handicap = slotHandicapMs(mp.slot.row);
        mpst.placed = false;
        mpst.sent = false;
        mpst.closed = false;
      }
      if (mpStage === 'countdown' && !mpst.placed) {
        // Một lần khi vào đếm ngược: hủy đua solo, thu phao câu, đặt người chơi lên thuyền tại ô xuất phát.
        mpst.placed = true;
        if (race) {
          raceRef.current = race = null;
          onRaceChange?.({ stage: 'cancelled' });
        }
        raceReadyRef.current = false;
        if (cast) {
          fishingRef.current = cast = null;
          onFishingChange?.(null);
        }
        digRef.current = dig = null;
        if (es.active) {
          es.active = null;
          es.time = 0;
          onEmoteEnd?.();
        }
        const slot = mp.slot;
        craft.aboard = true;
        h.path = [];
        h.jumpQueued = false;
        h.useQueued = false;
        h.fieldQueued = null;
        ps.vx = 0;
        ps.vz = 0;
        ps.vy = 0;
        ps.jumpY = 0;
        ps.grounded = true;
        ps.facing = slot.facing;
        p.x = slot.x;
        p.z = slot.z;
        boat.set(slot.x, 0, slot.z);
        heroGroup.current.rotation.y = ps.facing;
        dai.pos.set(slot.x + 1.5, Math.max(2.3, dai.pos.y), slot.z - 1.2);
        dai.vel.set(0, 0, 0);
        focus.set(slot.x, focus.y, slot.z);
        targetFocus.copy(focus);
        frameCamera();
        triggerRipple(slot.x, slot.z, t);
      }
    }
    const mpPresent = Boolean(mp && mp.stage);
    const mpLocked = raceInputLocked(mpStage);
    const mpPlaying = mpStage === 'playing' && mpst.track !== null;
    const fishingWasActive = Boolean(cast);
    if (cast) {
      const elapsed = ((pressTime === null ? nowMs : pressTime * 1000) - cast.startedAt) / 1000;
      if (modalOpenRef.current || h.cancelFishing || pressTime !== null || elapsed >= FISHING_DURATION) {
        if (!modalOpenRef.current && !h.cancelFishing) {
          const needle = fishingNeedle(elapsed);
          const caught = pressTime !== null && elapsed >= 0 && elapsed < FISHING_DURATION
            && needle >= cast.min && needle <= cast.max;
          playSound(caught ? 'fish-catch' : 'fish-miss');
          triggerRipple(cast.x, cast.z, t);
          if (caught) onFishingCatch?.(fishingCatch());
          else onPuzzleNotice?.('Cá đã thoát', 'Thả phao để thử lại.');
        }
        fishingRef.current = cast = null;
        onFishingChange?.(null);
      }
      h.fieldQueued = null;
    }
    h.cancelFishing = false;
    let fieldTarget = null;
    if (dig) {
      const age = t - dig.start;
      if (age >= DIG_IMPACT && !dig.impact) {
        dig.impact = true;
        const { site } = dig;
        if (site.type !== 'lock' && site.type !== 'hidden') {
          emitParticles('dust', site.x, site.y + 0.14, site.z, 13, 1.55, 1.3);
        }
        emitParticles('spark', site.x, site.y + 0.40, site.z, 11, 1.35, 1.6);
        playSound(site.type === 'lock' || site.type === 'hidden' ? 'latch' : 'dig');
      }
      if (age >= DIG_DURATION) {
        onTreasure?.(dig.site.id);
        digRef.current = dig = null;
      }
    }
    const fieldAvailable = !dig && !fishingWasActive && !craft.aboard && !modalOpenRef.current && ps.grounded;
    // T24 · điểm hợp tác gần nhất (chỉ khi có đội và đủ người cùng phòng).
    const coopState = coopRef?.current;
    let coopHere = null;
    if (coopState?.teamActive && !craft.aboard && !modalOpenRef.current && !dig && !fishingWasActive) {
      const near = coopSiteNear(p.x, p.z);
      if (near && coopAvailable(near.challenge, coopState.teamInRoom)) coopHere = near;
    }
    const puzzles = puzzleActivity.current;
    const fieldTime = h.fieldQueued === null ? t : t - Math.max(0, performance.now() / 1000 - h.fieldQueued);
    const puzzleContext = {
      player: p, dt, time: fieldTime, night, progress, available: fieldAvailable, drumSite: DRUM_SITE,
      playSound, record: onExpeditionProgress, notify: onPuzzleNotice,
      guidedDrum: demo,
    };
    advancePuzzles(puzzles, puzzleContext);
    if (fieldAvailable) {
      let bestDistance = 2.25;
      for (const site of TREASURE_SITES) {
        if (progress.treasuresFound[site.id] || (!mistUnlocked && site.region === 'dao-suong-mu')
          || !treasureIsVisible(site, progress) || Math.abs(p.y - site.y) > 1.4) continue;
        const distance = Math.hypot(p.x - site.x, p.z - site.z);
        if (distance >= bestDistance) continue;
        bestDistance = distance;
        const unlocked = treasureIsUnlocked(site, progress);
        const lit = site.type !== 'lock' || isTreasureLockLit(site, lanternPosRef.current, night);
        const label = !unlocked ? 'Cần Mảnh Bản Đồ Cổ'
          : !lit ? (night ? 'Đưa Đèn Lồng lại gần ổ khóa' : 'Soi bằng Đèn Lồng ban đêm')
            : site.type === 'lock' || site.type === 'hidden' ? 'Mở rương' : 'Đào';
        fieldTarget = { kind: 'treasure', site, label, disabled: !unlocked || !lit };
      }
      for (const site of MAP_PICKUP_SITES) {
        const distance = Math.hypot(p.x - site.x, p.z - site.z);
        if (progress.mapFragments[site.id] || distance >= bestDistance || Math.abs(p.y - site.y) > 1.2) continue;
        bestDistance = distance;
        fieldTarget = { kind: 'fragment', site, label: site.label };
      }
      const puzzleTarget = findPuzzleAction(puzzles, { ...puzzleContext, lantern: lanternPosRef.current, bestDistance });
      // T24: đủ đội tại đúng Trụ Đèn Đá → hành động hợp tác (phím E) thay cho bản solo, không ghi trạng thái T10.
      if (puzzleTarget && !(puzzleTarget.kind === 'stone' && coopHere && coopHere.site.id === puzzleTarget.site.id)) {
        fieldTarget = puzzleTarget;
      }
    }
    if ((!fieldTarget || fieldTarget.disabled) && !dig && !race && !mpPlaying && !mpLocked && !fishingWasActive && !modalOpenRef.current
        && (craft.aboard || ps.grounded)) {
      const water = findFishingWater(p, ps.facing, craft.aboard);
      if (water) fieldTarget = { kind: 'fish', site: { id: 'fishing', ...water }, label: 'Thả phao câu cá' };
    }
    if (h.fieldQueued !== null) {
      h.fieldQueued = null;
      if (fieldTarget?.kind === 'fish') {
        const middle = 0.31 + Math.random() * 0.38;
        fishingRef.current = cast = { ...fieldTarget.site, startedAt: nowMs, min: middle - 0.11, max: middle + 0.11 };
        h.path = [];
        h.jumpQueued = false;
        h.useQueued = false;
        ps.vx = ps.vz = 0;
        playSound('fish-cast');
        triggerRipple(cast.x, cast.z, t);
        onFishingChange?.(cast);
        fieldTarget = null;
      } else if (fieldTarget?.kind === 'fragment') {
        onMapFragment?.(fieldTarget.site.id);
        playSound('ink');
        fieldTarget = null;
      } else if (fieldTarget?.kind === 'treasure' && !fieldTarget.disabled) {
        digRef.current = dig = { site: fieldTarget.site, start: t, impact: false };
        h.path = [];
        h.jumpQueued = false;
        ps.vx = ps.vz = 0;
        es.active = null;
        onEmoteEnd?.();
        fieldTarget = null;
      } else if (fieldTarget) {
        activatePuzzle(puzzles, fieldTarget, puzzleContext);
      }
    }
    const fieldKey = fieldTarget ? `${fieldTarget.kind}:${fieldTarget.site.id}:${fieldTarget.label}` : '';
    if (fieldKey !== fieldActionRef.current) {
      fieldActionRef.current = fieldKey;
      onFieldAction?.(fieldTarget);
    }
    const fishingFloat = floatRef.current;
    if (fishingFloat) {
      fishingFloat.visible = Boolean(cast);
      if (cast) fishingFloat.position.set(cast.x, waveHeight(cast.x, cast.z, t) + 0.09 + Math.sin(t * 7) * 0.03, cast.z);
    }
    const cachedLanding = landingSample.current;
    let landing = null;
    if (craft.aboard) {
      if (cachedLanding.navigation !== navigation || cachedLanding.x !== boat.x || cachedLanding.z !== boat.z) {
        landingSample.current = { navigation, x: boat.x, z: boat.z, hit: navigation.land(boat.x, boat.z) };
      }
      landing = landingSample.current.hit;
    }
    const canBoard = !craft.aboard && ps.grounded && !isOnBridge(p.x, p.z) &&
      p.y < 1.35 && Math.hypot(p.x - boat.x, p.z - boat.z) <= 3.2;
    const raceReady = !race && !mpPresent && !cast && craft.aboard && !modalOpenRef.current
      && Math.hypot(p.x - RACE_START.x, p.z - RACE_START.z) < 3.1;
    if (raceReady !== raceReadyRef.current) {
      raceReadyRef.current = raceReady;
      onRaceChange?.(raceReady ? { stage: 'ready' } : null);
    }
    const nearMist = craft.aboard && !mistUnlocked
      && Math.hypot((boat.x - MIST_BARRIER.cx) / MIST_BARRIER.rx, (boat.z - MIST_BARRIER.cz) / MIST_BARRIER.rz) < 1.29;
    const action = craft.aboard ? (landing ? 'land' : nearMist ? 'mist' : 'rowing') : canBoard ? 'board' : '';
    if (action !== craft.action) {
      craft.action = action;
      onSkiffAction(action);
    }

    // Proximity check for Story Keepers & Vietverse Printing Press Station
    let nextNear = null;
    if (coopHere && !cast) {
      const { challenge, site } = coopHere;
      nextNear = {
        kind: 'coop',
        id: `${challenge.id}:${site.id}`,
        label: challenge.id === 'coop-den-da' ? `Thắp cùng đội · trụ ${site.id}` : 'Mở cùng đội · Rương Đồng Tâm',
      };
    } else if (!craft.aboard && !modalOpenRef.current && !dig && !cast) {
      const dPress = Math.hypot(p.x - PRESS_POSITION_V2.x, p.z - PRESS_POSITION_V2.z);
      if (dPress < 2.55) {
        nextNear = { kind: 'press', id: 'press', label: 'Bàn Triện Vietverse' };
      } else if (Math.hypot(p.x - DRUM_PLAZA.x, p.z - DRUM_PLAZA.z) < 4.25) {
        nextNear = { kind: 'plaza', id: 'plaza', label: 'Hốc Mảnh Ấn Trống Đồng' };
      } else if (shrineReady && Math.hypot(p.x - MIST_SHRINE.x, p.z - MIST_SHRINE.z) < 3.65) {
        nextNear = { kind: 'shrine', id: 'shrine', label: 'Thỉnh Mảnh Ấn Hội An' };
      } else if (Math.hypot(p.x - SHOP_ENTRANCE.x, p.z - SHOP_ENTRANCE.z) < 2.3) {
        nextNear = { kind: 'shop', id: 'shop', label: SHOP_NAME };
      } else {
        let bestDist = 2.85;
        for (const npc of npcsRef.current) {
          const anchor = getNpcAnchor(npc.anchorId, 'v2');
          if (!anchor) continue;
          const dist = Math.hypot(p.x - anchor.x, p.z - anchor.z);
          if (dist < bestDist) {
            bestDist = dist;
            nextNear = { kind: 'npc', id: npc.id, label: `Trò chuyện ${npc.name}` };
          }
        }
      }
    }
    const nearKey = nextNear ? `${nextNear.kind}:${nextNear.id}:${nextNear.label}` : '';
    if (nearKey !== nearActionRef.current) {
      nearActionRef.current = nearKey;
      onNearAction?.(nextNear);
    }

    if (h.useQueued) {
      h.useQueued = false;
      if (!modalOpenRef.current && !dig && !cast && !mpLocked) {
        if (raceReady) {
          startRace();
        } else if (canBoard || landing) {
          craft.aboard = canBoard;
          h.path = [];
          h.jumpQueued = false;
          ps.vx = ps.vz = 0;
          p.x = canBoard ? boat.x : landing.x;
          p.z = canBoard ? boat.z : landing.z;
          triggerRipple(boat.x, boat.z, t);
          playSound('splash');
        } else if (nextNear) {
          if (nextNear.kind === 'coop') coopState?.onActivate?.(coopHere.challenge.id, coopHere.site.id);
          else if (nextNear.kind === 'press' || nextNear.kind === 'plaza') onOpenSealStation?.(nextNear.kind);
          else if (nextNear.kind === 'shrine') onMistShrine?.();
          else if (nextNear.kind === 'shop') onOpenShop?.();
          else (onSelectNpc || onSelectChapter)?.(nextNear.id);
        }
      }
    }

    const raceCancelled = h.cancelRace;
    h.cancelRace = false;
    if (race && (raceCancelled || !craft.aboard)) {
      raceRef.current = race = null;
      onRaceChange?.({ stage: 'cancelled' });
    }

    // 0. Clear expired speech bubbles cleanly
    const nowSec = nowMs / 1000;
    if (bubbleTimers.current.hero > 0 && nowSec > bubbleTimers.current.hero) {
      bubbleTimers.current.hero = 0;
      setHeroBubble('');
    }
    if (bubbleTimers.current.dragon > 0 && nowSec > bubbleTimers.current.dragon) {
      bubbleTimers.current.dragon = 0;
      setDragonBubble('');
    }

    // 1. Smooth Atmosphere & Lighting Transition (Day / Dusk / Night)
    const preset = MOOD_PRESETS[mood] || MOOD_PRESETS.day;
    const mAlpha = 1 - Math.exp(-dt * 2.6);
    const m = moodRef.current;
    m.fogColor.lerp(preset.fog, mAlpha);
    m.sunColor.lerp(preset.sunColor, mAlpha);
    m.sunPos.lerp(preset.sunPos, mAlpha);
    m.waterShallow.lerp(preset.waterShallow, mAlpha);
    m.waterMid.lerp(preset.waterMid, mAlpha);
    m.waterDeep.lerp(preset.waterDeep, mAlpha);
    m.waterFoam.lerp(preset.waterFoam, mAlpha);
    m.nightFactor = T.MathUtils.lerp(m.nightFactor, preset.nightFactor, mAlpha);

    if (bgRef.current) bgRef.current.copy(m.fogColor);
    if (fogRef.current) fogRef.current.color.copy(m.fogColor);
    if (hemiRef.current) {
      hemiRef.current.color.lerp(preset.hemiSky, mAlpha);
      hemiRef.current.groundColor.lerp(preset.hemiGround, mAlpha);
      hemiRef.current.intensity = T.MathUtils.lerp(hemiRef.current.intensity, preset.hemiIntensity, mAlpha);
    }
    if (rimRef.current) {
      rimRef.current.color.lerp(preset.rimColor, mAlpha);
      rimRef.current.intensity = T.MathUtils.lerp(rimRef.current.intensity, preset.rimIntensity, mAlpha);
    }
    if (sunRef.current) {
      sunRef.current.color.copy(m.sunColor);
      sunRef.current.intensity = T.MathUtils.lerp(sunRef.current.intensity, preset.sunIntensity, mAlpha);
      // Keep crisp 2048px shadow camera locked around player's neighborhood
      const snapX = Math.round(p.x * 4) / 4;
      const snapZ = Math.round(p.z * 4) / 4;
      sunRef.current.position.set(snapX + m.sunPos.x, m.sunPos.y, snapZ + m.sunPos.z);
      sunRef.current.target.position.set(snapX, 0.5, snapZ);
      sunRef.current.target.updateMatrixWorld();
    }

    // 2. Player Input & Smooth Inertia Physics
    const movementBlocked = modalOpenRef.current || dig || cast || mpLocked;
    if (mpLocked && h.path.length) h.path = [];
    const held = (a, b) => (movementBlocked ? 0 : Number(keys.has(a) || keys.has(b)));
    let sx = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft') + (movementBlocked ? 0 : h.stick.x);
    let sy = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp') + (movementBlocked ? 0 : h.stick.y);
    const rawMag = Math.hypot(sx, sy);
    if (rawMag > 1) {
      sx /= rawMag;
      sy /= rawMag;
    }
    const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const boosted = race
      ? raceBoostAt(RACE_GATES[race.nextGate - 1], p.x, p.z)
      : mpPlaying && craft.aboard && raceBoostAt(RACE_GATES[mpst.track.next - 1], p.x, p.z);
    const maxSpeed = craft.aboard ? boatSpeed * (boosted ? RACE_BOOST : 1) : isWading(p.x, p.z) ? 2.15 : sprinting ? 5.15 : 3.75;

    let wantDx = COS * sx + SIN * sy;
    let wantDz = -SIN * sx + COS * sy;
    let wantSpeed = Math.min(1, Math.hypot(sx, sy)) * maxSpeed;

    if (wantSpeed > 0.05) {
      h.path = [];
    } else if (h.path.length) {
      const next = h.path[0];
      const rx = next.x - p.x;
      const rz = next.z - p.z;
      const len = Math.hypot(rx, rz);
      if (len < 0.14) {
        h.path.shift();
      } else {
        wantDx = rx / len;
        wantDz = rz / len;
        // Gently ease down speed as explorer arrives at click target
        wantSpeed = h.path.length === 1 ? Math.min(maxSpeed, Math.max(1.2, len * 3.8)) : maxSpeed;
      }
    }

    const movingIntent = wantSpeed > 0.08;

    // Cancel emote immediately if player decides to walk or jump
    if ((movingIntent || h.jumpQueued) && es.active && es.active !== 'boop') {
      es.active = null;
      es.time = 0;
      onEmoteEnd?.();
    }

    // Handle Jump (Space)
    if (h.jumpQueued) {
      h.jumpQueued = false;
      if (ps.grounded && !craft.aboard && !movementBlocked) {
        ps.vy = 5.5;
        ps.grounded = false;
        ps.squash = -0.22; // Stretch upward on takeoff
        const wet = isWading(p.x, p.z);
        emitParticles(wet ? 'splash' : 'dust', p.x, Math.max(0, p.y) + 0.05, p.z, 5, 0.85, 0.5);
        if (wet) triggerRipple(p.x, p.z, t);
      }
    }

    // Smooth acceleration & deceleration
    const accel = movingIntent ? 13 : 11;
    const movementDt = race || mpPlaying ? Math.min(elapsed, 0.25) : dt;
    const vAlpha = 1 - Math.exp(-movementDt * accel);
    ps.vx = T.MathUtils.lerp(ps.vx, wantDx * wantSpeed, vAlpha);
    ps.vz = T.MathUtils.lerp(ps.vz, wantDz * wantSpeed, vAlpha);

    // Move with clean continuous sliding collision
    const oldX = p.x;
    const oldZ = p.z;
    const navigable = craft.aboard ? navigation.row : navigation.walk;
    const steps = Math.max(1, Math.ceil(movementDt / 0.05));
    for (let i = 0; i < steps; i++) {
      const stepX = ps.vx * movementDt / steps;
      const stepZ = ps.vz * movementDt / steps;
      if (navigable(p.x + stepX, p.z + stepZ)) {
        p.x += stepX;
        p.z += stepZ;
      } else if (stepX !== 0 && navigable(p.x + stepX, p.z)) {
        p.x += stepX;
        ps.vz *= 0.25;
      } else if (stepZ !== 0 && navigable(p.x, p.z + stepZ)) {
        p.z += stepZ;
        ps.vx *= 0.25;
      } else {
        ps.vx *= 0.2;
        ps.vz *= 0.2;
        if (h.path.length) h.path = [];
        break;
      }
    }

    const moved = Math.hypot(p.x - oldX, p.z - oldZ);
    const speed = moved / Math.max(movementDt, 0.0001);
    const speedNorm = craft.aboard ? 0 : Math.min(1.25, speed / 3.75);
    craft.rowing = craft.aboard && speed > 0.1;
    if (craft.aboard) {
      boat.set(p.x, waveHeight(p.x, p.z, t), p.z);
      if (!race && !mpPresent && !raceCancelled && !cast && !modalOpenRef.current && crossesRaceGate(RACE_START, oldX, oldZ, p.x, p.z)) startRace();
      // T26: chỉ cổng kế tiếp được tính; số cổng chỉ tăng; khai điểm khi qua cổng.
      if (mpPlaying && !mpst.closed && advanceRace(mpst.track, oldX, oldZ, p.x, p.z, mpElapsed, mpst.handicap)) {
        const gate = RACE_GATES[mpst.track.next - 1];
        playSound('chime');
        triggerRipple(gate.x, gate.z, t);
        mpst.sent = true;
        mp.onProgress?.(raceScore(mpst.track));
      }
      if (race) {
        const seconds = (nowMs - race.startedAt) / 1000;
        const remaining = Math.max(0, Math.ceil(RACE_SECONDS - seconds));
        const gate = RACE_GATES[race.nextGate];
        if (remaining === 0) {
          raceRef.current = null;
          onRaceChange?.({ stage: 'expired', passed: race.nextGate - 1 });
        } else {
          const crossed = crossesRaceGate(gate, oldX, oldZ, p.x, p.z);
          if (crossed) {
            playSound('chime');
            triggerRipple(gate.x, gate.z, t);
            race.nextGate++;
          }
          if (race.nextGate > RACE_GATE_COUNT) {
            raceRef.current = null;
            const result = onRaceFinish?.(seconds);
            if (result?.newSeal) playSound('seal');
            onRaceChange?.({ stage: 'finished', seconds, ...result });
          } else if (crossed || remaining !== race.remaining) {
            race.remaining = remaining;
            onRaceChange?.({ stage: 'racing', passed: race.nextGate - 1, remaining });
          }
        }
      }
      if (craft.rowing) {
        const before = Math.floor(craft.stroke / (Math.PI * 2));
        craft.stroke += moved * 3.1;
        if (Math.floor(craft.stroke / (Math.PI * 2)) > before) {
          triggerRipple(p.x, p.z + 0.62, t);
          emitParticles('splash', p.x, 0.08, p.z + 0.62, 4, 0.45, 0.85);
          playSound('splash');
        }
      }
    }

    // T26: hết giờ (finishing) hoặc trận rời khỏi trạng thái đua → dừng theo dõi, gửi điểm cuối nếu chưa gửi lần nào.
    if (mpst.track && !mpst.closed && mpst.placed && (mpStage === 'finishing' || !mpPresent)) {
      mpst.closed = true;
      if (!mpst.sent && mp) mp.onProgress?.(raceScore(mpst.track));
    }
    if (mpPlaying && !mpst.closed) {
      mpGateRef.current.nextGate = mpst.track.next;
      gateLightRef.current = mpGateRef.current;
    } else {
      gateLightRef.current = raceRef.current;
    }

    // Vertical Jump Gravity & Squash-Stretch Cushion
    if (!ps.grounded) {
      ps.vy -= 16.5 * dt;
      ps.jumpY += ps.vy * dt;
      if (ps.jumpY <= 0) {
        ps.jumpY = 0;
        ps.vy = 0;
        ps.grounded = true;
        ps.squash = 0.24; // Soft landing squash
        const wet = isWading(p.x, p.z);
        emitParticles(wet ? 'splash' : 'dust', p.x, Math.max(0, surface(p.x, p.z)) + 0.05, p.z, 6, 1.0, 0.55);
        if (wet) { triggerRipple(p.x, p.z, t); playSound('splash'); }
      }
    }
    ps.squash = T.MathUtils.lerp(ps.squash, 0, 1 - Math.exp(-dt * 12));

    // Smooth facing rotation + compute banking turnRate
    const prevFacing = ps.facing;
    if (dig && Math.hypot(dig.site.x - p.x, dig.site.z - p.z) > 0.05) {
      const targetYaw = Math.atan2(dig.site.x - p.x, dig.site.z - p.z);
      ps.facing = lerpAngle(ps.facing, targetYaw, 1 - Math.exp(-dt * 14));
    } else if (craft.aboard) {
      ps.facing = lerpAngle(ps.facing, Math.PI / 2, 1 - Math.exp(-dt * 10));
    } else if (speed > 0.14) {
      ps.idleTime = 0;
      const targetYaw = Math.atan2(p.x - oldX, p.z - oldZ);
      ps.facing = lerpAngle(ps.facing, targetYaw, 1 - Math.exp(-dt * 13));
      ps.stride += moved * 3.85;
      // Footstep dust puffs & water ripples on every half-stride peak
      const halfStep = Math.floor(ps.stride / Math.PI);
      if (halfStep !== ps.lastStepHalf && ps.grounded) {
        ps.lastStepHalf = halfStep;
        const wet = isWading(p.x, p.z);
        emitParticles(wet ? 'splash' : 'dust', p.x, Math.max(0, surface(p.x, p.z)) + 0.04, p.z, 2, 0.55, 0.45);
        playSound(wet ? 'splash' : isOnBridge(p.x, p.z) ? 'wood' : 'sand');
        if (wet) triggerRipple(p.x, p.z, t);
      }
    } else {
      ps.idleTime += dt;
    }

    const rawTurn = Math.atan2(Math.sin(ps.facing - prevFacing), Math.cos(ps.facing - prevFacing)) / Math.max(dt, 0.001);
    ps.turnRate = T.MathUtils.lerp(ps.turnRate, T.MathUtils.clamp(rawTurn, -6, 6), 1 - Math.exp(-dt * 10));

    // Advance active emote timer
    if (es.active) {
      es.time += dt;
      if (es.time >= es.duration) {
        es.active = null;
        es.time = 0;
        onEmoteEnd?.();
      }
    }

    // Apply explorer world transform (smooth spin during cheer!)
    const groundY = craft.aboard ? boat.y + 0.35 : surface(p.x, p.z);
    p.y = groundY + ps.jumpY;
    heroPosRef.current.copy(p);
    let displayYaw = ps.facing;
    if (es.active === 'cheer') {
      const spinT = Math.min(1, es.time / 0.85);
      const easeOut = 1 - Math.pow(1 - spinT, 3);
      displayYaw = es.baseFacing + easeOut * Math.PI * 2;
      if (es.time > 0.1 && es.lastBurst < 0) {
        es.lastBurst = 1;
        emitParticles('spark', p.x, p.y + 1.1, p.z, 12, 1.4, 1.6);
      }
    }
    heroGroup.current.rotation.y = displayYaw;

    // 3. Expressive Procedural Animation for Explorer Rig
    const digBend = dig ? Math.sin(Math.PI * T.MathUtils.clamp((t - dig.start) / 0.88, 0, 1)) : 0;
    const sitTarget = craft.aboard || es.active === 'sit' ? 1 : digBend * 0.30;
    ps.sitBlend = T.MathUtils.lerp(ps.sitBlend, sitTarget, 1 - Math.exp(-dt * 8));

    const strideSin = Math.sin(ps.stride) * Math.min(1, speedNorm);
    const strideCos = Math.cos(ps.stride) * Math.min(1, speedNorm);
    const breath = Math.sin(t * 2.4);

    // Eye blinking every ~3.5s
    ps.blinkTimer -= dt;
    if (ps.blinkTimer <= 0) ps.blinkTimer = 2.8 + Math.random() * 2.6;
    const heroBlink = ps.blinkTimer < 0.13 ? 0.08 : 1;

    // Idle curious head look-around
    ps.lookTimer -= dt;
    if (ps.lookTimer <= 0) {
      ps.lookTimer = 2.0 + Math.random() * 2.5;
      ps.lookTargetYaw = (Math.random() - 0.5) * 0.55;
    }

    if (hr.hips) {
      const bounce = ps.grounded ? Math.abs(strideSin) * 0.068 * Math.min(1, speedNorm) : 0;
      const waveHop = es.active === 'wave' ? Math.max(0, Math.sin(es.time * Math.PI * 2.5)) * 0.12 * Math.max(0, 1 - es.time / 1.2) : 0;
      hr.hips.position.y = bounce + waveHop - ps.sitBlend * 0.34;
      const sxScale = 1 + ps.squash * 0.18;
      const syScale = 1 - ps.squash * 0.22;
      hr.hips.scale.set(sxScale, syScale, sxScale);
      // Natural banking lean into curved turns!
      hr.hips.rotation.z = T.MathUtils.lerp(hr.hips.rotation.z, -ps.turnRate * 0.036 * Math.min(1, speedNorm), 1 - Math.exp(-dt * 12));
    }

    if (hr.torso) {
      const runLean = speedNorm * 0.14;
      const petLean = es.active === 'pet' ? 0.16 * Math.sin(Math.min(1, es.time * 2.5) * Math.PI * 0.5) : 0;
      hr.torso.rotation.x = T.MathUtils.lerp(hr.torso.rotation.x, runLean + petLean + digBend * 0.71 - ps.sitBlend * 0.08, 1 - Math.exp(-dt * 10));
      hr.torso.rotation.y = strideCos * 0.12;
      hr.torso.scale.y = 1 + breath * 0.018;
    }

    if (hr.legL && hr.legR) {
      if (ps.sitBlend > 0.05) {
        const kick = dig ? 0 : Math.sin(t * 2.4) * 0.12 * ps.sitBlend;
        const bend = -1.25 * ps.sitBlend;
        hr.legL.rotation.x = T.MathUtils.lerp(hr.legL.rotation.x, bend + kick, 1 - Math.exp(-dt * 10));
        hr.legR.rotation.x = T.MathUtils.lerp(hr.legR.rotation.x, bend - kick, 1 - Math.exp(-dt * 10));
      } else if (!ps.grounded) {
        hr.legL.rotation.x = T.MathUtils.lerp(hr.legL.rotation.x, 0.38, 1 - Math.exp(-dt * 12));
        hr.legR.rotation.x = T.MathUtils.lerp(hr.legR.rotation.x, -0.42, 1 - Math.exp(-dt * 12));
      } else {
        hr.legL.rotation.x = T.MathUtils.lerp(hr.legL.rotation.x, strideSin * 0.62, 1 - Math.exp(-dt * 16));
        hr.legR.rotation.x = T.MathUtils.lerp(hr.legR.rotation.x, -strideSin * 0.62, 1 - Math.exp(-dt * 16));
      }
      if (hr.panelFront && hr.panelBack) {
        const { x: left } = hr.legL.rotation;
        const { x: right } = hr.legR.rotation;
        hr.panelFront.rotation.x = Math.min(0, left, right) * 0.76;
        hr.panelBack.rotation.x = Math.max(0, left, right) * 0.68 + speedNorm * 0.065;
      }
    }

    if (hr.armL && hr.armR) {
      let lx = -strideSin * 0.56;
      let lz = -0.1 - speedNorm * 0.06;
      let rx = strideSin * 0.56;
      let rz = 0.1 + speedNorm * 0.06;

      if (!ps.grounded) {
        lx = -0.45;
        rx = -0.45;
        lz = -0.55;
        rz = 0.55;
      }
      if (digBend > 0) {
        lx = -0.75 * digBend;
        rx = -1.25 * digBend;
        lz = -0.16;
        rz = 0.19;
      } else if (es.active === 'wave') {
        rx = -2.45;
        rz = 0.48 + Math.sin(es.time * 12.5) * 0.38;
        lx = 0.12;
        lz = -0.22;
      } else if (es.active === 'pet') {
        lx = -1.25 + Math.sin(es.time * 7) * 0.14;
        rx = -1.25 - Math.sin(es.time * 7) * 0.14;
        lz = 0.18;
        rz = -0.18;
      } else if (es.active === 'cheer') {
        lx = -2.1;
        rx = -2.1;
        lz = -0.58;
        rz = 0.58;
      } else if (ps.sitBlend > 0.05) {
        const pull = craft.rowing ? 0.42 * Math.sin(craft.stroke) : 0;
        lx = T.MathUtils.lerp(lx, -0.55 + pull, ps.sitBlend);
        rx = T.MathUtils.lerp(rx, -0.55 + pull, ps.sitBlend);
        lz = T.MathUtils.lerp(lz, -0.14, ps.sitBlend);
        rz = T.MathUtils.lerp(rz, 0.14, ps.sitBlend);
      }

      const armA = 1 - Math.exp(-dt * 14);
      hr.armL.rotation.x = T.MathUtils.lerp(hr.armL.rotation.x, lx, armA);
      hr.armL.rotation.z = T.MathUtils.lerp(hr.armL.rotation.z, lz, armA);
      hr.armR.rotation.x = T.MathUtils.lerp(hr.armR.rotation.x, rx, armA);
      hr.armR.rotation.z = T.MathUtils.lerp(hr.armR.rotation.z, rz, armA);
    }

    if (hr.head) {
      let targetHeadYaw = ps.idleTime > 1.2 ? ps.lookTargetYaw : 0;
      let targetHeadPitch = breath * 0.025;
      let targetHeadRoll = 0;

      if (es.active === 'wave') {
        targetHeadRoll = 0.16 * Math.sin(es.time * 5.5);
        targetHeadPitch = -0.08;
      } else if (es.active === 'pet') {
        targetHeadPitch = 0.12;
        targetHeadRoll = 0.1 * Math.sin(es.time * 4.5);
      } else if (es.active === 'sit') {
        targetHeadYaw = 0.25 * Math.sin(t * 0.55);
        targetHeadPitch = 0.05 + 0.04 * Math.sin(t * 1.1);
      }

      const ha = 1 - Math.exp(-dt * 8);
      hr.head.rotation.y = T.MathUtils.lerp(hr.head.rotation.y, targetHeadYaw, ha);
      hr.head.rotation.x = T.MathUtils.lerp(hr.head.rotation.x, targetHeadPitch, ha);
      hr.head.rotation.z = T.MathUtils.lerp(hr.head.rotation.z, targetHeadRoll, ha);
    }

    if (hr.eyes) {
      hr.eyes.scale.y = es.active === 'sit' && Math.sin(t * 0.7) > 0.7 ? 0.2 : heroBlink;
    }

    if (hr.hat) {
      // Secondary spring bounce & breeze tilt on the Nón Lá
      hr.hat.position.y = 0.44 + Math.abs(strideSin) * 0.022 + (ps.grounded ? 0 : 0.03);
      hr.hat.rotation.x = 0.08 - speedNorm * 0.06 + Math.sin(t * 2.1) * 0.015;
    }

    if (hr.scarfTail) {
      // Flowing scarf flutters behind movement & river breeze
      hr.scarfTail.rotation.x = 0.18 + speedNorm * 0.62 + 0.14 * Math.sin(t * (3.5 + speedNorm * 5));
      hr.scarfTail.rotation.z = -ps.turnRate * 0.09 + 0.09 * Math.cos(t * 2.8);
    }

    if (hr.lanternPivot) {
      hr.lanternPivot.rotation.x = -strideSin * 0.28 + 0.05 * Math.sin(t * 2.2);
      hr.lanternPivot.rotation.z = ps.turnRate * 0.06 + 0.06 * Math.cos(t * 1.8);
      hr.lanternPivot.getWorldPosition(lanternPosRef.current);
    }
    const lanternMat = hr.shopLanternMat || hr.lanternMat;
    if (lanternMat) {
      lanternMat.emissiveIntensity = 0.2 + m.nightFactor * 1.9;
    }
    if (hr.lanternLight) {
      hr.lanternLight.intensity = m.nightFactor * 4.8;
    }

    // 4. Lively Autonomous Pink Dragon ("Rồng Hồng") Flight AI & Articulation
    const heroFwdX = Math.sin(ps.facing);
    const heroFwdZ = Math.cos(ps.facing);
    const heroRightX = Math.cos(ps.facing);
    const heroRightZ = -Math.sin(ps.facing);

    let excited = 0;
    let lookAtHero = false;
    let radarSite = null;
    let radarDistance = radarRange;
    if (!modalOpenRef.current && !dig && !es.active) {
      for (const site of TREASURE_SITES) {
        if ((!mistUnlocked && site.region === 'dao-suong-mu') || progress.treasuresFound[site.id]
          || !treasureIsUnlocked(site, progress)) continue;
        const distance = Math.hypot(site.x - p.x, site.y - p.y, site.z - p.z);
        if (distance >= radarDistance) continue;
        radarSite = site;
        radarDistance = distance;
      }
    }
    const warmth = 1 - radarDistance / radarRange;
    const signal = radar.current;
    if (radarSite && (!signal.site || t - signal.lastPing >= T.MathUtils.lerp(1.42, 0.25, warmth))) {
      signal.lastPing = t;
      playSound('radar', warmth);
    }
    signal.site = radarSite;

    if (radarSite) {
      excited = 0.33 + warmth * 0.49;
      const lead = Math.min(0.86, 3.4 / Math.max(0.1, radarDistance));
      dai.target.set(
        p.x + (radarSite.x - p.x) * lead,
        Math.max(p.y, radarSite.y) + 1.25 + Math.sin(t * 4.5) * 0.18,
        p.z + (radarSite.z - p.z) * lead
      );
    } else if (es.active === 'pet') {
      // Swoop right in front of the player at chest height & do a happy barrel-roll / nuzzle!
      excited = 1;
      lookAtHero = true;
      const nuzzle = Math.sin(es.time * 5.2) * 0.16;
      dai.target.set(
        p.x + heroFwdX * (1.15 + nuzzle) + heroRightX * Math.sin(es.time * 3.5) * 0.2,
        p.y + 1.18 + Math.sin(es.time * 6) * 0.12,
        p.z + heroFwdZ * (1.15 + nuzzle) + heroRightZ * Math.sin(es.time * 3.5) * 0.2
      );
      if (Math.floor(es.time * 3.2) !== es.lastBurst) {
        es.lastBurst = Math.floor(es.time * 3.2);
        emitParticles('heart', dai.pos.x, dai.pos.y + 0.4, dai.pos.z, 3, 0.85, 1.0);
      }
    } else if (es.active === 'wave') {
      // Swoop forward-right, face the player & bob cheerfully
      excited = 0.85;
      lookAtHero = true;
      dai.target.set(
        p.x + heroFwdX * 1.35 + heroRightX * 0.85,
        p.y + 1.55 + Math.sin(es.time * 7.5) * 0.18,
        p.z + heroFwdZ * 1.35 + heroRightZ * 0.85
      );
      if (es.time > 0.25 && es.lastBurst < 0) {
        es.lastBurst = 1;
        emitParticles('spark', dai.pos.x, dai.pos.y + 0.3, dai.pos.z, 7, 1.0, 1.1);
      }
    } else if (es.active === 'cheer') {
      // Joyful celebratory spiral orbit climbing upward around the explorer!
      excited = 1;
      dai.spiralAngle += dt * 5.8;
      const r = 1.45;
      dai.target.set(
        p.x + Math.cos(dai.spiralAngle) * r,
        p.y + 1.5 + Math.sin(Math.min(1, es.time / 2.2) * Math.PI) * 1.15,
        p.z + Math.sin(dai.spiralAngle) * r
      );
      if (Math.floor(es.time * 6) !== es.lastBurst) {
        es.lastBurst = Math.floor(es.time * 6);
        emitParticles('spark', dai.pos.x, dai.pos.y, dai.pos.z, 2, 0.6, 0.5);
      }
    } else if (es.active === 'sit') {
      // Calmly nestle/hover right beside the seated explorer
      lookAtHero = true;
      dai.target.set(
        p.x + heroRightX * 1.05 + heroFwdX * 0.35,
        p.y + 0.82 + Math.sin(t * 2.0) * 0.07,
        p.z + heroRightZ * 1.05 + heroFwdZ * 0.35
      );
    } else if (ps.idleTime > 2.4) {
      // Curious gentle figure-8 hovering closer to check on the explorer!
      lookAtHero = true;
      const swayA = t * 0.85;
      dai.target.set(
        p.x + heroRightX * (1.35 + Math.sin(swayA) * 0.55) + heroFwdX * (0.55 + Math.cos(swayA * 2) * 0.35),
        p.y + 1.45 + Math.sin(t * 2.2) * 0.18,
        p.z + heroRightZ * (1.35 + Math.sin(swayA) * 0.55) + heroFwdZ * (0.55 + Math.cos(swayA * 2) * 0.35)
      );
    } else {
      // Free, lively figure-8 & swooping flight around the explorer ("bay qua bay lại"!)
      const loopT = t * 0.68 + dai.orbitSeed;
      const sideSweep = Math.sin(loopT) * 2.35; // Sweeps gracefully from left side to right side!
      const fwdLead = 0.65 * speedNorm + Math.cos(loopT * 2) * 1.15;
      const climbWave = 1.65 + 0.48 * Math.sin(loopT * 1.65) + 0.14 * Math.sin(t * 3.1);
      dai.target.set(
        p.x + heroRightX * sideSweep + heroFwdX * fwdLead,
        p.y + climbWave,
        p.z + heroRightZ * sideSweep + heroFwdZ * fwdLead
      );
    }

    // Spring-damped aerodynamic flight physics (smooth acceleration, graceful swoops!)
    const stiffness = excited > 0 ? 11.5 : 5.2;
    const damping = excited > 0 ? 4.8 : 3.2;
    const ax = (dai.target.x - dai.pos.x) * stiffness - dai.vel.x * damping;
    const ay = (dai.target.y - dai.pos.y) * stiffness - dai.vel.y * damping;
    const az = (dai.target.z - dai.pos.z) * stiffness - dai.vel.z * damping;
    dai.vel.x += ax * dt;
    dai.vel.y += ay * dt;
    dai.vel.z += az * dt;
    dai.pos.addScaledVector(dai.vel, dt);

    // Prevent dragon from dipping below water or ground
    const dragonGround = craft.aboard ? terrainHeight : surface;
    const floorHere = Math.max(0.45, dragonGround(dai.pos.x, dai.pos.z) + 0.55);
    if (dai.pos.y < floorHere) {
      dai.pos.y = floorHere;
      if (dai.vel.y < 0) dai.vel.y *= -0.3;
    }

    const dSpeedXZ = Math.hypot(dai.vel.x, dai.vel.z);
    const prevDragonYaw = dai.yaw;
    let targetDragonYaw = dai.yaw;
    if (radarSite && Math.hypot(radarSite.x - dai.pos.x, radarSite.z - dai.pos.z) > 0.14) {
      targetDragonYaw = Math.atan2(radarSite.x - dai.pos.x, radarSite.z - dai.pos.z);
    } else if (lookAtHero && dSpeedXZ < 1.2) {
      targetDragonYaw = Math.atan2(p.x - dai.pos.x, p.z - dai.pos.z);
    } else if (dSpeedXZ > 0.22) {
      targetDragonYaw = Math.atan2(dai.vel.x, dai.vel.z);
    }
    dai.yaw = lerpAngle(dai.yaw, targetDragonYaw, 1 - Math.exp(-dt * (excited > 0 ? 10 : 6.5)));

    const dTurn = Math.atan2(Math.sin(dai.yaw - prevDragonYaw), Math.cos(dai.yaw - prevDragonYaw)) / Math.max(dt, 0.001);
    dai.turnLag = T.MathUtils.lerp(dai.turnLag, T.MathUtils.clamp(dTurn, -7, 7), 1 - Math.exp(-dt * 8));

    // Banking into turns + joyful barrel-roll during 'pet' or 'boop'
    let rollTarget = -dai.turnLag * 0.095 * Math.min(1.2, dSpeedXZ * 0.55);
    if (es.active === 'pet' && es.time > 0.55 && es.time < 1.55) {
      const rt = (es.time - 0.55) / 1.0;
      rollTarget += rt * Math.PI * 2;
    }
    if (dai.boopSpin > 0.02) {
      const stepSpin = dai.boopSpin * (1 - Math.exp(-dt * 9));
      dai.boopSpin -= stepSpin;
      rollTarget += dai.boopSpin;
    }

    dai.bank = T.MathUtils.lerp(dai.bank, rollTarget, 1 - Math.exp(-dt * 10));
    dai.pitch = T.MathUtils.lerp(
      dai.pitch,
      T.MathUtils.clamp(-dai.vel.y * 0.14 + dSpeedXZ * 0.055, -0.4, 0.42),
      1 - Math.exp(-dt * 8)
    );

    if (dragonGroup.current) {
      dragonGroup.current.position.copy(dai.pos);
      dragonGroup.current.rotation.y = dai.yaw;
    }
    const ring = radarRingRef.current;
    if (ring) {
      ring.visible = Boolean(radarSite);
      if (radarSite) {
        const phase = Math.min(1, (t - signal.lastPing) / 0.55);
        ring.position.set(dai.pos.x, dai.pos.y + 0.18, dai.pos.z);
        ring.scale.setScalar(0.70 + phase * 0.62);
        ring.material.opacity = (0.49 + warmth * 0.29) * (1 - 0.64 * phase);
      }
    }

    // Flap-then-glide natural wing rhythm
    const flapSpeed = es.active === 'sit' ? 4.2 : 8.5 + excited * 5.2 + Math.max(0, dai.vel.y) * 2.5 + dSpeedXZ * 0.8;
    dai.wingPhase += dt * flapSpeed;
    const glideFactor = es.active === 'sit' ? 0.32 : 0.72 + 0.28 * Math.sin(t * 0.9);
    const wingFlap = Math.sin(dai.wingPhase) * 0.62 * glideFactor;
    const wingTipLag = Math.sin(dai.wingPhase - 0.85) * 0.42 * glideFactor;

    if (dr.body) {
      dr.body.rotation.z = dai.bank;
      dr.body.rotation.x = dai.pitch;
      const bodyBob = Math.sin(dai.wingPhase - 0.6) * 0.045;
      dr.body.position.y = bodyBob;
      const pulse = 1 + Math.sin(t * 3.0) * 0.024;
      dr.body.scale.set(pulse, 1 / Math.sqrt(pulse), pulse);
    }

    if (dr.wingL && dr.wingR) {
      dr.wingL.rotation.z = -0.18 + wingFlap;
      dr.wingR.rotation.z = 0.18 - wingFlap;
      dr.wingL.rotation.y = 0.25 + Math.cos(dai.wingPhase) * 0.16;
      dr.wingR.rotation.y = -0.25 - Math.cos(dai.wingPhase) * 0.16;
    }
    if (dr.wingTipL && dr.wingTipR) {
      dr.wingTipL.rotation.z = wingTipLag;
      dr.wingTipR.rotation.z = -wingTipLag;
    }

    // Dragon head tracking & blinking
    dai.blinkTimer -= dt;
    if (dai.blinkTimer <= 0) dai.blinkTimer = 2.4 + Math.random() * 2.8;
    const dragonBlink = dai.blinkTimer < 0.14 ? 0.08 : 1;

    if (dr.head) {
      const toHeroYaw = Math.atan2(p.x - dai.pos.x, p.z - dai.pos.z) - dai.yaw;
      const clampedYaw = T.MathUtils.clamp(Math.atan2(Math.sin(toHeroYaw), Math.cos(toHeroYaw)), -0.7, 0.7);
      const wantHeadYaw = !radarSite && (lookAtHero || ps.idleTime > 1.5) ? clampedYaw : -dai.turnLag * 0.06;
      const curiousTilt = es.active === 'pet' ? 0.22 * Math.sin(es.time * 6) : ps.idleTime > 2.4 ? 0.14 * Math.sin(t * 1.4) : 0;
      const nod = es.active === 'wave' ? 0.18 * Math.sin(es.time * 10) : -dai.pitch * 0.4;
      dr.head.rotation.y = T.MathUtils.lerp(dr.head.rotation.y, wantHeadYaw, 1 - Math.exp(-dt * 8));
      dr.head.rotation.z = T.MathUtils.lerp(dr.head.rotation.z, curiousTilt, 1 - Math.exp(-dt * 8));
      dr.head.rotation.x = T.MathUtils.lerp(dr.head.rotation.x, nod, 1 - Math.exp(-dt * 8));
    }
    if (dr.eyes) {
      dr.eyes.scale.y = es.active === 'sit' && Math.sin(t * 0.9) > 0.55 ? 0.18 : dragonBlink;
    }
    if (dr.earL && dr.earR) {
      const earFlutter = Math.sin(t * 5.2) * 0.09 + excited * Math.sin(t * 15) * 0.14;
      dr.earL.rotation.z = -0.32 + earFlutter;
      dr.earR.rotation.z = 0.32 - earFlutter;
    }
    if (dr.pawL && dr.pawR) {
      const pawWave = es.active === 'wave' || es.active === 'pet' ? Math.sin(t * 13) * 0.45 : Math.sin(dai.wingPhase) * 0.15;
      dr.pawL.rotation.x = -0.25 + pawWave;
      dr.pawR.rotation.x = -0.25 - pawWave;
    }
    if (dr.scarfEnd) {
      dr.scarfEnd.rotation.x = 0.35 + dSpeedXZ * 0.22 + Math.sin(t * 6.5) * 0.15;
    }

    // 6-segment sinuous undulating dragon tail!
    if (dr.tailSegs) {
      const waveSpeed = es.active === 'sit' ? 3.2 : 6.4 + dSpeedXZ * 1.2 + excited * 4.5;
      for (let i = 0; i < dr.tailSegs.length; i++) {
        const seg = dr.tailSegs[i];
        if (!seg) continue;
        const amp = 0.045 + i * 0.036;
        const wave = Math.sin(t * waveSpeed - i * 0.68);
        const vert = Math.cos(t * waveSpeed * 0.65 - i * 0.55);
        seg.position.x = wave * amp - dai.turnLag * 0.018 * i;
        seg.position.y = vert * (0.025 + i * 0.018) + 0.014 * i * i;
        seg.rotation.y = Math.cos(t * waveSpeed - i * 0.68) * (0.18 + i * 0.04);
      }
    }

    // 5. Smooth Follow Camera with Subtle Look-Ahead & Zoom
    zoomCurrent.current = T.MathUtils.lerp(zoomCurrent.current, zoomTarget.current, 1 - Math.exp(-dt * 8));
    targetFocus.set(p.x + ps.vx * 0.22, groundY + 0.78, p.z + ps.vz * 0.22);
    focus.lerp(targetFocus, 1 - Math.exp(-dt * 6.5));
    frameCamera();

    // 6. Animated Destination Ring Indicator
    const end = h.path.at(-1);
    if (markerOuter.current && markerInner.current) {
      markerOuter.current.visible = !!end;
      markerInner.current.visible = !!end;
      if (end) {
        const my = (craft.aboard ? 0.06 : surface(end.x, end.z)) + 0.045;
        const pulse = 1 + 0.14 * Math.sin(t * 6.5);
        markerOuter.current.position.set(end.x, my, end.z);
        markerOuter.current.scale.setScalar(pulse);
        markerInner.current.position.set(end.x, my + 0.005, end.z);
        markerInner.current.scale.setScalar(1 / pulse);
      }
    }

    // 7. Region Name Callback
    const { id: regionId, shortName } = regionMetaAt(p.x, p.z);
    const region = craft.aboard ? `Trên thuyền · ${shortName}` : shortName;
    if (region !== ps.previousRegion) {
      ps.previousRegion = region;
      onRegion({ id: regionId, label: region });
    }

    if (mapStateRef?.current) {
      const ms = mapStateRef.current;
      ms.x = p.x;
      ms.z = p.z;
      ms.facing = ps.facing;
      ms.boatX = boat.x;
      ms.boatZ = boat.z;
      ms.aboard = craft.aboard;
    }

    // 8. Debug Telemetry Sampling (zero work unless ?debug is active)
    if (debugEnabled && onDebugStatsRef.current) {
      const perf = debugPerfRef.current;
      const frameSec = Math.min(Math.max(elapsed, 0.0001), 0.5);
      perf.frames += 1;
      perf.elapsed += frameSec;
      if (perf.elapsed >= 0.25 || perf.forceReport) {
        const fps = perf.elapsed >= 0.08
          ? Math.round(perf.frames / perf.elapsed)
          : Math.round(perf.avgFps || (1 / frameSec));
        if (perf.elapsed >= 0.25) {
          perf.avgFps = perf.avgFps === 0 ? fps : perf.avgFps * 0.8 + fps * 0.2;
          perf.frames = 0;
          perf.elapsed = 0;
        }
        perf.forceReport = false;
        onDebugStatsRef.current({
          fps,
          avgFps: Math.round(perf.avgFps || fps),
          calls: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          x: p.x,
          y: p.y,
          z: p.z,
        });
      }
    }
  });

  return (
    <>
      <color ref={bgRef} attach="background" args={[initialMood.bg.getHex()]} />
      <fog ref={fogRef} attach="fog" args={[initialMood.fog.getHex(), 34, 78]} />

      <hemisphereLight ref={hemiRef} args={[initialMood.hemiSky.getHex(), initialMood.hemiGround.getHex(), initialMood.hemiIntensity]} />
      <directionalLight
        ref={sunRef}
        position={initialMood.sunPos}
        intensity={initialMood.sunIntensity}
        color={initialMood.sunColor.getHex()}
        castShadow={!low}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.00035}
        shadow-normalBias={0.028}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={2}
        shadow-camera-far={60}
      />
      {/* Soft opposite sky rim light to sculpt low-poly silhouettes */}
      <directionalLight ref={rimRef} position={[16, 10, -14]} intensity={initialMood.rimIntensity} color={initialMood.rimColor.getHex()} />

      <Archipelago terrainRef={terrainRef} bridgeRef={bridgeRef} placedSeals={progress.placedSeals} shrineReady={shrineReady} low={low} />
      <Harbor moodRef={moodRef} />
      <Water moodRef={moodRef} lanternPosRef={lanternPosRef} boatPosRef={boatPosRef} ripplesRef={ripplesRef} />
      <LivingWorld
        moodRef={moodRef} boatPosRef={boatPosRef} skiff={skiff} vfxQueueRef={vfxQueueRef}
        mistUnlocked={mistUnlocked} festivalActive={festivalActive} festivalStartedAt={festivalStartedAt} low={low}
      />
      <StoryKeepers
        progress={progress}
        moodRef={moodRef}
        onOpenPress={onOpenPress}
      />
      <NpcManager
        npcs={activeNpcs}
        heroPosRef={heroPosRef}
        progress={progress}
        onSelectNpc={onSelectNpc || onSelectChapter}
      />
      <MemoryInk night={mood === 'night'} moodRef={moodRef} lanternPosRef={lanternPosRef} onReveal={onReveal} />
      <Treasures progress={progress} night={mood === 'night'} lanternPosRef={lanternPosRef} digRef={digRef} mistUnlocked={mistUnlocked} />
      <Puzzles progress={progress} activityRef={puzzleActivity} night={mood === 'night'} stairsRef={stairsRef} />
      <BoatRace raceRef={gateLightRef} />
      {/* T32 · người chơi khác (≤ 3 draw call, chỉ khi có phòng hoặc ?debug&bots) */}
      {remote && <RemotePlayers {...remote} />}
      <CoopSites coopRef={coopRef} />
      <mesh ref={floatRef} visible={false} name="Phao câu">
        <capsuleGeometry args={[0.09, 0.11, 4, 10]} />
        <meshStandardMaterial color="#8e191b" emissive="#8e191b" emissiveIntensity={0.38} roughness={0.56} />
      </mesh>

      <group ref={heroGroup} name="Nhà khám phá" position={initialHeroPos} rotation-y={SPAWN.facing}>
        <Explorer look={look} rig={heroRig} equipment={equipment} bubble={heroBubble} />
      </group>

      <group ref={dragonGroup} name="Rồng Hồng" position={initialDragonPos}>
        <LittleDragon rig={dragonRig} equipment={equipment} bubble={dragonBubble} onBoop={handleDragonBoop} />
      </group>
      <mesh ref={radarRingRef} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.71, 0.81, 36]} />
        <meshBasicMaterial color="#e9a4a6" transparent depthWrite={false} side={T.DoubleSide} forceSinglePass />
      </mesh>

      {/* Animated pulsing click-to-move destination marker */}
      <mesh ref={markerOuter} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.2, 0.26, 32]} />
        <meshBasicMaterial color="#faf7f0" transparent opacity={0.88} />
      </mesh>
      <mesh ref={markerInner} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.07, 0.12, 24]} />
        <meshBasicMaterial color="#9c7a3c" transparent opacity={0.92} />
      </mesh>
    </>
  );
}
