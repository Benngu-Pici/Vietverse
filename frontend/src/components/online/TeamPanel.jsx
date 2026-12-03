// Bảng Đội trong /game3d (docs/specs/T23.md mục 5). Nạp lười (React.lazy) từ GameRoute.
// Văn bản người dùng chỉ render bằng text node.
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { TEAM_INVITE_TTL_MS, TEAM_MAX } from '../../online/config.js';
import { presenceLabel } from '../../online/logic/presence.js';
import { useFriends } from '../../online/hooks/useFriends.js';
import { useTeam } from '../../online/hooks/useTeam.js';
import './online.css';

const ERROR_TEXT = {
  already_in_team: 'Bạn đang ở trong một đội. Rời đội trước khi vào đội khác.',
  invite_expired: 'Lời mời đã hết hạn.',
  team_full: 'Đội đã đủ 4 người.',
  not_leader: 'Chỉ đội trưởng làm được việc này.',
  no_team: 'Bạn chưa có đội.',
  self: 'Đây là chính bạn.',
  already_member: 'Người này đã ở trong đội.',
  target_in_team: 'Người này đang ở đội khác.',
  full: 'Đội đã đủ 4 người.',
  pending: 'Đã mời, đang chờ trả lời.',
  not_signed_in: 'Hãy đăng nhập để lập đội.',
  offline: 'Mất kết nối. Thử lại sau nhé.',
};
const errorText = (code) => (code ? ERROR_TEXT[code] || 'Chưa thực hiện được. Thử lại sau nhé.' : '');

