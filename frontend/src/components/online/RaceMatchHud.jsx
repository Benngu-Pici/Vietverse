// HUD Đua Thuyền Hoa Đăng nhiều người (docs/specs/T26.md mục 4). DOM thuần, không thêm draw call.
// Đặt góc trên giữa, không che minimap/joystick. Văn bản người dùng chỉ render bằng text node.
import React, { useEffect, useState } from 'react';
import { RACE_MATCH_GATES, liveStandings } from '../../online/logic/raceMatch.js';
import './online.css';

const GO_MS = 1200; // hiện "Chèo!" trong 1,2 s đầu

/**
 * @param {{ match:object|null, now:number, me:{uid:string}|string, phase:string, nowFn?:()=>number }} props
 * `nowFn` (tùy chọn): HUD tự cập nhật 4 lần/s bằng đồng hồ riêng thay vì bắt GameRoute render lại.
 */
export default function RaceMatchHud({ match, now, me, phase, nowFn }) {
  const [tickNow, setTickNow] = useState(() => (nowFn ? nowFn() : 0));
  useEffect(() => {
    if (!nowFn) return undefined;
    const t = setInterval(() => setTickNow(nowFn()), 250);
    return () => clearInterval(t);
  }, [nowFn]);
  if (!match) return null;
  const myUid = typeof me === 'string' ? me : me?.uid;
  const startAt = Number(match.startAt) || 0;
  const endAt = Number(match.endAt) || 0;
  const t = nowFn ? tickNow : Number(now) || 0;
  const stage = nowFn ? (t < startAt ? 'countdown' : t < endAt ? 'playing' : 'finishing') : phase;
  const standings = liveStandings(match);
  const mine = standings.find((row) => row.uid === myUid) || null;
  const players = match.players || {};
  const nameOf = (uid) => (uid === myUid ? 'Bạn' : players[uid]?.n || 'Nhà Khám Phá');

  let headline;
  if (stage === 'countdown') {
    headline = <span className="vv-race-count" aria-hidden="true">{Math.max(1, Math.ceil((startAt - t) / 1000))}</span>;
  } else if (stage === 'playing' && t - startAt < GO_MS) {
    headline = <span className="vv-race-count is-go">Chèo!</span>;
  } else {
    headline = null;
  }

  const gates = mine ? mine.s : 0;
  const remain = Math.max(0, Math.ceil((endAt - t) / 1000));

  return (
    <section className="vv-match vv-race-hud" aria-label="Đua Thuyền Hoa Đăng nhiều người">
      {headline}
      <p className="vv-race-line">
        {stage === 'finishing'
          ? `Về đích · ${gates}/${RACE_MATCH_GATES} cổng · chờ chủ trận chốt kết quả`
          : `Cổng ${gates}/${RACE_MATCH_GATES} · Còn ${stage === 'countdown' ? Math.round((endAt - startAt) / 1000) : remain} s${mine && standings.length > 1 ? ` · Hạng tạm ${mine.r}/${standings.length}` : ''}`}
      </p>
      <p className="vv-chat-sr" aria-live="polite">{stage === 'countdown' ? 'Chuẩn bị xuất phát' : `Cổng ${gates} trên ${RACE_MATCH_GATES}`}</p>
      {standings.length > 1 && (
        <ol className="vv-race-top">
          {standings.slice(0, 3).map((row) => (
            <li key={row.uid} className={row.uid === myUid ? 'is-me' : ''}>
              <span>{row.r}.</span> <span className="vv-race-name">{nameOf(row.uid)}</span> <span>{row.s}/{RACE_MATCH_GATES}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
