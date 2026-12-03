// Dịch vụ chat: kênh vùng đảo, nhắn riêng 1-1, báo cáo (docs/specs/T21.md mục 4). Chỉ dùng OnlineStore.
import {
  CHAT_MIN_INTERVAL_MS,
  CHAT_PER_MINUTE,
  DEFAULT_ONLINE_CONFIG,
  NAME_MAX,
  REGION_IDS,
  REGION_RETENTION_MS,
  REPORT_REASONS,
  paths,
} from '../config.js';
import { filterChatText, sanitizeChatText, selectVisible } from '../logic/chatFilter.js';
import { createRateLimiter } from '../logic/rateLimit.js';
import { DEFAULT_DISPLAY_NAME } from './profileService.js';

const DM_PREVIEW_LEN = 60;
const PRUNE_BATCH = 20;
const REPORT_NOTE_MAX = 200;

const asMap = (v) => (v && typeof v === 'object' ? v : {});

/** Khóa cặp hội thoại: hai uid sắp tăng nối bằng '_'. */
export const pairIdOf = (a, b) => (String(a) < String(b) ? `${a}_${b}` : `${b}_${a}`);

const fail = (code, extra) => {
  const err = new Error(code);
  if (extra) Object.assign(err, extra);
  return err;
};

const toMessages = (value) => Object.entries(asMap(value))
  .filter(([, m]) => m && typeof m === 'object' && typeof m.text === 'string')
  .map(([id, m]) => ({ ...m, id }));

/**
 * @typedef {{ id:string, from:string, name?:string, text:string, at:number }} ChatMessage
 * @returns {ChatService} typedef ở docs/specs/T21.md mục 4
 */
