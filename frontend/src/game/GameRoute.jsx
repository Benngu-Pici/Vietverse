import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import { PCFSoftShadowMap } from 'three';
import { Joystick, useHelm } from './controls/input';
import { useHarborSound } from './audio/useHarborSound';
import {
  canAccessMistIsland, CHAPTERS, CHAPTER_BY_ID, countHeritageSeals, HERITAGE_SEALS, mistProgressText, MIST_SHRINE_SEAL,
} from './content/chapters';
import { MAP_FRAGMENTS, TREASURES, TREASURE_BY_ID } from './content/treasures';
import { FISH, countFishingHauls } from './content/fishing';
import { RACE_GATES, RACE_REWARD, RACE_SECONDS } from './content/boatRace';
import { DECK_CARDS, getCardById } from './content/cardCatalog';
import { getDefaultNpcs, subscribeHarborNpcs } from './content/npcRegistry';
import { earnedBadges } from './content/badges';
import { dailyState, localDay } from './content/dailyErrands';
import { demoStep } from './content/demoScript';
import { useHarborProgress } from './progress/useHarborProgress';
import DebugOverlay, { parseDebugQuery } from './ui/DebugOverlay';
import MinimapHud from './ui/MinimapHud';
import FishingBar, { FishingJournal } from './ui/FishingBar';
import OnboardingCoach from './ui/OnboardingCoach';
import JournalModal from './ui/JournalModal';
import HudMenu from './ui/HudMenu';
import LoadingScreen from './ui/LoadingScreen';
import { BottomControlCenter, TopRightCommandCenter } from './ui/ControlCenterHud';
import { ONBOARDING_STEPS } from './content/onboarding';
import { nextGoal } from './content/questGuide';
import { SHOP_ITEM_BY_ID } from './content/shopItems';
import { bridgeAt, regionMetaAt, SKIFF_START_V2, SPAWN_V2, TELEPORT_SPOTS_V2 } from './world/terrain';
import { usePlayerLook } from './actors/usePlayerLook';
// Online (T29/T20): hook nhỏ import tĩnh; transport + firebaseStore chỉ nạp động bên trong useOnline.
import { useOnline } from '../online/hooks/useOnline';
// T32: phòng khám phá + người chơi khác (logic thuần nhỏ; firebase vẫn chỉ nạp động trong useOnline).
import { roomNow, useRoom } from '../online/hooks/useRoom';
import { parseBotsQuery } from '../online/logic/bots';
// T23/T33/T24: đội + hợp tác (logic thuần & hook nhỏ, không kéo firebase vào chunk).
import { useTeam } from '../online/hooks/useTeam';
import { teammateDots, teammateRooms } from '../online/logic/teams';
import {
  COOP_BY_ID,
  COOP_CHALLENGES,
  COOP_RESULT_COOLDOWN_MS,
  COOP_REWARD,
  coopLitMask,
  dayKey,
  evaluateCoop,
} from '../online/logic/coop';
import RemoteLabels, { createLabelSlots } from './ui/RemoteLabels';
// T25/T26: khung minigame (hook + logic thuần nhỏ) và HUD đua nhiều người (DOM nhỏ). Firebase vẫn chỉ nạp động.
import { useMatch } from '../online/hooks/useMatch';
import { gridSlot, parseMpRaceQuery } from '../online/logic/raceMatch';
import RaceMatchHud from '../components/online/RaceMatchHud.jsx';
// Sảnh Hội Làng: hàm thuần nhỏ để tách người ở sảnh khỏi cảnh đảo (minimap, người chơi khác).
import { isInLobby } from './folk/folkGames.js';
import './game.css';
import './ui/control-center.css';

const FriendsPanel = React.lazy(() => import('../components/online/FriendsPanel.jsx'));
const ChatPanel = React.lazy(() => import('../components/online/ChatPanel.jsx'));
const TeamPanel = React.lazy(() => import('../components/online/TeamPanel.jsx'));
const MatchLobby = React.lazy(() => import('../components/online/MatchLobby.jsx'));
const Voyage = React.lazy(() => import('./world/Voyage.jsx'));
const ChallengeModal = React.lazy(() => import('./ui/ChallengeModal.jsx'));
const StampRitualModal = React.lazy(() => import('./ui/StampRitualModal.jsx'));
const SealStationModal = React.lazy(() => import('./ui/StampRitualModal.jsx').then(({ SealStationModal }) => ({ default: SealStationModal })));
const AtlasDeckModal = React.lazy(() => import('./ui/AtlasDeckModal.jsx'));
const TreasureMapModal = React.lazy(() => import('./ui/TreasureMapModal.jsx'));
const ShopModal = React.lazy(() => import('./ui/ShopModal.jsx'));
const PassportModal = React.lazy(() => import('./ui/PassportModal.jsx'));
const WorldMapModal = React.lazy(() => import('./ui/WorldMapModal.jsx'));
const SettingsModal = React.lazy(() => import('./ui/SettingsModal.jsx'));
// Sảnh Hội Làng: cảnh riêng (Canvas riêng) với 4 trò chơi dân gian; chỉ nạp khi mở.
const FolkHall = React.lazy(() => import('./folk/FolkHall.jsx'));
const DEBUG_RACE_ME = 'debug-me';
const debugNow = () => Date.now();
const QUALITY_KEY = 'vietverse.harbor.quality';
const KEYHINTS_KEY = 'vietverse.harbor.keyhints';

function readKeyHints() {
  try {
    return localStorage.getItem(KEYHINTS_KEY) !== 'off';
  } catch {
    return true;
  }
}

function readQuality() {
  try {
    const value = localStorage.getItem(QUALITY_KEY);
    return value === 'high' || value === 'low' ? value : 'auto';
  } catch {
    return 'auto';
  }
}

function SceneLoading({ sceneReady }) {
  const { active, loaded, total } = useProgress();
  const loadedScene = useRef(false);
  useEffect(() => {
    if (total && !active && loaded >= total) loadedScene.current = true;
  }, [active, loaded, total]);
  if (!sceneReady) return <LoadingScreen />;
  return active && !loadedScene.current ? <LoadingScreen loaded={loaded} total={total} /> : null;
}

const TEAM_DOTS_MS = 250;
// Người đang chèo thuyền ở góc biển gần tọa độ sảnh vẫn thuộc cảnh đảo.
const notInLobby = (x, z, aboard) => aboard || !isInLobby(x, z);
const COOP_CLAIM_TTL_MS = 600000; // rules: result/at > now - 600000
const COOP_RECONCILE_DAYS = 7;

/**
 * T24 · điều phối thử thách hợp tác cho phòng hiện tại: watch → evaluateCoop → commitResult → claim → grantOnlineReward.
 * Trạng thái liên tục nằm trong ref (coopRef đọc bởi CoopSites/Voyage); React chỉ nhận dòng HUD khi đổi chữ.
 */
