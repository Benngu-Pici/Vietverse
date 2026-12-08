// Sảnh Hội Làng: lớp phủ toàn màn hình trên /game3d (Canvas riêng; Canvas đảo tạm dừng khung hình).
// Giữ nguyên kết nối phòng online, bạn bè, chat của trang. Đứng trên bệ 5 giây → truyền tống vào trò dân gian.
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PCFSoftShadowMap } from 'three';
import { Joystick, useHelm } from '../controls/input';
import RemoteLabels from '../ui/RemoteLabels';
import { localDay } from '../content/dailyErrands';
import LobbyScene from './LobbyScene';
import {
  FOLK_GAMES, FOLK_GAME_BY_ID, FOLK_REWARD, LOBBY, LOBBY_SPAWN, PORTAL_DWELL_MS,
  folkClaimId, isInLobby, lobbyToWorld, readFolkRecords, recordFolkResult,
} from './folkGames';
import { createFolkAudio } from './folkAudio';
import './folk.css';

const ChatPanel = React.lazy(() => import('../../components/online/ChatPanel.jsx'));
const GAME_COMPONENTS = {
  'o-an-quan': React.lazy(() => import('./OAnQuanGame.jsx')),
  'danh-khang': React.lazy(() => import('./DanhKhangGame.jsx')),
  'bit-mat': React.lazy(() => import('./BitMatGame.jsx')),
  'rong-ran': React.lazy(() => import('./RongRanGame.jsx')),
};
const WARP_MS = 1300;

/** Thanh tiến độ đứng trên bệ — cập nhật bằng rAF, không setState mỗi khung. */
function PadProgress({ progressRef, gameId }) {
  const bar = useRef(null);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const p = progressRef.current.id === gameId ? progressRef.current.progress : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [progressRef, gameId]);
  return <span className="folk-progress"><i ref={bar} /></span>;
}

class SceneBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) {
    console.warn('[Sảnh Hội Làng] Lỗi cảnh 3D:', error);
    this.props.onFail?.();
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="folk-fallback" role="alert">
        <strong>Không dựng được cảnh 3D</strong>
        <span>Thiết bị chưa hỗ trợ đồ họa này. Bạn có thể quay lại Làng Bến.</span>
        <button type="button" className="folk-btn" onClick={this.props.onExit}>Về Làng Bến</button>
      </div>
    );
  }
}

/** Khung một trò: luật chơi → đang chơi → kết quả. Cảnh 3D luôn hiện phía sau các thẻ. */
function GameStage({ game, helm, audio, look, equipment, playerName, onBack, grantOnlineReward }) {
  const Comp = GAME_COMPONENTS[game.id];
  const [phase, setPhase] = useState('intro');
  const [round, setRound] = useState(0);
  const [result, setResult] = useState(null);
  const [reward, setReward] = useState(null);
  const best = useMemo(() => readFolkRecords()[game.id] || null, [game.id, round]);

  const phaseRef = useRef('intro');
  const go = (next) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const finish = useCallback((r) => {
    if (phaseRef.current !== 'playing') return;
    phaseRef.current = 'result';
    setPhase('result');
    const rec = recordFolkResult(game.id, { win: r.win, score: r.score || 0 });
    setResult({ ...r, record: rec });
    audio.play(r.win ? 'win' : 'lose');
    setReward(null);
    if (r.win && grantOnlineReward) {
      setReward('pending');
      Promise.resolve(grantOnlineReward(folkClaimId(game.id, localDay()), FOLK_REWARD, `Thắng ${game.title}`))
        .then((res) => setReward(res || 'unavailable'))
        .catch(() => setReward('unavailable'));
    }
  }, [audio, game.id, game.title, grantOnlineReward]);

  const again = () => {
    setResult(null);
    setRound((n) => n + 1);
    go('playing');
  };

  return (
    <div className="folk-stage" data-game={game.id}>
      <Suspense fallback={<div className="folk-loading">Đang dọn sân chơi…</div>}>
        <Comp
          key={round}
          active={phase === 'playing'}
          helm={helm}
          audio={audio}
          look={look}
          equipment={equipment}
          playerName={playerName}
          onFinish={finish}
        />
      </Suspense>

      {phase === 'playing' && (
        <button type="button" className="folk-btn folk-quit" onClick={onBack}>Về sảnh</button>
      )}

      {phase === 'intro' && (
        <section className="folk-card folk-intro" role="dialog" aria-label={`Luật chơi ${game.title}`} style={{ '--folk-accent': game.color }}>
          <p className="folk-kicker">Trò chơi dân gian · {game.players}</p>
          <h2>{game.title}</h2>
          <ol>{game.howTo.map((line) => <li key={line}>{line}</li>)}</ol>
          {best && <p className="folk-best">Đã chơi {best.played} ván · thắng {best.wins} · điểm cao nhất {best.best}</p>}
          <div className="folk-actions">
            <button type="button" className="folk-btn is-primary" onClick={() => go('playing')} autoFocus>Bắt đầu</button>
            <button type="button" className="folk-btn" onClick={onBack}>Về sảnh</button>
          </div>
        </section>
      )}

      {phase === 'result' && result && (
        <section className="folk-card folk-result" role="dialog" aria-label="Kết quả" style={{ '--folk-accent': game.color }}>
          <p className="folk-kicker">{game.title}</p>
          <h2>{result.win ? 'Thắng rồi!' : result.draw ? 'Hòa nhau!' : 'Thua mất rồi'}</h2>
          <p className="folk-summary">{result.summary}</p>
          <p className="folk-best">Kỷ lục: {result.record.best} điểm · thắng {result.record.wins}/{result.record.played} ván</p>
          {result.win && (
            <p className="folk-reward" role="status">
              {reward === 'pending' && 'Đang nhận thưởng…'}
              {reward === 'granted' && `+${FOLK_REWARD.coins} Xu · +${FOLK_REWARD.exp} EXP`}
              {reward === 'duplicate' && 'Hôm nay bạn đã nhận thưởng trò này rồi.'}
              {reward === 'unavailable' && 'Đăng nhập để nhận Xu khi thắng.'}
            </p>
          )}
          <div className="folk-actions">
            <button type="button" className="folk-btn is-primary" onClick={again} autoFocus>Chơi lại</button>
            <button type="button" className="folk-btn" onClick={onBack}>Về sảnh</button>
          </div>
        </section>
      )}
    </div>
  );
}