function LeaderHat() {
  return (
    <svg className="vv-team-hat" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M2 17 12 6l10 11z" fill="currentColor" />
      <path d="M2 17h20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

const remainText = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/**
 * @param {{ online:object, me:{uid:string, name:string}, friends?:{uid:string,name:string,status:string}[], onClose?:()=>void }} props
 */
export default function TeamPanel({ online, me, friends, onClose }) {
  const { teamId, roster, isLeader, inbox, ready, actions, error, run } = useTeam(online);
  // Không truyền `friends` → tự đọc danh bạ (chỉ khi panel mở).
  const own = useFriends(friends ? null : online);
  const friendList = friends || own.list;
  const [busy, setBusy] = useState(null);
  const [message, setMessage] = useState('');
  const [picking, setPicking] = useState(false);
  const [presence, setPresence] = useState({});
  const [now, setNow] = useState(() => online?.store?.now?.() ?? Date.now());
  const titleId = useId();
  const mounted = useRef(true);
  const myUid = me?.uid || online?.store?.uid?.() || null;

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  // Đếm ngược hạn lời mời: chỉ chạy khi có lời mời.
  useEffect(() => {
    if (!inbox.length) return undefined;
    const tick = () => setNow(online?.store?.now?.() ?? Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [inbox.length, online]);

  // Chấm trạng thái thành viên đội (hiện diện T29).
  const rosterKey = roster.map((r) => r.uid).join('|');
  useEffect(() => {
    setPresence({});
    if (!online?.presence || !rosterKey) return undefined;
    let active = true;
    const offs = rosterKey.split('|').filter((u) => u && u !== myUid).map((uid) => online.presence.watch(uid, (s) => {
      if (active) setPresence((prev) => ({ ...prev, [uid]: s?.status || 'offline' }));
    }));
    return () => {
      active = false;
      offs.forEach((off) => off());
    };
  }, [online, rosterKey, myUid]);

  const act = async (key, fn, okText) => {
    setBusy(key);
    setMessage('');
    const ok = await run(fn);
    if (!mounted.current) return;
    setBusy(null);
    if (ok && okText) setMessage(okText);
  };

  const myRoom = roster.find((r) => r.uid === myUid)?.room || null;
  const slots = useMemo(() => {
    const out = new Array(TEAM_MAX).fill(null);
    for (const r of roster) if (r.slot >= 0 && r.slot < TEAM_MAX) out[r.slot] = r;
    return out;
  }, [roster]);
  const memberSet = useMemo(() => new Set(roster.map((r) => r.uid)), [roster]);
  const invitable = friendList.filter((f) => f.status !== 'offline' && !memberSet.has(f.uid));
  const full = roster.length >= TEAM_MAX;

  const header = (
    <div className="vv-friends-head vv-team-head">
      <h2 id={titleId}>Đội của bạn</h2>
      {teamId && <span className="vv-team-count">{roster.length}/{TEAM_MAX} người</span>}
      {onClose && (
        <button type="button" className="vv-friends-close" onClick={onClose} aria-label="Đóng bảng Đội">×</button>
      )}
    </div>
  );

  const invites = inbox.length > 0 && (
    <>
      <h3 className="vv-friends-sub">Lời mời vào đội</h3>
      <ul className="vv-friends-list">
        {inbox.map((inv) => (
          <li key={inv.teamId} className="vv-friends-item">
            <div className="vv-friends-who">
              <strong>{inv.fromName}</strong>
              <span>mời bạn vào đội · còn {remainText(inv.at + TEAM_INVITE_TTL_MS - now)}</span>
            </div>
            <div className="vv-friends-actions">
              <button type="button" className="vv-friends-btn is-primary" disabled={Boolean(teamId) || busy === `ac-${inv.teamId}`}
                onClick={() => act(`ac-${inv.teamId}`, () => actions.accept(inv.teamId), `Đã vào đội của ${inv.fromName}.`)}>
                Nhận
              </button>
              <button type="button" className="vv-friends-btn" disabled={busy === `de-${inv.teamId}`}
                onClick={() => act(`de-${inv.teamId}`, () => actions.decline(inv.teamId))}>
                Từ chối
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );

  let body;
  if (!ready) {
    body = <p className="vv-friends-empty">Đang tải đội…</p>;
  } else if (!teamId) {
    body = (
      <>
        <p className="vv-friends-empty">Lập đội tối đa {TEAM_MAX} người để cùng thắp Trụ Đèn Đá và mở Rương Đồng Tâm.</p>
        <button type="button" className="vv-friends-btn is-primary" disabled={busy === 'create'}
          onClick={() => act('create', () => actions.create(me?.name), 'Đã lập đội. Mời bạn bè vào nhé!')}>
          Lập đội
        </button>
        {invites}
      </>
    );
  } else {
    body = (
      <>
        <ol className="vv-team-slots">
          {slots.map((r, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <li key={r ? r.uid : `empty-${i}`} className={`vv-team-slot${r ? '' : ' is-empty'}`}>
              {r ? (
                <>
                  <span className={`vv-friends-dot is-${r.uid === myUid ? 'playing' : presence[r.uid] || 'offline'}`} aria-hidden="true" />
                  <div className="vv-friends-who">
                    <strong>
                      {r.isLeader && <LeaderHat />}
                      {r.uid === myUid ? `${r.name} (bạn)` : r.name}
                    </strong>
                    <span>
                      {r.isLeader ? 'Đội trưởng · ' : ''}
                      {r.uid === myUid ? 'Đang chơi' : presenceLabel(presence[r.uid] || 'offline')}
                      {r.uid !== myUid && myRoom && r.room === myRoom ? ' · cùng phòng' : ''}
                    </span>
                  </div>
                  {isLeader && r.uid !== myUid && (
                    <button type="button" className="vv-friends-btn" disabled={busy === `kick-${r.uid}`}
                      onClick={() => act(`kick-${r.uid}`, () => actions.kick(r.uid), `Đã mời ${r.name} ra khỏi đội.`)}>
                      Mời ra
                    </button>
                  )}
                </>
              ) : (
                <span className="vv-team-free">Còn chỗ</span>
              )}
            </li>
          ))}
        </ol>
        <div className="vv-team-actions">
          {isLeader && (
            <button type="button" className="vv-friends-btn is-primary" disabled={full}
              aria-expanded={picking} onClick={() => setPicking((v) => !v)}>
              Mời bạn
            </button>
          )}
          <button type="button" className="vv-friends-btn" disabled={busy === 'leave'}
            onClick={() => act('leave', () => actions.leave(), 'Bạn đã rời đội.')}>
            Rời đội
          </button>
        </div>
        {isLeader && picking && !full && (
          invitable.length === 0 ? (
            <p className="vv-friends-empty">Chưa có bạn nào đang trực tuyến để mời.</p>
          ) : (
            <ul className="vv-friends-list vv-team-pick">
              {invitable.map((f) => (
                <li key={f.uid} className="vv-friends-item">
                  <span className={`vv-friends-dot is-${f.status}`} aria-hidden="true" />
                  <div className="vv-friends-who"><strong>{f.name}</strong><span>{presenceLabel(f.status)}</span></div>
                  <button type="button" className="vv-friends-btn" disabled={busy === `inv-${f.uid}`}
                    onClick={() => act(`inv-${f.uid}`, () => actions.invite(f.uid), `Đã mời ${f.name}. Lời mời có hạn 5 phút.`)}>
                    Mời
                  </button>
                </li>
              ))}
            </ul>
          )
        )}
        {invites}
      </>
    );
  }

  const content = (
    <>
      {header}
      <div className="vv-friends-body">{body}</div>
      <p className="vv-friends-msg" role="status" aria-live="polite">
        {error ? <span className="vv-team-error">{errorText(error)}</span> : message}
      </p>
    </>
  );

  return (
    <div className="vv-friends-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <section className="vv-friends-panel is-game vv-team" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        {content}
      </section>
    </div>
  );
}