export function createChatService(store, config = {}) {
  const historyLimit = Number.isFinite(config.chatHistory) && config.chatHistory > 0
    ? Math.floor(config.chatHistory)
    : DEFAULT_ONLINE_CONFIG.chatHistory;
  const limiter = createRateLimiter({ minIntervalMs: CHAT_MIN_INTERVAL_MS, perMinute: CHAT_PER_MINUTE });
  const prunedThisSession = new Set();

  const requireUid = () => {
    const uid = store.uid();
    if (!uid) throw fail('not_signed_in');
    return uid;
  };

  /** sanitize → empty → filter → limiter. Trả văn bản đã che. */
  const prepareText = (text) => {
    const clean = sanitizeChatText(text);
    if (!clean) throw fail('empty');
    const { text: filtered } = filterChatText(clean);
    const gate = limiter.check(store.now());
    if (!gate.ok) throw fail('too_fast', { retryInMs: gate.retryInMs });
    return filtered;
  };

  /** Theo dõi một kênh + danh sách chặn của mình, phát lại khi một trong hai đổi. */
  const watchChannel = (me, channelPath, cb) => {
    let active = true;
    let msgs;
    let blocks;
    const emit = () => {
      if (!active || msgs === undefined || blocks === undefined) return;
      cb(selectVisible(toMessages(msgs), { blocks: asMap(blocks), limit: historyLimit }));
    };
    const offs = [
      store.subscribe(channelPath, (v) => { msgs = v; emit(); }, { orderBy: 'key', limitToLast: historyLimit }),
      store.subscribe(paths.blocks(me), (v) => { blocks = v; emit(); }),
    ];
    return () => {
      active = false;
      offs.forEach((off) => off());
    };
  };

  const isTeamMember = async (teamId, uid) => {
    try {
      return Boolean(await store.get(paths.teamMembers(teamId, uid)));
    } catch {
      return false; // không đọc được (rules) = không là thành viên
    }
  };

  const service = {
    async sendRegion(regionId, text, name) {
      const me = requireUid();
      if (!REGION_IDS.includes(regionId)) throw fail('invalid_region');
      const body = prepareText(text);
      const displayName = sanitizeChatText(name).slice(0, NAME_MAX).trim() || DEFAULT_DISPLAY_NAME;
      const id = store.newKey(paths.regionChat(regionId));
      const ts = store.serverTimestamp();
      const at = store.now();
      await store.update({
        [paths.regionChat(regionId, id)]: { from: me, name: displayName, text: body, at: ts },
        [`${paths.chatMeta(me)}/lastMessageAt`]: ts,
      });
      limiter.record(store.now());
      return { id, from: me, name: displayName, text: body, at };
    },

    watchRegion(regionId, cb) {
      const me = store.uid();
      if (!me || !REGION_IDS.includes(regionId)) {
        queueMicrotask(() => cb([]));
        return () => {};
      }
      if (!prunedThisSession.has(regionId)) {
        prunedThisSession.add(regionId);
        service.pruneRegion(regionId).catch(() => {});
      }
      return watchChannel(me, paths.regionChat(regionId), cb);
    },

    /** T33 · kênh đội: chỉ thành viên đội gửi được; dùng chung bộ đếm tốc độ & chatMeta với kênh vùng/DM. */
    async sendTeam(teamId, text, name) {
      const me = requireUid();
      if (!teamId || !(await isTeamMember(teamId, me))) throw fail('not_member');
      const body = prepareText(text);
      const displayName = sanitizeChatText(name).slice(0, NAME_MAX).trim() || DEFAULT_DISPLAY_NAME;
      const id = store.newKey(paths.teamChat(teamId));
      const ts = store.serverTimestamp();
      const at = store.now();
      await store.update({
        [paths.teamChat(teamId, id)]: { from: me, name: displayName, text: body, at: ts },
        [`${paths.chatMeta(me)}/lastMessageAt`]: ts,
      });
      limiter.record(store.now());
      return { id, from: me, name: displayName, text: body, at };
    },

    /** T33 · theo dõi kênh đội. Không là thành viên → Error('not_member'), không gắn listener. */
    async watchTeam(teamId, cb) {
      const me = requireUid();
      if (!teamId || !(await isTeamMember(teamId, me))) throw fail('not_member');
      return watchChannel(me, paths.teamChat(teamId), cb);
    },

    async sendDm(otherUid, text) {
      const me = requireUid();
      if (!otherUid || otherUid === me) throw fail('not_friends');
      const [friend, myBlock] = await Promise.all([
        store.get(paths.friends(me, otherUid)),
        store.get(paths.blocks(me, otherUid)),
      ]);
      if (myBlock) throw fail('blocked');
      if (!friend) throw fail('not_friends');
      const body = prepareText(text);
      const pair = pairIdOf(me, otherUid);
      const id = store.newKey(paths.dm(pair));
      const ts = store.serverTimestamp();
      const at = store.now();
      const last = body.slice(0, DM_PREVIEW_LEN);
      await store.update({
        [paths.dm(pair, id)]: { from: me, text: body, at: ts },
        [paths.dmIndex(me, otherUid)]: { at: ts, from: me, last },
        [paths.dmIndex(otherUid, me)]: { at: ts, from: me, last },
        [`${paths.chatMeta(me)}/lastMessageAt`]: ts,
      });
      limiter.record(store.now());
      return { id, from: me, text: body, at };
    },

    watchDm(otherUid, cb) {
      const me = store.uid();
      if (!me || !otherUid || otherUid === me) {
        queueMicrotask(() => cb([]));
        return () => {};
      }
      return watchChannel(me, paths.dm(pairIdOf(me, otherUid)), cb);
    },

    watchConversations(cb) {
      const me = store.uid();
      if (!me) {
        queueMicrotask(() => cb([]));
        return () => {};
      }
      let active = true;
      let index;
      let reads;
      let blocks;
      const emit = () => {
        if (!active || index === undefined || reads === undefined || blocks === undefined) return;
        const readMap = asMap(reads);
        const blockMap = asMap(blocks);
        const list = Object.entries(asMap(index))
          .filter(([uid, v]) => v && typeof v === 'object' && !blockMap[uid])
          .map(([uid, v]) => {
            const at = Number(v.at) || 0;
            const readAt = Number(readMap[uid]) || 0;
            return {
              uid,
              at,
              from: typeof v.from === 'string' ? v.from : '',
              last: typeof v.last === 'string' ? v.last : '',
              unread: v.from !== me && at > readAt,
            };
          })
          .sort((x, y) => y.at - x.at);
        cb(list);
      };
      const offs = [
        store.subscribe(paths.dmIndex(me), (v) => { index = v; emit(); }),
        store.subscribe(paths.dmRead(me), (v) => { reads = v; emit(); }),
        store.subscribe(paths.blocks(me), (v) => { blocks = v; emit(); }),
      ];
      return () => {
        active = false;
        offs.forEach((off) => off());
      };
    },

    async markRead(otherUid) {
      const me = requireUid();
      if (!otherUid) return;
      await store.set(paths.dmRead(me, otherUid), store.serverTimestamp());
    },

    async report(r = {}) {
      const me = requireUid();
      if (!REPORT_REASONS.includes(r.reason)) throw fail('invalid_reason');
      const record = {
        target: String(r.target ?? '').slice(0, 128),
        channel: String(r.channel ?? '').slice(0, 64),
        messageId: String(r.messageId ?? '').slice(0, 64),
        text: String(r.text ?? '').slice(0, 240),
        reason: r.reason,
        at: store.serverTimestamp(),
      };
      if (typeof r.note === 'string' && r.note.trim()) record.note = r.note.trim().slice(0, REPORT_NOTE_MAX);
      const id = store.newKey(paths.reports(me));
      await store.set(paths.reports(me, id), record);
      return id;
    },

    async pruneRegion(regionId) {
      requireUid();
      if (!REGION_IDS.includes(regionId)) throw fail('invalid_region');
      const cutoff = store.now() - REGION_RETENTION_MS;
      const old = await store.get(paths.regionChat(regionId), { orderBy: 'at', endAt: cutoff, limitToFirst: PRUNE_BATCH });
      const updates = {};
      let count = 0;
      for (const [id, m] of Object.entries(asMap(old))) {
        if (count >= PRUNE_BATCH) break;
        if (m && typeof m.at === 'number' && m.at < cutoff) {
          updates[paths.regionChat(regionId, id)] = null;
          count += 1;
        }
      }
      if (count) await store.update(updates);
      return count;
    },
  };
  return service;
}