/**
 * @param {{ onExit:()=>void, mapStateRef, remote, online, onlineReady:boolean, me:{uid,name}, look, equipment,
 *           onOpenFriends?:()=>void, onBubbles?:(m)=>void, teamId?:string|null, roomId?:string|null,
 *           grantOnlineReward?:Function, soundOn:boolean, volume:number }} props
 */
export default function FolkHall({
  onExit, mapStateRef, remote, online, onlineReady, me, look, equipment, onOpenFriends, onBubbles, teamId, roomId,
  grantOnlineReward, soundOn, volume,
}) {
  const noCallbacks = useRef(null);
  const helm = useHelm(noCallbacks);
  const poseRef = useRef({ x: LOBBY_SPAWN.x, z: LOBBY_SPAWN.z, facing: LOBBY_SPAWN.facing, speed: 0 });
  const progressRef = useRef({ id: null, progress: 0 });
  const [scene, setScene] = useState('lobby');
  const [pad, setPad] = useState(null);
  const [warp, setWarp] = useState(null);
  const [lobbyCount, setLobbyCount] = useState(1);
  const [sceneFailed, setSceneFailed] = useState(false);
  const audio = useMemo(() => createFolkAudio({ enabled: soundOn, volume }), [soundOn, volume]);
  const timers = useRef([]);

  // Giữ tư thế ngoài đảo để trả lại khi rời sảnh (Canvas đảo đang dừng nên không ghi đè).
  useEffect(() => {
    const ms = mapStateRef?.current;
    if (!ms) return undefined;
    const saved = { ...ms };
    const w = lobbyToWorld(LOBBY_SPAWN.x, LOBBY_SPAWN.z);
    ms.x = w.x;
    ms.z = w.z;
    ms.aboard = false;
    return () => { Object.assign(ms, saved); };
  }, [mapStateRef]);

  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);

  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.current = timers.current.filter((t) => t !== id);
      fn();
    }, ms);
    timers.current.push(id);
  };

  // Ngoài sảnh (đang trong trò) hoặc khi cảnh sảnh lỗi vẫn gửi tư thế & nhịp phòng;
  // trong sảnh RemotePlayers tự gọi tick mỗi khung.
  useEffect(() => {
    if (!remote || (scene === 'lobby' && !sceneFailed)) return undefined;
    const id = setInterval(() => remote.tick(remote.nowFn()), 100);
    return () => clearInterval(id);
  }, [remote, scene, sceneFailed]);

  // Đếm người đang ở sảnh (mỗi giây, chỉ khi đang ở sảnh).
  useEffect(() => {
    if (!remote || scene !== 'lobby') return undefined;
    const id = setInterval(() => {
      const now = remote.nowFn();
      let n = 1;
      remote.remoteRef.current.forEach((entry) => {
        const p = entry.buffer?.sample(now);
        if (p && p.a !== 1 && isInLobby(p.x, p.z)) n += 1;
      });
      setLobbyCount(n);
    }, 1000);
    return () => clearInterval(id);
  }, [remote, scene]);

  const enterGame = useCallback((game) => {
    if (warp) return;
    audio.play('warp');
    setWarp({ title: game.title, color: game.color, text: `Đang truyền tống tới ${game.title}…` });
    later(() => {
      const ms = mapStateRef?.current;
      const w = lobbyToWorld(game.pad.x, game.pad.z);
      if (ms) {
        ms.x = w.x;
        ms.z = w.z;
      }
      setPad(null);
      progressRef.current = { id: null, progress: 0 };
      setScene(game.id);
    }, WARP_MS);
    later(() => setWarp(null), WARP_MS + 450);
  }, [audio, mapStateRef, warp]);

  const backToLobby = useCallback(() => {
    if (warp) return;
    const game = FOLK_GAME_BY_ID[scene];
    setWarp({ title: 'Sảnh Hội Làng', color: '#8e191b', text: 'Trở về Sảnh Hội Làng…' });
    later(() => {
      if (game) {
        // Đứng trước bệ, hướng vào giữa sân, để không bị truyền tống lại ngay.
        const len = Math.hypot(game.pad.x, game.pad.z) || 1;
        poseRef.current.x = game.pad.x - (game.pad.x / len) * 2.1;
        poseRef.current.z = game.pad.z - (game.pad.z / len) * 2.1;
        poseRef.current.facing = Math.atan2(-game.pad.x, -game.pad.z);
      }
      setScene('lobby');
    }, 650);
    later(() => setWarp(null), 1100);
  }, [scene, warp]);

  // ?debug: móc kiểm thử tự động (vị trí trong sảnh, cảnh hiện tại).
  useEffect(() => {
    if (typeof window === 'undefined' || !new URLSearchParams(window.location.search).has('debug')) return undefined;
    window.__vvFolk = { pose: poseRef.current, scene, progress: progressRef };
    return () => { delete window.__vvFolk; };
  }, [scene]);

  const game = FOLK_GAME_BY_ID[scene] || null;

  return (
    <div className="folk-hall" role="region" aria-label="Sảnh Hội Làng">
      <SceneBoundary onExit={onExit} onFail={() => setSceneFailed(true)}>
        {scene === 'lobby' ? (
          <Canvas
            className="folk-canvas"
            shadows={{ type: PCFSoftShadowMap }}
            dpr={[1, 1.75]}
            camera={{ fov: 38, near: 0.2, far: 90, position: [LOBBY.x, 8, LOBBY.z + 16] }}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
          >
            <Suspense fallback={null}>
              <LobbyScene
                helm={helm}
                poseRef={poseRef}
                progressRef={progressRef}
                onPortal={enterGame}
                onPad={setPad}
                mapStateRef={mapStateRef}
                remote={remote}
                look={look}
                equipment={equipment}
                locked={Boolean(warp)}
              />
            </Suspense>
          </Canvas>
        ) : game && (
          <GameStage
            key={game.id}
            game={game}
            helm={helm}
            audio={audio}
            look={look}
            equipment={equipment}
            playerName={me?.name}
            onBack={backToLobby}
            grantOnlineReward={onlineReady ? grantOnlineReward : null}
          />
        )}
      </SceneBoundary>

      {scene === 'lobby' && remote && <RemoteLabels labelsRef={remote.labelsRef} online={onlineReady ? online : null} roomId={roomId} />}

      {scene === 'lobby' && (
        <>
          <header className="folk-head">
            <div>
              <h1>Sảnh Hội Làng</h1>
              <span aria-live="polite">{onlineReady ? `${lobbyCount} người đang ở sảnh` : 'Chơi ngoại tuyến · bật Trực tuyến để gặp bạn bè'}</span>
            </div>
          </header>
          <nav className="folk-top-actions" aria-label="Sảnh Hội Làng">
            {onlineReady && onOpenFriends && (
              <button type="button" className="folk-btn" onClick={onOpenFriends} aria-haspopup="dialog">Bạn bè</button>
            )}
            <button type="button" className="folk-btn is-primary" onClick={onExit}>Về Làng Bến</button>
          </nav>

          {pad ? (
            <aside className="folk-pad-card" role="status" style={{ '--folk-accent': pad.game.color }}>
              <strong>{pad.game.title}</strong>
              <span>{pad.game.players}</span>
              <PadProgress progressRef={progressRef} gameId={pad.game.id} />
              <em>Đứng yên {pad.secondsLeft}s để truyền tống</em>
            </aside>
          ) : (
            <aside className="folk-tip">
              Đi tới một trong {FOLK_GAMES.length} bệ đá và đứng yên {PORTAL_DWELL_MS / 1000} giây để vào trò chơi dân gian.
            </aside>
          )}

          <div className="folk-controls">
            {onlineReady && online && (
              <Suspense fallback={null}>
                <ChatPanel
                  online={online}
                  me={me}
                  regionId="lang"
                  regionLabel="Sảnh Hội Làng"
                  onBubbles={onBubbles}
                  teamId={teamId}
                />
              </Suspense>
            )}
            <Joystick helm={helm} />
            <p className="folk-keys"><kbd>W A S D</kbd> Đi lại</p>
          </div>
        </>
      )}

      {warp && (
        <div className="folk-warp" style={{ '--folk-accent': warp.color }} aria-live="assertive">
          <div className="folk-warp-swirl" aria-hidden="true" />
          <strong>{warp.title}</strong>
          <span>{warp.text}</span>
        </div>
      )}
    </div>
  );
}
