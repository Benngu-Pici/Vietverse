// Panel "Trò chơi" trong /game3d (docs/specs/T25.md mục 6). Nạp lười (React.lazy) từ GameRoute. DOM thuần, không thêm draw call.
// Trạng thái trận đến từ useMatch (GameRoute giữ hook để trận chạy tiếp khi đóng panel).
// Văn bản người dùng chỉ render bằng text node.
import React, { lazy, Suspense, useEffect, useId, useState } from 'react';
import { MATCH_TYPES, canStart, derivePhase, matchHost } from '../../online/logic/matchMachine.js';
import RaceMatchHud from './RaceMatchHud.jsx';
import './online.css';

/** View từng loại trận khi đang chơi. T35 thêm duel. */
export const MATCH_VIEWS = {};
MATCH_VIEWS.quiz = lazy(() => import('./QuizGame.jsx'));
MATCH_VIEWS.race = RaceMatchHud;
MATCH_VIEWS.duel = lazy(() => import('./CardDuelGame.jsx'));

const ERROR_TEXT = {
  type_disabled: 'Trò chơi này sắp mở.',
  busy: 'Trận trước vẫn đang diễn ra hoặc vừa kết thúc. Thử lại sau ít giây.',
  not_lobby: 'Trận đã bắt đầu, chờ trận sau nhé.',
  full: 'Sảnh đã đủ người.',
  stale: 'Sảnh đã hết hạn. Mở sảnh mới nhé.',
  not_host: 'Chỉ chủ trận bắt đầu được.',
  not_enough_ready: 'Cần ít nhất 2 người sẵn sàng.',
  not_in_match: 'Bạn chưa ở trong sảnh.',
  no_room: 'Đang vào phòng, thử lại sau giây lát.',
  not_signed_in: 'Hãy đăng nhập để chơi cùng bạn.',
  offline: 'Mất kết nối. Thử lại sau nhé.',
};
const errorText = (code) => (code ? ERROR_TEXT[code] || 'Chưa thực hiện được. Thử lại sau nhé.' : '');
const CANCEL_TEXT = {
  not_enough_players: 'Trận đã hủy vì không đủ 2 người.',
  lobby_expired: 'Sảnh mở quá 5 phút nên đã đóng.',
  host_cancel: 'Chủ trận đã hủy trận.',
};
const secText = (ms) => `${(Math.max(0, Number(ms) || 0) / 1000).toFixed(1)} s`;

/**
 * @param {{ online:object, me:{uid:string,name:string}, state:ReturnType<typeof import('../../online/hooks/useMatch.js').useMatch>,
 *           roomId:string|null, onClose:()=>void }} props
 */
