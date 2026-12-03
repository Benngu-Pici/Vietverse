// Ghép Thẻ Đối Kháng 2 người (docs/specs/T35.md mục 4 & mục 8). Nạp lười qua MATCH_VIEWS.duel trong MatchLobby.
// Chỉ dùng ảnh thumb (mặt ngửa) và backThumb (mặt úp) — không dùng ảnh bản lớn. Văn bản người dùng chỉ render bằng text node.
// Trạng thái bàn = chơi lại toàn bộ nước đi (replayDuel) từ match.duel.moves nên hai bên luôn thấy cùng bàn, cùng điểm.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DECK_CARDS } from '../../game/content/cardCatalog.js';
import {
  DUEL_CARDS,
  DUEL_PAIRS,
  DUEL_REVEAL_MS,
  DUEL_TURN_MS,
  createDuelPlugin,
} from '../../online/logic/cardDuel.js';
import './CardDuelGame.css';

const TICK_MS = 250;
const PLAYER_COLORS = ['#8E191B', '#235C47']; // son · lục (theo thứ tự đi trong roster)
const ERROR_TEXT = {
  not_your_turn: 'Chưa tới lượt của bạn.',
  stale_index: 'Bàn vừa thay đổi, chọn lại nhé.',
  already_matched: 'Lá này đã được ghép.',
  same_card: 'Hãy chọn hai lá khác nhau.',
  out_of_range: 'Lá không hợp lệ.',
  too_early_pass: 'Đối thủ vẫn còn thời gian.',
  game_over: 'Ván đã kết thúc.',
  too_late: 'Đã hết giờ ván.',
  too_early: 'Ván chưa bắt đầu.',
  not_in_roster: 'Bạn đang xem trận, chưa tham gia.',
};
const CARD_BY_ID = new Map(DECK_CARDS.map((c) => [c.id, c]));
// Mặt úp dùng CHUNG một ảnh cho mọi ô (mỗi lá có mặt sau riêng → dùng riêng sẽ lộ vị trí cặp).
// Lá 'thuong' có mặt sau riêng in mô tả (vd. do-0) → lấy mặt lưng chung của lá phép/đặc biệt.
const COMMON_BACK = DECK_CARDS.find((c) => c && c.type !== 'thuong' && c.backThumb)?.backThumb || '';

/**
 * @param {{ match:object, now:number, nowFn?:()=>number, me:{uid:string,name?:string}|string, phase?:string,
 *           submitDuelMove:(pick:{a:number,b:number}|{pass:true}, plugin?:object)=>Promise<void> }} props
 */