function useCoopChallenges({ online, uid, roomId, teamId, rosterRef, coopRef, grantOnlineReward, play, pushNotice }) {
  const [hud, setHud] = useState(null);
  const live = useRef({ watched: {}, handled: new Set(), committing: new Set(), hudText: null });

  useEffect(() => {
    const L = live.current;
    L.watched = {};
    coopRef.current.litMask = 0;
    coopRef.current.chestOpen = false;
    if (!online?.coop || !uid || !roomId) return undefined;
    let active = true;

    const evaluate = () => {
      if (!active) return;
      const now = online.store.now();
      const teamUids = teamId ? rosterRef.current.map((r) => r.uid) : [];
      const lit = {};
      let chestOpen = false;
      let hudText = null;
      for (const ch of COOP_CHALLENGES) {
        const w = L.watched[ch.id];
        if (!w) continue;
        const result = w.result;
        const resultAt = Number(result?.at) || 0;
        if (ch.id === 'coop-ruong-dong-tam' && result && resultAt >= now - COOP_RESULT_COOLDOWN_MS) chestOpen = true;
        if (!teamId) continue;
        const ev = evaluateCoop(ch, w.acts, { now, teamUids });
        lit[ch.id] = ev.litSites;
        const fresh = result && resultAt >= now - COOP_RESULT_COOLDOWN_MS;
        // Mình đã bấm và cửa sổ đang mở → đếm ngược trên HUD.
        const mine = w.acts?.[uid];
        if (!fresh && mine && Number(mine.at) >= now - ch.windowMs && ev.litSites.length < ch.sites.length) {
          const left = Math.max(0, Math.ceil((Number(mine.at) + ch.windowMs - now) / 1000));
          const unit = ch.id === 'coop-den-da' ? 'trụ' : 'người';
          hudText = `${ch.title} · Còn ${left} s · ${ev.litSites.length}/${ch.sites.length} ${unit}`;
        }
        const key = `${roomId}:${ch.id}`;
        if (ev.done && !fresh && ev.participants.includes(uid) && !L.committing.has(key)) {
          L.committing.add(key);
          online.coop.commitResult(roomId, ch, ev, teamId).catch(() => false).finally(() => { L.committing.delete(key); });
        }
        // Kết quả có mình (do ai ghi cũng được) → nhận thưởng một lần.
        const claimKey = `${roomId}:${ch.id}:${resultAt}`;
        if (result && result.participants?.[uid] && resultAt > now - COOP_CLAIM_TTL_MS && !L.handled.has(claimKey)) {
          L.handled.add(claimKey);
          play('puzzle-complete');
          online.coop.claim(roomId, ch).then((c) => {
            if (!active) return;
            if (c) grantOnlineReward(c.claimId, c.reward);
            else pushNotice(ch.title, 'Đội đã hoàn thành! Hôm nay bạn đã nhận thưởng thử thách này rồi.');
          }).catch(() => {});
        }
      }
      coopRef.current.litMask = coopLitMask(lit);
      coopRef.current.chestOpen = chestOpen;
      if (hudText !== L.hudText) {
        L.hudText = hudText;
        setHud(hudText);
      }
    };

    const offs = COOP_CHALLENGES.map((ch) => online.coop.watch(roomId, ch.id, (s) => {
      L.watched[ch.id] = s;
      evaluate();
    }));
    const timer = setInterval(evaluate, 500); // cửa sổ hết hạn theo thời gian
    return () => {
      active = false;
      clearInterval(timer);
      offs.forEach((off) => off());
      L.watched = {};
      if (L.hudText !== null) {
        L.hudText = null;
        setHud(null);
      }
    };
  }, [online, uid, roomId, teamId, rosterRef, coopRef, grantOnlineReward, play, pushNotice]);

  // Đối soát: biên nhận coop 7 ngày gần nhất chưa vào ví → cộng bù (grantOnlineReward tự chặn trùng).
  useEffect(() => {
    if (!online?.coop || !uid) return undefined;
    let active = true;
    online.coop.listClaims().then((ids) => {
      if (!active) return;
      const since = dayKey(online.store.now() - COOP_RECONCILE_DAYS * 86400000);
      for (const id of ids) {
        const [challengeId, day] = id.split('~');
        if (!COOP_BY_ID[challengeId] || !day || day < since) continue;
        grantOnlineReward(id, COOP_BY_ID[challengeId].reward || COOP_REWARD);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [online, uid, grantOnlineReward]);

  const activate = useCallback((challengeId, siteId) => {
    if (!online?.coop || !roomId || !teamId) return;
    online.coop.activate(roomId, challengeId, siteId).then(() => play('chime')).catch(() => {
      pushNotice('Chưa ghi được', 'Mất kết nối, thử lại sau nhé.');
    });
  }, [online, roomId, teamId, play, pushNotice]);

  return { hud, activate };
}

class CanvasBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="harbor-error">Chưa mở được cảnh 3D. Hãy bật tăng tốc đồ họa rồi tải lại trang.</div>
    ) : (
      this.props.children
    );
  }
}

const MOODS = [
  { id: 'day', label: 'Nắng sớm' },
  { id: 'dusk', label: 'Hoàng hôn' },
  { id: 'night', label: 'Đêm đèn lồng' },
];

function RaceHud({ race, best, onStart, onCancel, onClose }) {
  const gateCount = RACE_GATES.length - 1;
  const seal = getCardById(RACE_REWARD.seal);
  return (
    <section className="harbor-activity-panel harbor-race-panel" aria-label="Đường Đua Thuyền Hoa Đăng">
      <strong>Đua Thuyền Hoa Đăng</strong>
      {race.stage === 'ready' && (
        <>
          <p>Vượt {gateCount} cổng trong {RACE_SECONDS} giây. Chèo qua dải nước để tăng tốc.</p>
          {best !== null && <p>Kỷ lục cá nhân · {best.toFixed(2)} giây</p>}
          <button type="button" className="harbor-emote-btn is-active" onClick={onStart}>Bắt đầu đua <kbd>E</kbd></button>
        </>
      )}
      {race.stage === 'racing' && (
        <>
          <dl className="harbor-race-stats">
            <div><dt>Cổng</dt><dd aria-live="polite">{race.passed}/{gateCount}</dd></div>
            <div><dt>Còn lại</dt><dd>{race.remaining} giây</dd></div>
          </dl>
          <button type="button" className="harbor-emote-btn" onClick={onCancel}>Dừng đua</button>
        </>
      )}
      {race.stage === 'finished' && (
        <>
          <p>Tay Chèo Bến Vạn Sắc · {gateCount}/{gateCount} cổng · {race.seconds.toFixed(2)} giây · +{RACE_REWARD.coins} Xu</p>
          <p>{race.newBest ? 'Kỷ lục mới!' : `Kỷ lục cá nhân · ${best?.toFixed(2)} giây`}</p>
          {race.newSeal && <div className="harbor-race-seal"><img src={seal.thumb || seal.image} alt="" loading="lazy" decoding="async" /> Mảnh Ấn {seal.seal} · {seal.name}</div>}
          <button type="button" className="harbor-emote-btn" onClick={onClose}>Đóng kết quả</button>
        </>
      )}
      {(race.stage === 'expired' || race.stage === 'cancelled') && (
        <>
          <p>{race.stage === 'expired' ? `Hết giờ · ${race.passed}/${gateCount} cổng` : 'Đã dừng đua'}. Về cổng xuất phát để thử lại.</p>
          <button type="button" className="harbor-emote-btn" onClick={onClose}>Đóng</button>
        </>
      )}
    </section>
  );
}

const EMOTES = [
  { id: 'wave', key: '1', label: 'Vẫy chào' },
  { id: 'pet', key: '2', label: 'Nựng Rồng' },
  { id: 'cheer', key: '3', label: 'Xoay vui' },
  { id: 'sit', key: '4', label: 'Ngồi nghỉ' },
];

function EmoteIcon({ id }) {
  if (id === 'wave') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 11V6a2 2 0 0 0-4 0v4" />
        <path d="M14 10V4a2 2 0 0 0-4 0v6" />
        <path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
        <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2a8 8 0 0 1-7.4-5L3 13a2 2 0 0 1 3.4-2L8 13" />
      </svg>
    );
  }
  if (id === 'pet') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572" />
      </svg>
    );
  }
  if (id === 'cheer') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
        <path d="M5 19l1-2" />
        <path d="M19 19l-1-2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="6" r="2.2" />
      <path d="M9 12l2.5 2.5H16a2 2 0 0 1 2 2V20" />
      <path d="M7 11v5a2 2 0 0 0 2 2h5" />
    </svg>
  );
}

function MoodIcon({ mood }) {
  if (mood === 'day') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
      </svg>
    );
  }
  if (mood === 'dusk') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v4" />
        <path d="M5.6 9.6l2.1 2.1" />
        <path d="M18.4 9.6l-2.1 2.1" />
        <path d="M3 16h18" />
        <path d="M7 16a5 5 0 0 1 10 0" />
        <path d="M6 20h12" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  );
}

export default function GameRoute() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const demo = params.has('demo');
  const photoMode = import.meta.env.DEV && params.has('debug') ? params.get('photo') : null;
  const festivalPhoto = demo && ['festival', 'festival-metrics'].includes(photoMode);
  return <HarborGame key={photoMode || (demo ? 'demo' : 'voyage')} demo={demo} festivalPhoto={festivalPhoto} photoMode={photoMode} />;
}

