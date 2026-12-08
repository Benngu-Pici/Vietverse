// Ô Ăn Quan — luật chơi thuần (không React/three), dùng chung cho cảnh 3D và test headless.
//
// Bàn 12 ô theo vòng: 0 = quan trái, 1..5 = dân của người chơi 0 (hàng dưới, trái→phải),
// 6 = quan phải, 7..11 = dân của người chơi 1 (hàng trên, phải→trái). Hướng +1 đi theo chỉ số tăng.
// Mỗi ô: { dan: số sỏi dân, quan: 0|1 }. Mỗi quan tính QUAN_VALUE điểm, mỗi sỏi dân 1 điểm.

export const CELL_COUNT = 12;
export const QUAN_CELLS = Object.freeze([0, 6]);
export const QUAN_VALUE = 10;
export const DAN_PER_CELL = 5;
export const SIDE_CELLS = Object.freeze([Object.freeze([1, 2, 3, 4, 5]), Object.freeze([7, 8, 9, 10, 11])]);
const MAX_PICKUPS = 120; // chặn vòng lặp vô hạn hiếm gặp

export const wrapCell = (i) => ((i % CELL_COUNT) + CELL_COUNT) % CELL_COUNT;
export const isQuanCell = (i) => i === 0 || i === 6;
export const ownerOf = (i) => (i >= 1 && i <= 5 ? 0 : i >= 7 && i <= 11 ? 1 : null);
export const stonesAt = (cells, i) => cells[i].dan + cells[i].quan;

/** Ván mới. `turn` = người đi trước (0 = bạn). */
export function createGame({ turn = 0 } = {}) {
  const cells = Array.from({ length: CELL_COUNT }, (_, i) => (isQuanCell(i) ? { dan: 0, quan: 1 } : { dan: DAN_PER_CELL, quan: 0 }));
  return {
    cells,
    captured: [{ dan: 0, quan: 0 }, { dan: 0, quan: 0 }],
    debt: [0, 0], // số sỏi đã vay của đối phương (trả lại khi tính điểm)
    turn,
    over: false,
    winner: null, // 0 | 1 | 'draw'
    moves: 0,
  };
}

export function cloneGame(s) {
  return {
    ...s,
    cells: s.cells.map((c) => ({ dan: c.dan, quan: c.quan })),
    captured: s.captured.map((c) => ({ dan: c.dan, quan: c.quan })),
    debt: [...s.debt],
  };
}

/** Điểm hiện tại (đã trừ nợ, cộng phần cho vay). */
export function scoreOf(s, player) {
  const c = s.captured[player];
  const other = 1 - player;
  return c.dan + c.quan * QUAN_VALUE - s.debt[player] + s.debt[other];
}

export function totalStones(s) {
  let n = 0;
  for (const c of s.cells) n += c.dan + c.quan * QUAN_VALUE;
  for (const c of s.captured) n += c.dan + c.quan * QUAN_VALUE;
  return n;
}

export function legalMoves(s, player = s.turn) {
  if (s.over || player !== s.turn) return [];
  const out = [];
  for (const cell of SIDE_CELLS[player]) {
    if (s.cells[cell].dan > 0) {
      out.push({ cell, dir: 1 });
      out.push({ cell, dir: -1 });
    }
  }
  return out;
}

function finishIfOver(s, events) {
  const quanGone = QUAN_CELLS.every((i) => stonesAt(s.cells, i) === 0);
  if (!quanGone || s.over) return;
  // Tàn cuộc: sỏi còn lại bên nào thuộc về bên đó.
  const collect = [];
  for (const player of [0, 1]) {
    for (const cell of SIDE_CELLS[player]) {
      const dan = s.cells[cell].dan;
      if (dan > 0) {
        s.captured[player].dan += dan;
        s.cells[cell].dan = 0;
        collect.push({ player, cell, dan });
      }
    }
  }
  s.over = true;
  const a = scoreOf(s, 0);
  const b = scoreOf(s, 1);
  s.winner = a > b ? 0 : b > a ? 1 : 'draw';
  events.push({ type: 'end', reason: 'quan', collect, scores: [a, b] });
}

/**
 * Đi một nước. Không đổi `state` gốc.
 * @returns {{ state:object, events:Array<object>, gained:number }}
 *   events: pick{cell,n} · drop{cell} · capture{player,cell,dan,quan} · stop{reason} · end{...}
 */