export default function CardDuelGame({ match, now, nowFn, me, submitDuelMove }) {
  const myUid = typeof me === 'string' ? me : me?.uid;
  const seed = Number(match?.seed) || 0;
  const startAt = Number(match?.startAt) || 0;
  const plugin = useMemo(() => createDuelPlugin(DECK_CARDS), []);
  const layout = useMemo(() => plugin.layoutOf(seed), [plugin, seed]);
  const st = useMemo(() => (match ? plugin.stateOf(match) : null), [plugin, match]);
  const [t, setT] = useState(() => (nowFn ? nowFn() : Number(now) || 0));
  const [sel, setSel] = useState(null); // { n, i } — lá thứ nhất đang lật cục bộ
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!nowFn) return undefined;
    setT(nowFn());
    const id = setInterval(() => setT(nowFn()), TICK_MS);
    return () => clearInterval(id);
  }, [nowFn]);
  useEffect(() => {
    if (!nowFn) setT(Number(now) || 0);
  }, [nowFn, now]);

  // Bàn đổi (có nước mới) → bỏ lá đang chọn dở và thông báo lỗi cũ.
  const stN = st ? st.n : 0;
  useEffect(() => {
    setSel(null);
    setNote('');
  }, [stN]);

  if (!st) return <p className="vv-friends-empty">Đang tải bàn…</p>;

  const players = match?.players || {};
  const roster = st.roster;
  const inRoster = Boolean(myUid && roster.includes(myUid));
  const nameOf = (uid) => (uid === myUid ? 'Bạn' : players[uid]?.n || 'Nhà Khám Phá');
  const colorOf = (uid) => PLAYER_COLORS[Math.max(0, roster.indexOf(uid))] || PLAYER_COLORS[0];

  const before = t < startAt;
  const last = st.last && st.last.pass !== true ? st.last : null;
  const revealing = Boolean(last && t < Number(last.at) + DUEL_REVEAL_MS);
  const elapsed = Math.max(0, t - st.turnSince);
  // Rules RTDB đo 20 s từ duel/turn/at (ghi sau moves/{n}.at) → nút "Bỏ qua" chờ theo mốc muộn hơn.
  const passSince = Math.max(Number(st.turnSince) || 0, Number(match?.duel?.turn?.at) || 0);
  const passElapsed = Math.max(0, t - passSince);
  const turnLeft = Math.max(0, Math.ceil((DUEL_TURN_MS - elapsed) / 1000));
  const myTurn = inRoster && st.turn === myUid;
  const canPick = myTurn && !before && !st.done && !revealing && !busy;
  const canPass = inRoster && !myTurn && !before && !st.done && !busy && passElapsed >= DUEL_TURN_MS;
  const firstSel = sel && sel.n === st.n ? sel.i : null;

  const send = (pick) => {
    setBusy(true);
    setNote('');
    Promise.resolve(submitDuelMove?.(pick, plugin))
      .catch((err) => {
        if (mountedRef.current) setNote(ERROR_TEXT[err?.message] || 'Chưa gửi được nước đi. Thử lại nhé.');
      })
      .finally(() => {
        if (!mountedRef.current) return;
        setBusy(false);
        setSel(null);
      });
  };

  const pickCard = (i) => {
    if (!canPick || st.matched[i] !== undefined) return;
    if (firstSel === null) {
      setNote('');
      setSel({ n: st.n, i });
      return;
    }
    // Không cho úp lại lá thứ nhất (chống xem trộm cả bàn trong một lượt).
    if (firstSel === i) return;
    send({ a: firstSel, b: i });
  };

  let status;
  if (before) status = `Ván bắt đầu sau ${Math.max(1, Math.ceil((startAt - t) / 1000))} giây…`;
  else if (st.done) status = 'Hết cặp · đang chờ chủ trận chốt kết quả…';
  else if (revealing) status = st.lastHit ? `${nameOf(last.by)} ghép trúng một cặp!` : `${nameOf(last.by)} lật trượt.`;
  else if (myTurn) status = `Lượt của bạn · ${turnLeft} s`;
  else status = `Lượt của ${nameOf(st.turn)} · ${turnLeft} s`;

  return (
    <div className="vv-duel">
      <div className="vv-duel-top">
        <p className="vv-duel-title">Ghép Thẻ · {DUEL_PAIRS} cặp</p>
        <ul className="vv-duel-scores" aria-label="Số cặp đã ghép">
          {roster.map((uid) => (
            <li key={uid} className={uid === st.turn && !st.done ? 'is-turn' : ''} style={{ '--vv-duel-color': colorOf(uid) }}>
              <span className="vv-duel-dot" aria-hidden="true" />
              <span className="vv-duel-name">{nameOf(uid)}</span>
              <strong>{st.pairs[uid] || 0}</strong>
            </li>
          ))}
        </ul>
      </div>

      <div className="vv-duel-grid" role="group" aria-label={`Bàn ${DUEL_CARDS} lá úp`}>
        {layout.map((id, i) => {
          const card = CARD_BY_ID.get(id);
          const owner = st.matched[i];
          const shown = owner !== undefined || firstSel === i || (revealing && (last.a === i || last.b === i));
          const name = card?.name || 'Lá bài';
          let cls = 'vv-duel-tile';
          if (shown) cls += ' is-up';
          if (owner !== undefined) cls += ' is-matched';
          if (firstSel === i) cls += ' is-picked';
          const src = shown ? card?.thumb || COMMON_BACK : COMMON_BACK;
          return (
            <button key={i} type="button" className={cls}
              style={owner !== undefined ? { '--vv-duel-color': colorOf(owner) } : undefined}
              disabled={!canPick || owner !== undefined || firstSel === i}
              aria-pressed={firstSel === i}
              aria-label={shown ? `${name}${owner !== undefined ? ` · ${nameOf(owner)} đã ghép` : ''}` : `Lá úp số ${i + 1}`}
              onClick={() => pickCard(i)}>
              <img src={src} alt={shown ? name : 'Mặt sau lá bài'} width="64" height="90" loading="lazy" decoding="async" draggable="false" />
            </button>
          );
        })}
      </div>

      <p className="vv-duel-status" role="status" aria-live="polite">
        {note || status}
        {!note && myTurn && canPick && (firstSel === null ? ' · chọn lá thứ nhất' : ' · chọn lá thứ hai')}
      </p>
      {canPass && (
        <div className="vv-team-actions">
          <button type="button" className="vv-friends-btn is-primary" onClick={() => send({ pass: true })}>
            Bỏ qua lượt đối thủ
          </button>
        </div>
      )}
    </div>
  );
}