export default function MatchLobby({ online, me, state, roomId, onClose }) {
  const titleId = useId();
  const [tab, setTab] = useState('play');
  const [busy, setBusy] = useState(null);
  const [note, setNote] = useState('');
  const { lobbies, matchId, match, phase, msLeft, isHost, result, error, actions, leaderboard, nowFn } = state;
  const myUid = me?.uid;
  const now = nowFn ? nowFn() : 0;

  useEffect(() => {
    if (tab !== 'board') return;
    for (const type of Object.keys(MATCH_TYPES)) if (MATCH_TYPES[type].enabled) actions.refreshLeaderboard(type);
  }, [tab, actions]);

  const act = async (key, fn) => {
    setBusy(key);
    setNote('');
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  };

  const moderate = async (uid, kind, name) => {
    try {
      if (kind === 'block') await online.friends.block(uid);
      else await online.chat.report({ target: uid, channel: `match:${matchId || ''}`.slice(0, 64), text: name, reason: 'other' });
      setNote(kind === 'block' ? `Đã chặn ${name}.` : `Đã gửi báo cáo về ${name}.`);
    } catch {
      setNote('Chưa gửi được. Thử lại sau nhé.');
    }
  };

  let body;
  if (tab === 'board') {
    body = <Leaderboards leaderboard={leaderboard} myUid={myUid} />;
  } else if (!matchId) {
    body = (
      <ul className="vv-friends-list vv-match-types">
        {Object.values(MATCH_TYPES).map((type) => {
          const l = lobbies?.[type.id];
          const m = l?.match || null;
          const p = m ? derivePhase(m, now) : 'stale';
          const count = m ? Object.keys(m.seats || {}).length : 0;
          let status;
          let label = 'Mở sảnh';
          let disabled = !type.enabled || !roomId;
          if (!type.enabled) {
            status = 'Sắp mở';
          } else if (p === 'lobby') {
            status = `Sảnh đang mở · ${count}/${type.maxPlayers}`;
            label = `Vào sảnh · ${count}/${type.maxPlayers}`;
          } else if (p === 'countdown' || p === 'playing' || p === 'finishing') {
            status = 'Đang diễn ra';
            disabled = true;
          } else if (p === 'result') {
            status = 'Kết quả trận trước';
          } else {
            status = `${type.minPlayers}–${type.maxPlayers} người · ${Math.round(type.durationMs / 1000)} giây`;
          }
          return (
            <li key={type.id} className="vv-friends-item">
              <div className="vv-friends-who">
                <strong>{type.title}</strong>
                <span>{status}</span>
              </div>
              <button type="button" className="vv-friends-btn is-primary" disabled={disabled || busy === type.id}
                onClick={() => act(type.id, () => actions.open(type.id))}>
                {type.enabled ? label : 'Sắp mở'}
              </button>
            </li>
          );
        })}
      </ul>
    );
  } else if (!match) {
    body = <p className="vv-friends-empty">Đang tải trận…</p>;
  } else if (phase === 'lobby') {
    const host = matchHost(match, now);
    const seats = Object.entries(match.players || {})
      .filter(([, p]) => p && (p.left === undefined || p.left === null))
      .sort((a, b) => (a[1].seat ?? 9) - (b[1].seat ?? 9));
    const mine = match.players?.[myUid];
    const startable = canStart(match, now, myUid).ok;
    const type = MATCH_TYPES[match.type];
    body = (
      <>
        <h3 className="vv-friends-sub">{type?.title} · sảnh {seats.length}/{type?.maxPlayers}</h3>
        <ol className="vv-team-slots vv-match-seats">
          {seats.map(([uid, p]) => (
            <li key={uid} className="vv-team-slot">
              <div className="vv-friends-who">
                <strong>{uid === myUid ? `${p.n} (bạn)` : p.n}</strong>
                <span>
                  {uid === host ? 'Chủ trận · ' : ''}
                  {p.ready ? 'Sẵn sàng' : 'Chưa sẵn sàng'}
                </span>
              </div>
              {p.ready && <span className="vv-match-ready" aria-hidden="true">✓</span>}
              {uid !== myUid && (
                <span className="vv-friends-actions">
                  <button type="button" className="vv-friends-btn" onClick={() => moderate(uid, 'report', p.n)}
                    aria-label={`Báo cáo ${p.n}`}>Báo cáo</button>
                  <button type="button" className="vv-friends-btn" onClick={() => moderate(uid, 'block', p.n)}
                    aria-label={`Chặn ${p.n}`}>Chặn</button>
                </span>
              )}
            </li>
          ))}
        </ol>
        <div className="vv-team-actions">
          <button type="button" className={`vv-friends-btn${mine?.ready ? '' : ' is-primary'}`} disabled={!mine || busy === 'ready'}
            aria-pressed={Boolean(mine?.ready)} onClick={() => act('ready', () => actions.setReady(!mine?.ready))}>
            {mine?.ready ? 'Hủy sẵn sàng' : 'Sẵn sàng'}
          </button>
          {isHost && (
            <button type="button" className="vv-friends-btn is-primary" disabled={!startable || busy === 'start'}
              onClick={() => act('start', () => actions.start())}>
              Bắt đầu
            </button>
          )}
          <button type="button" className="vv-friends-btn" disabled={busy === 'leave'} onClick={() => act('leave', () => actions.leave())}>
            Rời sảnh
          </button>
        </div>
        <p className="vv-friends-empty">Cần ít nhất {type?.minPlayers} người sẵn sàng. Đủ {type?.maxPlayers} người cùng sẵn sàng thì trận tự bắt đầu.</p>
      </>
    );
  } else if (phase === 'countdown' || phase === 'playing' || phase === 'finishing') {
    const View = MATCH_VIEWS[match.type];
    const inRoster = Boolean(match.roster?.[myUid]);
    body = (
      <>
        {phase === 'countdown' && (
          <div className="vv-match-countdown" aria-live="assertive">
            <span>{Math.max(1, Math.ceil(msLeft / 1000))}</span>
          </div>
        )}
        {!inRoster && <p className="vv-friends-empty">Bạn đang xem trận này.</p>}
        {View ? (
          <Suspense fallback={<p className="vv-friends-empty">Đang tải trò chơi…</p>}>
            <View match={match} now={now} nowFn={nowFn} me={me} phase={phase} onAnswer={actions.submitAnswer}
              submitDuelMove={actions.submitDuelMove} />
          </Suspense>
        ) : (
          <p className="vv-friends-empty">Trò chơi đang diễn ra.</p>
        )}
        <div className="vv-team-actions">
          <button type="button" className="vv-friends-btn" disabled={busy === 'leave'} onClick={() => act('leave', () => actions.leave())}>
            Rời trận
          </button>
        </div>
      </>
    );
  } else if (phase === 'result' && result) {
    const r = result.reward;
    const rosterSize = Object.keys(match.roster || {}).length;
    let rewardLine = '';
    if (result.myRank) {
      if (!r || r.state === 'pending') rewardLine = 'Đang nhận thưởng…';
      else if (r.state === 'granted' && r.reward) rewardLine = `+${r.reward.coins} Xu · +${r.reward.exp} EXP`;
      else if (rosterSize < 2) rewardLine = 'Trận một người không có thưởng.';
      else rewardLine = 'Đã đạt giới hạn thưởng hôm nay.';
    }
    const isRace = match.type === 'race';
    body = (
      <>
        <h3 className="vv-friends-sub">Kết quả · {MATCH_TYPES[match.type]?.title}</h3>
        <table className="vv-match-table">
          <caption className="vv-chat-sr">Bảng hạng trận</caption>
          <thead>
            <tr><th scope="col">Hạng</th><th scope="col">Tên</th><th scope="col">{isRace ? 'Cổng' : match.type === 'duel' ? 'Cặp' : 'Điểm'}</th><th scope="col">Thời gian</th></tr>
          </thead>
          <tbody>
            {result.rank.map((row) => (
              <tr key={row.uid} className={row.uid === myUid ? 'is-me' : ''}>
                <td>{row.r}</td>
                <td>{row.uid === myUid ? `${row.n} (bạn)` : row.n}</td>
                <td>{row.s}</td>
                <td>{secText(row.t)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rewardLine && <p className="vv-match-reward" role="status">{rewardLine}</p>}
        <div className="vv-team-actions">
          <button type="button" className="vv-friends-btn is-primary" onClick={() => actions.dismiss()}>Đóng kết quả</button>
        </div>
      </>
    );
  } else {
    body = (
      <>
        <p className="vv-friends-empty">
          {phase === 'cancelled' ? CANCEL_TEXT[match.cancelReason] || 'Trận đã hủy.' : 'Trận đã hết hạn.'}
        </p>
        <div className="vv-team-actions">
          <button type="button" className="vv-friends-btn is-primary" onClick={() => actions.dismiss()}>Về danh sách trò chơi</button>
        </div>
      </>
    );
  }

  return (
    <section className="vv-friends-panel is-game vv-match" role="dialog" aria-labelledby={titleId}>
      <div className="vv-friends-head">
        <h2 id={titleId}>Trò chơi</h2>
        {roomId && <span className="vv-team-count">Phòng {roomId.replace('kp-', '')}</span>}
        <button type="button" className="vv-friends-close" onClick={onClose} aria-label="Đóng bảng Trò chơi">×</button>
      </div>
      <div className="vv-friends-tabs" role="tablist" aria-label="Trò chơi">
        <button type="button" role="tab" aria-selected={tab === 'play'} className={`vv-friends-tab${tab === 'play' ? ' is-active' : ''}`}
          onClick={() => setTab('play')}>Trò chơi</button>
        <button type="button" role="tab" aria-selected={tab === 'board'} className={`vv-friends-tab${tab === 'board' ? ' is-active' : ''}`}
          onClick={() => setTab('board')}>Bảng xếp hạng (thử nghiệm)</button>
      </div>
      <div className="vv-friends-body">{body}</div>
      <p className="vv-friends-msg" role="status" aria-live="polite">
        {error ? <span className="vv-team-error">{errorText(error)}</span> : note}
      </p>
    </section>
  );
}

function Leaderboards({ leaderboard, myUid }) {
  const types = Object.values(MATCH_TYPES).filter((t) => t.enabled);
  return (
    <>
      <p className="vv-friends-empty">Điểm do máy người chơi tự khai, bảng chỉ mang tính thử nghiệm.</p>
      {types.map((type) => {
        const list = leaderboard?.[type.id];
        return (
          <div key={type.id}>
            <h3 className="vv-friends-sub">{type.title}</h3>
            {!list ? (
              <p className="vv-friends-empty">Đang tải…</p>
            ) : list.length === 0 ? (
              <p className="vv-friends-empty">Chưa có ai ghi tên.</p>
            ) : (
              <ol className="vv-match-board">
                {list.map((e, i) => (
                  <li key={e.uid} className={e.uid === myUid ? 'is-me' : ''}>
                    <span>{i + 1}.</span> <span className="vv-race-name">{e.n}</span>
                    <span>{type.id === 'race' ? `${e.best} cổng` : type.id === 'duel' ? `${e.best} cặp` : `${e.best} điểm`} · {e.wins} thắng / {e.plays} trận</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        );
      })}
    </>
  );
}