export function playMove(state, cell, dir) {
  if (state.over) throw new Error('game_over');
  const player = state.turn;
  if (ownerOf(cell) !== player) throw new Error('not_your_cell');
  if (dir !== 1 && dir !== -1) throw new Error('bad_dir');
  if (state.cells[cell].dan <= 0) throw new Error('empty_cell');

  const s = cloneGame(state);
  const before = scoreOf(s, player);
  const events = [];
  const cells = s.cells;
  let pos = cell;
  let hand = cells[cell].dan;
  cells[cell].dan = 0;
  events.push({ type: 'pick', cell, n: hand });
  let pickups = 0;

  for (;;) {
    while (hand > 0) {
      pos = wrapCell(pos + dir);
      cells[pos].dan += 1;
      hand -= 1;
      events.push({ type: 'drop', cell: pos });
    }
    const next = wrapCell(pos + dir);
    if (stonesAt(cells, next) > 0) {
      if (isQuanCell(next)) {
        events.push({ type: 'stop', reason: 'quan', cell: next });
        break;
      }
      pickups += 1;
      if (pickups > MAX_PICKUPS) {
        events.push({ type: 'stop', reason: 'guard' });
        break;
      }
      hand = cells[next].dan;
      cells[next].dan = 0;
      pos = next;
      events.push({ type: 'pick', cell: next, n: hand });
      continue;
    }
    // Ô kế tiếp trống: ô sau nó có sỏi thì ăn, rồi xét tiếp chuỗi "trống – có".
    let empty = next;
    let target = wrapCell(empty + dir);
    if (stonesAt(cells, target) === 0) {
      events.push({ type: 'stop', reason: 'two-empty', cell: empty });
      break;
    }
    let ate = 0;
    while (stonesAt(cells, empty) === 0 && stonesAt(cells, target) > 0 && ate < CELL_COUNT) {
      const { dan, quan } = cells[target];
      s.captured[player].dan += dan;
      s.captured[player].quan += quan;
      cells[target].dan = 0;
      cells[target].quan = 0;
      events.push({ type: 'capture', player, cell: target, dan, quan });
      ate += 1;
      empty = wrapCell(target + dir);
      target = wrapCell(empty + dir);
    }
    events.push({ type: 'stop', reason: 'captured' });
    break;
  }

  s.moves += 1;
  s.turn = 1 - player;
  finishIfOver(s, events);
  return { state: s, events, gained: scoreOf(s, player) - before };
}

/**
 * Chuẩn bị lượt cho `state.turn`: hết sỏi bên mình thì rải 5 sỏi (lấy từ phần đã ăn, thiếu thì vay đối phương).
 * Không đủ để rải thì tàn cuộc. @returns {{ state, events }}
 */
export function beginTurn(state) {
  if (state.over) return { state, events: [] };
  const player = state.turn;
  const side = SIDE_CELLS[player];
  if (side.some((i) => state.cells[i].dan > 0)) return { state, events: [] };
  const s = cloneGame(state);
  const events = [];
  const other = 1 - player;
  const own = Math.min(side.length, s.captured[player].dan);
  const borrowed = side.length - own;
  if (borrowed > s.captured[other].dan) {
    // Không ai còn đủ sỏi: kết thúc, thu phần còn lại.
    const collect = [];
    for (const p of [0, 1]) {
      for (const cell of SIDE_CELLS[p]) {
        const dan = s.cells[cell].dan;
        if (dan > 0) {
          s.captured[p].dan += dan;
          s.cells[cell].dan = 0;
          collect.push({ player: p, cell, dan });
        }
      }
    }
    // Sỏi còn trong ô quan (nếu có) ở lại trên bàn, không tính cho ai.
    s.over = true;
    const a = scoreOf(s, 0);
    const b = scoreOf(s, 1);
    s.winner = a > b ? 0 : b > a ? 1 : 'draw';
    events.push({ type: 'end', reason: 'no-stones', collect, scores: [a, b] });
    return { state: s, events };
  }
  s.captured[player].dan -= own;
  s.captured[other].dan -= borrowed;
  s.debt[player] += borrowed;
  for (const cell of side) s.cells[cell].dan = 1;
  events.push({ type: 'refill', player, cells: [...side], own, borrowed });
  return { state: s, events };
}

/**
 * Áp một sự kiện lên bản hiển thị (cùng cấu trúc với state + `hand`), dùng cho hoạt cảnh từng bước.
 * Phát lại toàn bộ events của playMove/beginTurn từ state cũ sẽ ra đúng state mới (đã kiểm trong test).
 */
export function applyEvent(view, ev) {
  const v = view;
  switch (ev.type) {
    case 'pick':
      v.cells[ev.cell].dan -= ev.n;
      v.hand = (v.hand || 0) + ev.n;
      break;
    case 'drop':
      v.cells[ev.cell].dan += 1;
      v.hand -= 1;
      break;
    case 'capture':
      v.cells[ev.cell].dan -= ev.dan;
      v.cells[ev.cell].quan -= ev.quan;
      v.captured[ev.player].dan += ev.dan;
      v.captured[ev.player].quan += ev.quan;
      break;
    case 'refill': {
      v.captured[ev.player].dan -= ev.own;
      v.captured[1 - ev.player].dan -= ev.borrowed;
      v.debt[ev.player] += ev.borrowed;
      for (const cell of ev.cells) v.cells[cell].dan += 1;
      break;
    }
    case 'end':
      for (const c of ev.collect) {
        v.cells[c.cell].dan -= c.dan;
        v.captured[c.player].dan += c.dan;
      }
      break;
    default:
      break;
  }
  return v;
}

/**
 * Dân làng chọn nước: tham lam 2 lớp (được bao nhiêu − 0,6 × nước đáp tốt nhất của đối phương).
 * @param {object} state @param {{ rng?:()=>number, level?:'de'|'vua' }} opt
 */
export function chooseAiMove(state, { rng = Math.random, level = 'vua' } = {}) {
  const moves = legalMoves(state);
  if (!moves.length) return null;
  let best = null;
  for (const m of moves) {
    const { state: after, gained } = playMove(state, m.cell, m.dir);
    let reply = 0;
    if (level !== 'de' && !after.over) {
      const prepared = beginTurn(after).state;
      for (const r of legalMoves(prepared)) {
        const g = playMove(prepared, r.cell, r.dir).gained;
        if (g > reply) reply = g;
      }
    }
    const noise = rng() * (level === 'de' ? 4 : 0.8);
    const value = gained - 0.6 * reply + noise;
    if (!best || value > best.value) best = { ...m, value };
  }
  return { cell: best.cell, dir: best.dir };
}