function HarborGame({ demo, festivalPhoto, photoMode }) {
  const [sceneReady, setSceneReady] = useState(false);
  const [moodIdx, setMoodIdx] = useState(festivalPhoto || ['night', 'night-metrics'].includes(photoMode) ? 2 : 0);
  const [activeEmote, setActiveEmote] = useState(null);
  const [emoteCommand, setEmoteCommand] = useState(null);
  const [skiffAction, setSkiffAction] = useState('');
  const [nearAction, setNearAction] = useState(null);
  const [fieldAction, setFieldAction] = useState(null);
  const [dpr, setDpr] = useState([1, 1.75]);
  const [qualityChoice, setQualityChoice] = useState(readQuality);
  const [rubbing, setRubbing] = useState(null);

  // Stage 4 Gameplay Modals
  const [activeChapterId, setActiveChapterId] = useState(null);
  const [pressChapterId, setPressChapterId] = useState(null);
  const [sealStation, setSealStation] = useState(null);
  const [atlasTab, setAtlasTab] = useState(null); // null | 'deck' | 'atlas'
  const [treasureMapOpen, setTreasureMapOpen] = useState(false);
  const [fishingCast, setFishingCast] = useState(null);
  const [fishingJournalOpen, setFishingJournalOpen] = useState(false);
  const [journeyOpen, setJourneyOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [folkOpen, setFolkOpen] = useState(false);
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showKeyHints, setShowKeyHints] = useState(readKeyHints);
  const [pinnedGoal, setPinnedGoal] = useState(null);
  const [race, setRace] = useState(null);
  const [shopOpen, setShopOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [festivalStart, setFestivalStart] = useState(null);
  const [celebrateSeq, setCelebrateSeq] = useState(0);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [incomingCount, setIncomingCount] = useState(0);
  const [teamOpen, setTeamOpen] = useState(false);
  // T25 · panel Trò chơi (minigame nhiều người)
  const [matchOpen, setMatchOpen] = useState(false);

  // V2 Debug Telemetry & Fast Teleport (?debug & ?debug&tp=<region>)
  const location = useLocation();
  const debugQuery = useMemo(() => parseDebugQuery(location.search), [location.search]);
  const debugEnabled = debugQuery.debug;
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const photo = Boolean(photoMode && !photoMode.endsWith('-metrics'));
  const debugQuality = debugEnabled ? params.get('quality') : null;
  const qualityMode = debugQuality === 'low' || debugQuality === 'high' ? debugQuality : qualityChoice;
  const freshGuide = debugEnabled && params.has('fresh');
  const includeDebugNpcs = debugEnabled && !photo;
  const [npcs, setNpcs] = useState(() => getDefaultNpcs({ includeDebug: includeDebugNpcs, includeStories: true }));
  const [debugStats, setDebugStats] = useState(null);
  const mapSpawn = TELEPORT_SPOTS_V2.find(({ id }) => id === debugQuery.tp) ?? SPAWN_V2;
  const [{ label: region, id: audioRegion }, setRegion] = useState(() => {
    const { id, shortName } = regionMetaAt(mapSpawn.x, mapSpawn.z);
    return { id, label: shortName };
  });
  const mapStateRef = useRef({
    x: mapSpawn.x,
    z: mapSpawn.z,
    facing: mapSpawn.facing,
    boatX: SKIFF_START_V2.x,
    boatZ: SKIFF_START_V2.z,
    aboard: false,
  });

  useEffect(() => {
    return subscribeHarborNpcs(setNpcs, { includeDebug: includeDebugNpcs, includeStories: true });
  }, [includeDebugNpcs]);
  const [activeTp, setActiveTp] = useState(() => debugQuery.tp);
  const [teleportCommand, setTeleportCommand] = useState(() =>
    debugQuery.tp ? { id: debugQuery.tp, seq: 1 } : null
  );
  const lastUrlTpRef = useRef(debugQuery.tp);

  useEffect(() => {
    if (!debugEnabled) {
      setDebugStats(null);
      setActiveTp(null);
      lastUrlTpRef.current = null;
      return;
    }
    if (debugQuery.tp && debugQuery.tp !== lastUrlTpRef.current) {
      lastUrlTpRef.current = debugQuery.tp;
      setActiveTp(debugQuery.tp);
      setTeleportCommand({ id: debugQuery.tp, seq: Date.now() + Math.random() });
    }
  }, [debugEnabled, debugQuery.tp]);

  const handleTeleport = useCallback((id) => {
    lastUrlTpRef.current = id;
    setActiveTp(id);
    setTeleportCommand({ id, seq: Date.now() + Math.random() });
    try {
      const url = new URL(window.location.href);
      if (!url.searchParams.has('debug')) url.searchParams.set('debug', '');
      url.searchParams.set('tp', id);
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // Ignore history errors in restricted browser contexts
    }
  }, []);

  const currentMood = MOODS[moodIdx];
  const { enabled, toggle, volume, changeVolume, play, musicEnabled, toggleMusic, duckMusic } = useHarborSound(currentMood.id, audioRegion);
  const {
    progress,
    onboardingStep,
    guideEvent,
    recordCultureNote,
    resetDemo,
    userInfo,
    notice,
    printedCount,
    readyToPrintIds,
    recordRubbing,
    recordSolved,
    recordPrinted,
    recordTreasure,
    recordExpedition,
    placeHeritageSeal,
    claimShrineSeal,
    recordFishingCatch,
    recordRaceResult,
    shop,
    shopBalance,
    shopAction,
    spendHint,
    pushNotice,
    grantOnlineReward,
  } = useHarborProgress({ freshGuide, demo, festivalPhoto });
  const coach = !photo && (userInfo.wallet !== 'loading' || freshGuide) ? ONBOARDING_STEPS[onboardingStep] : null;
  const demoGuide = demo ? demoStep(progress) : null;
  const travelDemo = useCallback((id) => {
    setTeleportCommand({ id, seq: Date.now() + Math.random() });
  }, []);
  useEffect(() => {
    if (!coach || onboardingStep !== 0) return undefined;
    const timer = setInterval(() => {
      const { x, z, aboard } = mapStateRef.current;
      if (!aboard && bridgeAt(x, z, 0.2)?.bridge.id === 'south_arch') guideEvent('bridge');
    }, 200);
    return () => clearInterval(timer);
  }, [coach, guideEvent, onboardingStep]);
  // T29: hiện diện online. Chờ ví (players/{uid}) tải xong để có tên thật trước khi tạo hồ sơ công khai.
  const playerLook = usePlayerLook();
  const onlineLook = useMemo(() => ({
    ...playerLook,
    coat: SHOP_ITEM_BY_ID[shop.equipped?.coat]?.color || playerLook.coat,
  }), [playerLook, shop.equipped?.coat]);
  const onlineUid = userInfo.wallet === 'loading' ? null : userInfo.uid;
  const {
    online,
    status: onlineStatus,
    reason: onlineReason,
    enabled: onlineEnabled,
    setEnabled: setOnlineEnabled,
  } = useOnline({ uid: onlineUid, name: userInfo.name, look: onlineLook, playing: true });
  const onlineReady = onlineStatus === 'ready' && Boolean(online);

  // T23 · đội của mình (watchMine + hộp thư lời mời).
  const teamState = useTeam(onlineReady ? online : null);
  const { teamId, roster: teamRosterList, inbox: teamInbox, ready: teamReady } = teamState;
  const rosterRef = useRef(teamRosterList);
  rosterRef.current = teamRosterList;
  // Chờ biết đội (tối đa 2.5 s) rồi mới vào phòng để ưu tiên phòng của đồng đội (T33).
  const [teamWaitOver, setTeamWaitOver] = useState(false);
  useEffect(() => {
    setTeamWaitOver(false);
    if (!onlineReady) return undefined;
    const t = setTimeout(() => setTeamWaitOver(true), 2500);
    return () => clearTimeout(t);
  }, [onlineReady]);
  const preferRoomIds = useMemo(
    () => teammateRooms(teamRosterList, userInfo.uid),
    [teamRosterList, userInfo.uid]
  );

  // T32 · phòng khám phá & người chơi khác (+ bot giả lập ?debug&bots=N).
  const bots = useMemo(() => parseBotsQuery(location.search), [location.search]);
  const roomMe = useMemo(
    () => ({ name: userInfo.name, color: playerLook?.coat || 'blue' }),
    [userInfo.name, playerLook?.coat]
  );
  const room = useRoom(onlineReady ? online : null, {
    enabled: onlineReady && (teamReady || teamWaitOver),
    me: roomMe,
    mapStateRef,
    bots,
    botCenter: mapSpawn,
    preferRoomIds,
    teamId,
  });
  const remoteLabelsRef = useRef(null);
  if (remoteLabelsRef.current === null) remoteLabelsRef.current = createLabelSlots();
  const remoteActive = onlineReady || bots > 0;
  const { remoteRef: roomRemoteRef, tick: roomTick, applyBubbles } = room;
  const remote = useMemo(
    () => (remoteActive ? { remoteRef: roomRemoteRef, tick: roomTick, nowFn: roomNow, labelsRef: remoteLabelsRef, visibleAt: notInLobby } : null),
    [remoteActive, roomRemoteRef, roomTick]
  );
  // T31 → T32: bong bóng chat vùng 6 s gần nhất (uid → {text, at}).
  const recentBubblesRef = useRef({});
  const handleBubbles = useCallback((map) => {
    recentBubblesRef.current = map || {};
    applyBubbles(map);
  }, [applyBubbles]);
  const hostName = room.hostUid
    ? (room.hostUid === userInfo.uid ? 'bạn' : roomRemoteRef.current.get(room.hostUid)?.name || 'Nhà Khám Phá')
    : '—';

  useEffect(() => {
    setIncomingCount(0);
    if (!onlineReady) {
      setFriendsOpen(false);
      setTeamOpen(false);
      setMatchOpen(false);
      return undefined;
    }
    return online.friends.watch((s) => setIncomingCount(Object.keys(s.incoming).length));
  }, [online, onlineReady]);

  // T33 · chấm đồng đội cùng phòng cho minimap: tính lại mỗi 250 ms (ngoài vòng khung hình).
  const teammatesRef = useRef(null);
  // T24 · trạng thái hợp tác dùng chung cho Voyage (phím E) & CoopSites (vòng sáng, rương).
  const coopRef = useRef(null);
  if (coopRef.current === null) {
    coopRef.current = { teamActive: false, teamInRoom: 1, litMask: 0, chestOpen: false, onActivate: null };
  }
  useEffect(() => {
    const c = coopRef.current;
    teammatesRef.current = null;
    c.teamInRoom = 1;
    if (!teamId || !room.roomId) return undefined;
    let lastSig = '';
    const update = () => {
      const now = roomNow();
      const poses = {};
      for (const r of rosterRef.current) {
        const entry = roomRemoteRef.current.get(r.uid);
        if (!entry || entry.isBot) continue;
        const s = entry.buffer.sample(now);
        if (s && !isInLobby(s.x, s.z)) poses[r.uid] = { x: s.x, z: s.z };
      }
      const dots = teammateDots(rosterRef.current, poses, userInfo.uid);
      c.teamInRoom = 1 + dots.length; // đồng đội cùng phòng (gồm mình) cho coopAvailable
      // Chỉ thay mảng khi vị trí đổi ≥ 0.2 m (minimap vẽ lại khi tham chiếu đổi).
      const sig = dots.map((d) => `${d.uid}:${Math.round(d.x * 5)}:${Math.round(d.z * 5)}:${d.initial}`).join('|');
      if (sig !== lastSig) {
        lastSig = sig;
        teammatesRef.current = dots;
      }
    };
    update();
    const timer = setInterval(update, TEAM_DOTS_MS);
    return () => {
      clearInterval(timer);
      teammatesRef.current = null;
      c.teamInRoom = 1;
    };
  }, [teamId, room.roomId, roomRemoteRef, userInfo.uid]);

  const coop = useCoopChallenges({
    online: onlineReady ? online : null,
    uid: userInfo.uid,
    roomId: room.roomId,
    teamId,
    rosterRef,
    coopRef,
    grantOnlineReward,
    play,
    pushNotice,
  });
  coopRef.current.teamActive = Boolean(teamId && room.roomId);
  coopRef.current.onActivate = coop.activate;

  // T25 · khung minigame: hook ở GameRoute để trận chạy tiếp khi đóng panel.
  // Plugin quiz / duel (cần DECK_CARDS) chỉ nạp động khi đang có trận loại đó.
  const [quizPlugin, setQuizPlugin] = useState(null);
  const [duelPlugin, setDuelPlugin] = useState(null);
  const matchPlugins = useMemo(() => {
    if (!quizPlugin && !duelPlugin) return null;
    const out = {};
    if (quizPlugin) out.quiz = quizPlugin;
    if (duelPlugin) out.duel = duelPlugin;
    return out;
  }, [quizPlugin, duelPlugin]);
  const matchMe = useMemo(() => ({ uid: userInfo.uid, name: userInfo.name }), [userInfo.uid, userInfo.name]);
  const matchState = useMatch(onlineReady ? online : null, {
    roomId: room.roomId,
    me: matchMe,
    plugins: matchPlugins,
    grantOnlineReward,
  });
  const { match: curMatch, matchId: curMatchId, phase: matchPhase, actions: matchActions, nowFn: matchNowFn } = matchState;
  const curMatchType = curMatch?.type || null;
  useEffect(() => {
    if (quizPlugin || curMatchType !== 'quiz') return undefined;
    let active = true;
    import('../online/logic/quiz.js')
      .then((mod) => { if (active) setQuizPlugin(mod.createQuizPlugin(DECK_CARDS)); })
      .catch(() => {});
    return () => { active = false; };
  }, [quizPlugin, curMatchType]);
  useEffect(() => {
    if (duelPlugin || curMatchType !== 'duel') return undefined;
    let active = true;
    import('../online/logic/cardDuel.js')
      .then((mod) => { if (active) setDuelPlugin(mod.createDuelPlugin(DECK_CARDS)); })
      .catch(() => {});
    return () => { active = false; };
  }, [duelPlugin, curMatchType]);

  // T26 · đua thuyền nhiều người: dựng mpRace cho Voyage khi mình trong roster trận race đang chạy.
  const myUid = userInfo.uid;
  const raceSlotIndex = useMemo(() => {
    if (!curMatch || curMatch.type !== 'race' || !curMatch.roster?.[myUid]) return -1;
    const players = curMatch.players || {};
    const order = Object.keys(curMatch.roster).sort((a, b) => (
      (Number(players[a]?.j) || 0) - (Number(players[b]?.j) || 0) || (a < b ? -1 : a > b ? 1 : 0)
    ));
    return Math.min(7, order.indexOf(myUid));
  }, [curMatch, myUid]);
  const [mpLocal, setMpLocal] = useState(null); // điểm đua của mình (hiện HUD ngay, không chờ máy chủ)
  const submitMatchScore = matchActions.submitScore;
  const onMpProgress = useCallback((p) => {
    setMpLocal(p);
    submitMatchScore(p);
  }, [submitMatchScore]);
  const raceLive = raceSlotIndex >= 0 && (matchPhase === 'countdown' || matchPhase === 'playing' || matchPhase === 'finishing');
  const mpRaceReal = useMemo(() => (raceLive && matchNowFn ? {
    stage: matchPhase,
    startAt: curMatch.startAt,
    endAt: curMatch.endAt,
    nowFn: matchNowFn,
    slot: gridSlot(raceSlotIndex),
    onProgress: onMpProgress,
  } : null), [raceLive, matchPhase, curMatch?.startAt, curMatch?.endAt, matchNowFn, raceSlotIndex, onMpProgress]); // eslint-disable-line react-hooks/exhaustive-deps
  // ?debug&mprace: trận giả (không cần online) để QA kiểm dịch chuyển/khóa/tốc độ trên Chrome headless.
  const debugMpRace = debugEnabled && parseMpRaceQuery(location.search);
  const [debugRace, setDebugRace] = useState(null);
  useEffect(() => {
    setDebugRace(null);
    if (!debugMpRace) return undefined;
    const startAt = Date.now() + 5000;
    const base = {
      startAt,
      endAt: startAt + RACE_SECONDS * 1000,
      nowFn: debugNow,
      slot: gridSlot(0),
      onProgress: (p) => {
        console.info('[mprace]', p);
        setMpLocal(p);
      },
    };
    setDebugRace({ ...base, stage: 'countdown' });
    const t1 = setTimeout(() => setDebugRace({ ...base, stage: 'playing' }), 5000);
    const t2 = setTimeout(() => setDebugRace({ ...base, stage: 'finishing' }), 5000 + RACE_SECONDS * 1000);
    const t3 = setTimeout(() => setDebugRace(null), 5000 + RACE_SECONDS * 1000 + 6000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [debugMpRace]);
  const mpRace = mpRaceReal || debugRace;
  const mpRaceKey = mpRace ? mpRace.startAt : null;
  useEffect(() => { setMpLocal(null); }, [mpRaceKey]);
  const hudMatch = useMemo(() => {
    if (!mpRace) return null;
    const mine = mpLocal ? { s: mpLocal.score, t: mpLocal.time, d: mpLocal.done ? 1 : 0 } : null;
    if (mpRaceReal && curMatch) {
      const scores = { ...(curMatch.scores || {}) };
      if (mine && (!scores[myUid] || Number(scores[myUid].s) < mine.s)) scores[myUid] = mine;
      return { ...curMatch, scores };
    }
    return {
      type: 'race',
      startAt: mpRace.startAt,
      endAt: mpRace.endAt,
      roster: { [DEBUG_RACE_ME]: true },
      players: { [DEBUG_RACE_ME]: { n: 'Bạn' } },
      scores: mine ? { [DEBUG_RACE_ME]: mine } : {},
    };
  }, [mpRace, mpRaceReal, curMatch, mpLocal, myUid]);
  // Đếm ngược đua: đóng panel để nhìn đường đua (panel tính là modal sẽ khóa chèo); xong trận mở lại xem kết quả.
  const raceRealLive = Boolean(mpRaceReal);
  useEffect(() => {
    if (raceRealLive && matchPhase === 'countdown') setMatchOpen(false);
  }, [raceRealLive, matchPhase]);
  const shownResultRef = useRef(null);
  useEffect(() => {
    if (matchPhase !== 'result' || curMatchType !== 'race' || !curMatchId || shownResultRef.current === curMatchId) return;
    if (!curMatch?.roster?.[myUid]) return;
    shownResultRef.current = curMatchId;
    setMatchOpen(true);
  }, [matchPhase, curMatchType, curMatchId, curMatch, myUid]);

  const inviteToTeam = useCallback(async (uid) => {
    if (!online?.teams) return;
    try {
      if (!teamId) await online.teams.create(userInfo.name);
      await online.teams.invite(uid);
      pushNotice('Đã gửi lời mời vào đội', 'Lời mời có hạn 5 phút.');
    } catch (err) {
      const code = err?.message;
      const text = code === 'not_leader' ? 'Chỉ đội trưởng mời được người mới.'
        : code === 'full' ? 'Đội đã đủ 4 người.'
          : code === 'pending' ? 'Bạn đã mời người này, đang chờ trả lời.'
            : code === 'target_in_team' ? 'Người này đang ở đội khác.'
              : code === 'already_member' ? 'Người này đã ở trong đội.'
                : 'Chưa mời được, thử lại sau nhé.';
      pushNotice('Mời vào đội', text);
    }
  }, [online, teamId, userInfo.name, pushNotice]);

  const mistUnlocked = canAccessMistIsland(progress);
  const festivalActive = progress.placedSeals[MIST_SHRINE_SEAL] === true;
  const festivalStartedAt = festivalStart?.uid === userInfo.uid ? festivalStart.time : null;
  const foundSealCount = countHeritageSeals(progress.heritageSeals);
  const mistStatus = mistProgressText(progress);
  const fishCounts = useMemo(() => countFishingHauls(progress.fishingHauls), [progress.fishingHauls]);
  const fishSpecies = FISH.filter(({ id }) => fishCounts[id] > 0).length;
  const badges = useMemo(() => earnedBadges(progress), [progress]);
  const seenBadges = useRef(null);
  useEffect(() => {
    if (userInfo.wallet === 'loading') return;
    const previous = seenBadges.current;
    const ids = new Set(badges.map(({ id }) => id));
    if (previous?.uid === userInfo.uid) {
      for (const id of previous.ids) ids.add(id);
      const awarded = badges.filter(({ id }) => !previous.ids.has(id));
      if (awarded.length) {
        play('reward');
        pushNotice('Huy hiệu mới', awarded.map(({ name }) => name).join(' · '));
      }
    }
    seenBadges.current = { uid: userInfo.uid, ids };
  }, [badges, play, pushNotice, userInfo.uid, userInfo.wallet]);
  const handleFishingCatch = useCallback((loot) => {
    recordFishingCatch(loot.id);
    const extra = loot.fragment ? ' · Mảnh Dòng Nước và thư Gia Định đã vào sổ cá' : '';
    pushNotice(loot.name, `+${loot.coins} Xu${extra}`);
  }, [recordFishingCatch, pushNotice]);
  const treasureCount = TREASURES.filter(({ id }) => progress.treasuresFound[id]).length;
  const goal = useMemo(() => nextGoal(progress), [progress]);
  const handleTreasure = useCallback((id) => {
    const treasure = TREASURE_BY_ID[id];
    if (!treasure || !recordTreasure(id)) return;
    guideEvent('treasure');
    play('chest');
    if (treasure.seal && !progress.heritageSeals[treasure.seal]) play('seal');
    const reward = `+${treasure.coins} Xu · +${treasure.exp} EXP`;
    pushNotice(treasure.name, treasure.fragment ? `${reward} · Mảnh Bản Đồ Cổ` : reward);
  }, [play, progress.heritageSeals, recordTreasure, pushNotice, guideEvent]);
  const handleMapFragment = useCallback((id) => {
    const fragment = MAP_FRAGMENTS.find((item) => item.id === id);
    if (!fragment) return;
    recordExpedition({ mapFragments: { [id]: true } });
    pushNotice(fragment.name, 'Đã ghép vào Bản Đồ Kho Báu.');
  }, [recordExpedition, pushNotice]);

  const activeNpc = useMemo(
    () => (activeChapterId ? npcs.find((n) => n.id === activeChapterId) || null : null),
    [npcs, activeChapterId]
  );
  const activeChapter = activeChapterId
    ? CHAPTER_BY_ID[activeNpc?.chapterId || activeChapterId] || null
    : null;
  const activeProgressKey = activeChapter?.id || activeNpc?.id || activeChapterId;
  const modalOpen = Boolean(activeChapter || activeNpc || pressChapterId || sealStation || atlasTab || treasureMapOpen || fishingJournalOpen || shopOpen || passportOpen || friendsOpen || teamOpen || matchOpen || bagOpen || journeyOpen || folkOpen || worldMapOpen || settingsOpen);
  useEffect(() => { duckMusic(modalOpen); }, [duckMusic, modalOpen]);

  const changeQualityChoice = useCallback((value) => {
    setQualityChoice(value);
    try { localStorage.setItem(QUALITY_KEY, value); } catch { /* phiên hiện tại */ }
  }, []);

  const toggleKeyHints = useCallback(() => {
    setShowKeyHints((prev) => {
      const next = !prev;
      try { localStorage.setItem(KEYHINTS_KEY, next ? 'on' : 'off'); } catch { /* phiên hiện tại */ }
      return next;
    });
  }, []);

  const onReveal = useCallback(
    (id, text) => {
      if (text) {
        play('ink');
        recordRubbing(id);
      }
      setRubbing((current) => (text ? { id, text } : current?.id === id ? null : current));
    },
    [play, recordRubbing]
  );

  const triggerEmote = useCallback((type) => {
    setEmoteCommand({ type, seq: Date.now() + Math.random() });
    setActiveEmote((prev) => (type === 'sit' && prev === 'sit' ? null : type));
  }, []);

  const cycleMood = useCallback(() => {
    setMoodIdx((i) => (i + 1) % MOODS.length);
  }, []);

  const handleEmoteEnd = useCallback(() => {
    setActiveEmote(null);
  }, []);

  const openChapter = useCallback((id) => {
    setAtlasTab(null);
    setPressChapterId(null);
    setActiveChapterId(id);
  }, []);
  const speakToNpc = useCallback((id) => {
    guideEvent('npc');
    openChapter(id);
  }, [guideEvent, openChapter]);

  const openShop = useCallback(() => { setShopOpen(true); }, []);

  const openPress = useCallback(
    (explicitId) => {
      setActiveChapterId(null);
      setAtlasTab(null);
      setSealStation(null);
      const targetId =
        explicitId ||
        readyToPrintIds[0] ||
        CHAPTERS.find((c) => progress.printed[c.id])?.id;
      if (targetId) {
        setPressChapterId(targetId);
      } else {
        pushNotice(
          'Chưa có Bản Khắc Gỗ',
          'Hãy trò chuyện với An Nhiên, Hải An hoặc Minh Khang để hoàn thành thử thách rồi mang bản khắc về Xưởng In nhé!'
        );
      }
    },
    [readyToPrintIds, progress.printed, pushNotice]
  );

  const handleMistShrine = useCallback(() => {
    if (claimShrineSeal()) {
      play('seal');
      pushNotice('Mảnh Ấn 7 · Phố cổ Hội An', 'Mang ấn về Trống Đồng hoặc Xưởng In để Khai Ấn Hồi 4.');
    } else if (!mistUnlocked) {
      pushNotice('Miếu Cổ phủ sương', mistStatus);
    } else {
      pushNotice('Miếu Cổ Rồng Lạc Hồng', 'Bạn đã thỉnh Mảnh Ấn Hội An.');
    }
  }, [claimShrineSeal, mistStatus, mistUnlocked, play, pushNotice]);

  const handlePlaceSeal = useCallback((id) => {
    if (!placeHeritageSeal(id)) return;
    if (id === MIST_SHRINE_SEAL) {
      setFestivalStart({ uid: userInfo.uid, time: performance.now() });
      setMoodIdx(MOODS.length - 1);
      setSealStation(null);
      play('festival');
      pushNotice('Lễ Hội Hoa Đăng Toàn Quần Đảo', 'Hồi 4 đã khai ấn. Xem và tải Hộ chiếu từ thanh công cụ.');
    } else {
      play('stamp');
    }
  }, [placeHeritageSeal, play, pushNotice, userInfo.uid]);

  const handleMintComplete = useCallback(
    async (chapterId) => {
      const granted = await recordPrinted(chapterId);
      setCelebrateSeq((s) => s + 1);
      return granted;
    },
    [recordPrinted]
  );

  const callbacksRef = useRef({ onEmote: triggerEmote, onCycleMood: cycleMood });
  useEffect(() => {
    callbacksRef.current = {
      onEmote: (t) => {
        if (!modalOpen) triggerEmote(t);
      },
      onCycleMood: () => {
        if (!modalOpen) cycleMood();
      },
    };
  }, [triggerEmote, cycleMood, modalOpen]);

  const helm = useHelm(callbacksRef);

  // Sảnh Hội Làng: chỉ mở khi đang đi bộ, không trong đua/câu cá; đóng thì xóa phím đã xếp hàng để đảo không giật.
  const openFolkHall = useCallback(() => {
    if (mapStateRef.current.aboard) {
      pushNotice('Sảnh Hội Làng', 'Hãy lên bờ trước khi tới Sảnh Hội Làng.');
      return;
    }
    if (race || fishingCast) {
      pushNotice('Sảnh Hội Làng', 'Hoàn tất hoạt động đang làm rồi hẵng tới sảnh nhé.');
      return;
    }
    if (mpRace || curMatchId) {
      pushNotice('Sảnh Hội Làng', 'Bạn đang ở trong một trận. Hãy chơi xong hoặc rời trận rồi hẵng tới sảnh.');
      return;
    }
    setBagOpen(false);
    setFolkOpen(true);
  }, [curMatchId, fishingCast, mpRace, pushNotice, race]);
  const closeFolkHall = useCallback(() => {
    const h = helm.current;
    h.keys.clear();
    h.path = [];
    h.stick = { x: 0, y: 0 };
    h.jumpQueued = false;
    h.useQueued = false;
    h.fieldQueued = null;
    setFolkOpen(false);
  }, [helm]);

  useEffect(() => {
    const prev = document.title;
    document.title = 'Bến Vạn Sắc · Vietverse';
    return () => {
      document.title = prev;
    };
  }, []);

  // Global Game Hotkeys:
  // - Esc: cancels fishing or closes any open modal; when in gameplay with no modal open, toggles Settings!
  // - Tab: toggles Sổ Hành Trình (Journey Book) cleanly
  // - M: toggles Google Maps-style Interactive World Map
  useEffect(() => {
    const onKey = (e) => {
      if (folkOpen) return;
      const tag = e.target?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable;

      if (e.key === 'Escape') {
        if (e.defaultPrevented) return;
        if (fishingCast) {
          e.preventDefault();
          helm.current.cancelFishing = true;
          return;
        }
        if (modalOpen) {
          e.preventDefault();
          setActiveChapterId(null);
          setPressChapterId(null);
          setSealStation(null);
          setAtlasTab(null);
          setTreasureMapOpen(false);
          setFishingJournalOpen(false);
          setShopOpen(false);
          setPassportOpen(false);
          setFriendsOpen(false);
          setTeamOpen(false);
          setMatchOpen(false);
          setBagOpen(false);
          setJourneyOpen(false);
          setWorldMapOpen(false);
          setSettingsOpen(false);
          return;
        }
        if (!typing) {
          e.preventDefault();
          setSettingsOpen(true);
        }
        return;
      }

      if (e.ctrlKey || e.altKey || e.metaKey || typing) return;

      if (e.key === 'Tab' && !e.shiftKey) {
        if (journeyOpen) {
          e.preventDefault();
          setJourneyOpen(false);
        } else if (!modalOpen) {
          e.preventDefault();
          setJourneyOpen(true);
        }
        return;
      }

      if ((e.code === 'KeyM' || e.key === 'm' || e.key === 'M') && !e.repeat) {
        if (worldMapOpen) {
          e.preventDefault();
          setWorldMapOpen(false);
        } else if (!modalOpen) {
          e.preventDefault();
          setWorldMapOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [folkOpen, modalOpen, fishingCast, helm, journeyOpen, worldMapOpen]);


  return (
    <main className="harbor-game" aria-label="Bến Vạn Sắc" tabIndex={-1}
      data-mist-unlocked={mistUnlocked} data-festival-active={festivalActive}>
      <CanvasBoundary>
        <Canvas
          shadows={{ type: PCFSoftShadowMap }}
          frameloop={folkOpen ? 'never' : 'always'}
          dpr={dpr}
          camera={{ fov: 32, near: 0.15, far: 120 }}
          gl={{ alpha: false, antialias: true, powerPreference: 'high-performance' }}
        >
          <Voyage
            onSceneReady={setSceneReady}
            helm={helm}
            onRegion={setRegion}
            mood={currentMood.id}
            emoteCommand={emoteCommand}
            onEmoteEnd={handleEmoteEnd}
            onSkiffAction={setSkiffAction}
            onDpr={setDpr}
            qualityMode={qualityMode}
            onReveal={onReveal}
            playSound={play}
            progress={progress}
            npcs={npcs}
            onSelectChapter={speakToNpc}
            onSelectNpc={speakToNpc}
            onOpenPress={() => (
              nearAction?.kind === 'press' || (readyToPrintIds.length === 0 && printedCount === 0 && foundSealCount > 0)
                ? setSealStation('press')
                : openPress()
            )}
            onOpenSealStation={setSealStation}
            onMistShrine={handleMistShrine}
            onNearAction={setNearAction}
            onFieldAction={setFieldAction}
            onTreasure={handleTreasure}
            onMapFragment={handleMapFragment}
            onExpeditionProgress={recordExpedition}
            onPuzzleNotice={pushNotice}
            onFishingChange={setFishingCast}
            onFishingCatch={handleFishingCatch}
            onRaceChange={setRace}
            onRaceFinish={recordRaceResult}
            onOpenShop={openShop}
            shop={shop}
            modalOpen={modalOpen}
            celebrateSeq={celebrateSeq}
            debugEnabled={debugEnabled}
            mistUnlocked={mistUnlocked}
            festivalActive={festivalActive}
            festivalStartedAt={festivalStartedAt}
            onDebugStats={setDebugStats}
            teleportCommand={teleportCommand}
            demo={demo}
            mapStateRef={mapStateRef}
            remote={remote}
            coopRef={coopRef}
            mpRace={mpRace}
          />
        </Canvas>
      </CanvasBoundary>
      <SceneLoading sceneReady={sceneReady} />

      {remote && !folkOpen && <RemoteLabels labelsRef={remoteLabelsRef} online={onlineReady ? online : null} roomId={room.roomId} />}

      {debugEnabled && !photo && (
        <DebugOverlay
          stats={debugStats}
          region={region}
          activeTp={activeTp}
          onTeleport={handleTeleport}
          roomLine={(room.roomId || bots > 0)
            ? `${room.roomId
              ? `Phòng: ${room.roomId} · ${room.count} người · chủ phòng: ${hostName}`
              : 'Phòng: ngoại tuyến'}${bots > 0 ? ` · ${bots} bot` : ''}`
            : null}
        />
      )}

      {/* Top-Left Smart Region Header + Interactive Dynamic Left Minimap */}
      <div className="harbor-left-cluster">
        <header className="harbor-heading">
          <img src="/assets/images/rong-lac-hong.jpg" alt="" />
          <div>
            <h1>Bến Vạn Sắc</h1>
            <span aria-live="polite">{region}</span>
          </div>
        </header>

        <MinimapHud
          mapStateRef={mapStateRef}
          npcs={npcs}
          progress={progress}
          mistUnlocked={mistUnlocked}
          teammatesRef={teammatesRef}
          goalPin={demoGuide || pinnedGoal || coach}
          region={region}
          onExpand={() => setWorldMapOpen(true)}
        />

        {/* Night Memory Ink Toast docked neatly beneath left minimap */}
        {currentMood.id === 'night' && (
          <aside className="harbor-ink" aria-live="polite">
            <strong>{rubbing ? 'Dấu Mực Ẩn' : 'Đèn Lồng Ký Ức'}</strong>
            {rubbing?.text || 'Đưa đèn lại gần bàn ngói, hải đồ hoặc bưu ảnh.'}
          </aside>
        )}
      </div>

      {demoGuide && !festivalPhoto && !modalOpen && <OnboardingCoach demo={demoGuide}
        onTravel={travelDemo} onReset={() => {
          resetDemo();
          setFestivalStart(null);
          setMoodIdx(0);
          setPinnedGoal(null);
          travelDemo('lang');
        }} />}
      {coach && !demoGuide && !modalOpen && <OnboardingCoach step={onboardingStep} onSkip={() => guideEvent('skip')} />}

      {/* Top-Right Command Bar + Gear Settings (Esc) + Miniature Book Widget (Tab) */}
      <TopRightCommandCenter
        foundSealCount={foundSealCount}
        shopBalance={shopBalance}
        currentMood={currentMood}
        MoodIcon={MoodIcon}
        onCycleMood={cycleMood}
        onOpenFolkHall={openFolkHall}
        onOpenBag={() => setBagOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenJourney={() => setJourneyOpen(true)}
        onOpenPassport={() => setPassportOpen(true)}
        inviteCount={incomingCount + teamInbox.length}
        goal={goal}
        hideBookTracker={Boolean(photo)}
      />

      {/* Non-blocking Progression Toast */}
      {notice && (
        <aside className="harbor-toast" role="status">
          <strong>{notice.title}</strong>
          <span>{notice.body}</span>
        </aside>
      )}

      {!modalOpen && fishingCast && (
        <div className="harbor-interact harbor-fishing-hud">
          <FishingBar cast={fishingCast}
            onReel={() => { helm.current.fieldQueued = performance.now() / 1000; }}
            onCancel={() => { helm.current.cancelFishing = true; }} />
        </div>
      )}

      {!modalOpen && !fishingCast && (fieldAction || nearAction || skiffAction || race || coop.hud) && (
        <div className="harbor-interact">
          {/* T24 · đếm ngược cửa sổ hợp tác ("Còn 7 s · 2/3 trụ") */}
          {coop.hud && <span className="harbor-field-hint harbor-coop-hud" role="status">{coop.hud}</span>}
          {race && !mpRace && <RaceHud race={race} best={progress.bestRaceSec}
            onStart={() => { helm.current.useQueued = true; }}
            onCancel={() => { helm.current.cancelRace = true; }}
            onClose={() => setRace(null)} />}
          {fieldAction?.disabled && <span className="harbor-field-hint">{fieldAction.label}</span>}
          {fieldAction && !fieldAction.disabled && (
            <button
              type="button"
              className="harbor-emote-btn is-active"
              onClick={() => { helm.current.fieldQueued = performance.now() / 1000; }}
            >
              <span>{fieldAction.label}</span> <kbd>F</kbd>
            </button>
          )}
          {skiffAction && race?.stage !== 'ready' && race?.stage !== 'racing' ? (
            <div className="harbor-skiff">
              {skiffAction === 'mist' || skiffAction === 'rowing' ? (
                <span>{skiffAction === 'mist' ? `Sương Lãng Quên · ${mistStatus}` : 'Chèo sát bờ để lên bến'}</span>
              ) : (
                <button type="button" className="harbor-emote-btn" onClick={() => { helm.current.useQueued = true; }}>
                  {skiffAction === 'board' ? 'Lên thuyền' : 'Lên bờ'} <kbd>E</kbd>
                </button>
              )}
            </div>
          ) : nearAction && (
            <button
              type="button"
              className="harbor-emote-btn is-active"
              onClick={() => {
                if (nearAction.kind === 'coop') {
                  const [challengeId, siteId] = nearAction.id.split(':');
                  coop.activate(challengeId, siteId);
                } else if (nearAction.kind === 'shop') openShop();
                else if (nearAction.kind === 'press' || nearAction.kind === 'plaza') setSealStation(nearAction.kind);
                else if (nearAction.kind === 'shrine') handleMistShrine();
                else speakToNpc(nearAction.id);
              }}
            >
              <span>{nearAction.label}</span> <kbd>E</kbd>
            </button>
          )}
        </div>
      )}

      {/* Bottom-Left Controls / Touch Joystick */}
      <div className="harbor-controls">
        {/* T31 · chat nổi trên cụm Trực tuyến & joystick (cùng cột nên không đè vùng joystick). Không tính là modal. */}
        {onlineReady && !folkOpen && (
          <React.Suspense fallback={null}>
            <ChatPanel
              online={online}
              me={{ uid: userInfo.uid, name: userInfo.name }}
              regionId={audioRegion}
              regionLabel={region}
              onBubbles={handleBubbles}
              teamId={teamId}
            />
          </React.Suspense>
        )}
        <Joystick helm={helm} />
        {showKeyHints && (
          <p className="harbor-keys">
            <kbd>WASD</kbd> Đi <i /> <kbd>E</kbd>/<kbd>F</kbd> Dùng <i /> <kbd>Space</kbd> Nhảy
          </p>
        )}
      </div>

      {/* Bottom-Center PC Command Dock + Bottom-Right Mobile Ergonomic Action Pad */}
      <BottomControlCenter
        emotes={EMOTES}
        EmoteIcon={EmoteIcon}
        activeEmote={activeEmote}
        onTriggerEmote={triggerEmote}
        onOpenWorldMap={() => setWorldMapOpen(true)}
        onOpenJourney={() => setJourneyOpen(true)}
        onOpenAtlas={() => setAtlasTab('atlas')}
        onOpenSettings={() => setSettingsOpen(true)}
        helm={helm}
        modalOpen={modalOpen}
      />

      {bagOpen && (
        <HudMenu onClose={() => setBagOpen(false)}>
          <button className="harbor-home" type="button" onClick={() => setJourneyOpen(true)} aria-haspopup="dialog">
            Sổ Hành Trình (Tab)
          </button>
          <button className="harbor-home" type="button" onClick={() => setWorldMapOpen(true)} aria-haspopup="dialog">
            Hải Đồ Quần Đảo (M)
          </button>
          <button className="harbor-home" type="button" onClick={() => setSettingsOpen(true)} aria-haspopup="dialog">
            Cài Đặt (Esc)
          </button>
          <label className="harbor-bag-setting">
            Chất lượng hình ảnh
            <select value={qualityChoice} onChange={(event) => changeQualityChoice(event.currentTarget.value)}>
              <option value="auto">Tự động</option>
              <option value="high">Đầy đủ</option>
              <option value="low">Tiết kiệm</option>
            </select>
          </label>
          <button type="button" className="harbor-home" aria-pressed={musicEnabled} onClick={toggleMusic}>
            {musicEnabled ? 'Nhạc nền đang bật' : 'Nhạc nền đang tắt'}
          </button>
          <div className="harbor-audio-controls">
            <button
              type="button"
              className="harbor-sound harbor-emote-btn"
              onClick={toggle}
              aria-label="Âm thanh Bến Vạn Sắc"
              aria-pressed={enabled}
              title={enabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9h4l5-4v14l-5-4H3z" />
                {enabled ? <path d="M16 8q4 4 0 8m3-11q7 7 0 14" /> : <path d="m16 9 5 6m0-6-5 6" />}
              </svg>
            </button>
            <details className="harbor-volume" onKeyDown={(event) => {
              if (event.key !== 'Escape' || !event.currentTarget.open) return;
              event.stopPropagation();
              event.currentTarget.open = false;
              event.currentTarget.querySelector('summary').focus();
            }}>
              <summary className="harbor-emote-btn" aria-label="Chỉnh âm lượng" title="Chỉnh âm lượng">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M4 6h16M4 12h16M4 18h16M9 3v6m6 0v6m-4 0v6" />
                </svg>
              </summary>
              <div className="harbor-volume-panel">
                <label htmlFor="harbor-volume-level">Âm lượng</label>
                <span aria-hidden="true">{volume}%</span>
                <input
                  id="harbor-volume-level"
                  type="range"
                  min={0}
                  max={100}
                  value={volume}
                  aria-valuetext={`${volume}%`}
                  onChange={(event) => changeVolume(event.currentTarget.valueAsNumber)}
                />
              </div>
            </details>
          </div>
          <button
            type="button"
            className="harbor-mood-btn"
            onClick={cycleMood}
            title="Đổi thời gian (Phím N)"
            aria-label={`Đổi ánh sáng: ${currentMood.label}`}
          >
            <MoodIcon mood={currentMood.id} />
            <span>{currentMood.label}</span>
            <kbd>N</kbd>
          </button>
          <button
            type="button"
            className="harbor-home harbor-atlas-trigger"
            onClick={() => setAtlasTab('atlas')}
            title="Sổ Địa Đồ 36 vùng & Bộ Bài Vietverse"
            aria-haspopup="dialog"
          >
            Địa đồ ({printedCount}/36)
          </button>
          <button type="button" className="harbor-home harbor-map-trigger" onClick={() => setTreasureMapOpen(true)}
            aria-label={`Bản Đồ Kho Báu, ${treasureCount} trên ${TREASURES.length} kho báu`} aria-haspopup="dialog">
            Kho báu {treasureCount}/{TREASURES.length}
          </button>
          <button type="button" className="harbor-home harbor-journal-trigger" onClick={() => setFishingJournalOpen(true)} aria-haspopup="dialog">
            Sổ cá {fishSpecies}/{FISH.length}
          </button>
          <button type="button" className="harbor-home harbor-passport-trigger" onClick={() => setPassportOpen(true)} aria-haspopup="dialog">
            Hộ chiếu
          </button>
          <Link to="/profile#nhan-vat" className="harbor-home" aria-label="Tùy chỉnh nhân vật trong Hồ sơ">
            Nhân vật
          </Link>
          <Link to="/" className="harbor-home" aria-label="Về trang chính">
            ← <span>Vietverse</span>
          </Link>
          {!demo && userInfo.wallet !== 'loading' && <>
            {onlineReason === 'guest' ? (
              <Link to="/profile" className="harbor-home harbor-online-pill is-guest" aria-label="Đăng nhập để chơi cùng bạn">
                <span className="harbor-online-dot" aria-hidden="true" />
                <span className="harbor-online-long">Đăng nhập để chơi cùng bạn</span>
                <span className="harbor-online-short" aria-hidden="true">Chơi cùng bạn</span>
              </Link>
            ) : (
              <button
                type="button"
                className={`harbor-home harbor-online-pill is-${onlineStatus}`}
                onClick={() => onlineReady && room.joinError ? room.retryRoom() : setOnlineEnabled(!onlineEnabled)}
                disabled={onlineReason === 'offline_param' || onlineReason === 'kill_switch'}
                aria-pressed={onlineReady}
                title={
                  onlineReason === 'offline_param' ? 'Đang chơi ngoại tuyến (?offline)'
                    : onlineReason === 'kill_switch' ? 'Chế độ trực tuyến đang tạm nghỉ'
                      : onlineStatus === 'error' ? 'Chưa kết nối được. Bấm để tắt, bấm lần nữa để thử lại'
                        : onlineReady && room.joinError ? 'Bấm để thử vào phòng khám phá lại'
                          : onlineReady ? 'Bấm để chơi ngoại tuyến' : 'Bấm để bật trực tuyến'
                }
              >
                <span className="harbor-online-dot" aria-hidden="true" />
                {onlineReady ? (room.joinError ? 'Thử vào phòng lại' : room.roomId ? 'Trực tuyến' : 'Đang vào phòng…')
                  : onlineStatus === 'connecting' ? 'Đang kết nối…' : 'Ngoại tuyến'}
              </button>
            )}
            {onlineReady && (
              <button
                type="button"
                className="harbor-home harbor-friends-trigger"
                onClick={() => setFriendsOpen(true)}
                aria-haspopup="dialog"
                aria-label={incomingCount > 0 ? `Bạn bè, ${incomingCount} lời mời mới` : 'Bạn bè'}
              >
                Bạn bè
                {incomingCount > 0 && <span className="harbor-friends-badge" aria-hidden="true">{incomingCount}</span>}
              </button>
            )}
            {onlineReady && (
              <button
                type="button"
                className="harbor-home harbor-friends-trigger harbor-team-trigger"
                onClick={() => setTeamOpen(true)}
                aria-haspopup="dialog"
                aria-label={teamInbox.length > 0 ? `Đội, ${teamInbox.length} lời mời vào đội` : 'Đội'}
              >
                Đội{teamId ? ` ${teamRosterList.length}/4` : ''}
                {teamInbox.length > 0 && <span className="harbor-friends-badge" aria-hidden="true">{teamInbox.length}</span>}
              </button>
            )}
            {/* T25 · nút HUD "Trò chơi": chỉ khi online sẵn sàng và đã vào phòng; mở panel DOM (không thêm draw call) */}
            {onlineReady && room.roomId && (
              <button
                type="button"
                className="harbor-home harbor-friends-trigger harbor-match-btn"
                onClick={() => setMatchOpen(true)}
                aria-haspopup="dialog"
                aria-label={curMatchId ? 'Trò chơi, bạn đang ở trong một trận' : 'Trò chơi'}
              >
                Trò chơi
                {curMatchId && <span className="harbor-friends-badge" aria-hidden="true">•</span>}
              </button>
            )}
          </>}
          <div className="harbor-bag-emotes" aria-label="Biểu cảm tương tác">
            {EMOTES.map((e) => (
              <button key={e.id} type="button" className="harbor-emote-btn"
                onClick={() => { setBagOpen(false); triggerEmote(e.id); }} title={`${e.label} (Phím ${e.key})`}>
                <EmoteIcon id={e.id} />
                <span className="harbor-emote-label">{e.label}</span>
                <kbd>{e.key}</kbd>
              </button>
            ))}
          </div>
        </HudMenu>
      )}

      <React.Suspense fallback={<LoadingScreen compact />}>
      {/* Stage 4 & Registry NPC Interactive Modals */}
      {(activeChapter || activeNpc) && (
        <ChallengeModal
          key={activeProgressKey}
          chapter={activeChapter}
          npc={activeNpc}
          hasRubbing={Boolean(progress.rubbings[activeProgressKey])}
          alreadySolved={Boolean(progress.solved[activeProgressKey])}
          alreadyPrinted={Boolean(progress.printed[activeProgressKey])}
          hints={progress.hints}
          onUseHint={spendHint}
          onSwitchNight={() => setMoodIdx(2)}
          onComplete={recordSolved}
          onOpenPress={openPress}
          onClose={() => setActiveChapterId(null)}
          playSound={play}
        />
      )}

      {pressChapterId && (
        <StampRitualModal
          chapter={CHAPTER_BY_ID[pressChapterId]}
          alreadyPrinted={Boolean(progress.printed[pressChapterId])}
          playerName={userInfo.name}
          onMintComplete={handleMintComplete}
          onClose={() => setPressChapterId(null)}
          playSound={play}
        />
      )}

      {sealStation && (
        <SealStationModal
          source={sealStation}
          progress={progress}
          onPlace={handlePlaceSeal}
          onPrint={sealStation === 'press' && (readyToPrintIds.length > 0 || printedCount > 0) ? () => openPress() : undefined}
          onClose={() => setSealStation(null)}
        />
      )}

      {atlasTab && (
        <AtlasDeckModal
          initialTab={atlasTab}
          progress={progress}
          userInfo={userInfo}
          onSelectChapter={openChapter}
          onOpenPress={openPress}
          onReadNote={recordCultureNote}
          onClose={() => setAtlasTab(null)}
        />
      )}
      {treasureMapOpen && <TreasureMapModal progress={progress} onClose={() => setTreasureMapOpen(false)} />}
      {journeyOpen && (
        <JournalModal
          goal={goal}
          seals={foundSealCount}
          treasures={treasureCount}
          fish={fishSpecies}
          progress={progress}
          earnedBadgeList={badges}
          onPin={setPinnedGoal}
          onClose={() => setJourneyOpen(false)}
          errands={dailyState(progress, localDay())}
          onNotes={() => { setJourneyOpen(false); setAtlasTab('notes'); }}
          onOpenWorldMap={() => setWorldMapOpen(true)}
          onOpenAtlas={setAtlasTab}
          onOpenTreasureMap={() => setTreasureMapOpen(true)}
          onOpenFishingJournal={() => setFishingJournalOpen(true)}
          onOpenPassport={() => setPassportOpen(true)}
        />
      )}
      {worldMapOpen && (
        <WorldMapModal
          mapStateRef={mapStateRef}
          npcs={npcs}
          progress={progress}
          mistUnlocked={mistUnlocked}
          teammatesRef={teammatesRef}
          goalPin={demoGuide || pinnedGoal || coach}
          onPinGoal={(pin) => {
            setPinnedGoal(pin);
            pushNotice('Đã ghim dẫn đường', `${pin.title} đã hiện trên Hải Đồ & Bản đồ nhỏ.`);
          }}
          onClearPin={() => setPinnedGoal(null)}
          onClose={() => setWorldMapOpen(false)}
        />
      )}
      {settingsOpen && (
        <SettingsModal
          onClose={() => setSettingsOpen(false)}
          soundEnabled={enabled}
          onToggleSound={toggle}
          volume={volume}
          onChangeVolume={changeVolume}
          musicEnabled={musicEnabled}
          onToggleMusic={toggleMusic}
          qualityChoice={qualityChoice}
          onChangeQuality={changeQualityChoice}
          moodIdx={moodIdx}
          onSelectMood={setMoodIdx}
          showKeyHints={showKeyHints}
          onToggleKeyHints={toggleKeyHints}
          demo={demo}
          userInfo={userInfo}
          onlineStatus={onlineStatus}
          onlineReason={onlineReason}
          onlineReady={onlineReady}
          onlineEnabled={onlineEnabled}
          onToggleOnline={() => onlineReady && room.joinError ? room.retryRoom() : setOnlineEnabled(!onlineEnabled)}
          room={room}
          onOpenFriends={() => setFriendsOpen(true)}
          onOpenTeam={() => setTeamOpen(true)}
          onOpenMatch={() => setMatchOpen(true)}
          incomingCount={incomingCount}
          teamInboxCount={teamInbox.length}
          teamMemberCount={teamId ? teamRosterList.length : 0}
          hasActiveMatch={Boolean(curMatchId)}
        />
      )}
      {fishingJournalOpen && <FishingJournal counts={fishCounts} species={fishSpecies} onClose={() => setFishingJournalOpen(false)} />}
      {shopOpen && <ShopModal shop={shop} balance={shopBalance} availability={userInfo.wallet} onAction={shopAction} onClose={() => setShopOpen(false)} />}
      {passportOpen && (
        <PassportModal
          playerName={userInfo.name}
          treasureCount={`${treasureCount}/${TREASURES.length}`}
          cardCount={`${foundSealCount}/${HERITAGE_SEALS.length}`}
          fishSpecies={`${fishSpecies}/${FISH.length}`}
          bestRaceSec={progress.bestRaceSec}
          placedSeals={progress.placedSeals}
          badges={badges}
          onClose={() => setPassportOpen(false)}
        />
      )}
      </React.Suspense>
      {friendsOpen && onlineReady && (
        <React.Suspense fallback={null}>
          <FriendsPanel
            online={online}
            me={{ uid: userInfo.uid, name: userInfo.name }}
            variant="game"
            onInviteTeam={inviteToTeam}
            onClose={() => setFriendsOpen(false)}
          />
        </React.Suspense>
      )}
      {teamOpen && onlineReady && (
        <React.Suspense fallback={null}>
          <TeamPanel
            online={online}
            me={{ uid: userInfo.uid, name: userInfo.name }}
            onClose={() => setTeamOpen(false)}
          />
        </React.Suspense>
      )}
      {matchOpen && onlineReady && (
        <React.Suspense fallback={null}>
          <MatchLobby
            online={online}
            me={matchMe}
            state={matchState}
            roomId={room.roomId}
            onClose={() => setMatchOpen(false)}
          />
        </React.Suspense>
      )}
      {folkOpen && (
        <React.Suspense fallback={<LoadingScreen compact />}>
          <FolkHall
            onExit={closeFolkHall}
            mapStateRef={mapStateRef}
            remote={remote}
            online={onlineReady ? online : null}
            onlineReady={onlineReady}
            roomId={room.roomId}
            me={{ uid: userInfo.uid, name: userInfo.name }}
            look={onlineLook}
            equipment={shop?.equipped}
            onOpenFriends={onlineReady ? () => setFriendsOpen(true) : undefined}
            onBubbles={handleBubbles}
            teamId={teamId}
            grantOnlineReward={grantOnlineReward}
            soundOn={enabled}
            volume={volume}
          />
        </React.Suspense>
      )}
      {/* T26 · HUD đua nhiều người (góc trên giữa); ẩn HUD đua solo khi trận đang chạy */}
      {mpRace && hudMatch && (
        <RaceMatchHud
          match={hudMatch}
          me={mpRaceReal ? myUid : DEBUG_RACE_ME}
          phase={mpRace.stage}
          nowFn={mpRace.nowFn}
        />
      )}
    </main>
  );
}
