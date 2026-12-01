import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { get, ref, runTransaction, update } from 'firebase/database';
import { auth, rtdb } from '../../config/firebase';
import { CHAPTERS } from '../content/chapters';

const STORAGE_KEY = 'vietverse.harbor.progress.v1';

export const REWARD_PER_CARD = { coins: 20, exp: 40, hints: 1 };
export const NIGHT_CLUE_BONUS_HINTS = 3;

const EMPTY_STATE = {
  rubbings: {}, // { hanoi: true, danang: true, saigon: true }
  solved: {},   // { hanoi: true, ... } (woodblock ready to stamp at Xưởng In)
  printed: {},  // { hanoi: true, ... } (minted card + world restored)
  claimed: {},  // anti-double-claim receipt for Firebase RTDB coins/EXP
  nightBonusClaimed: false,
  hints: 3,
  coinsEarned: 0,
  expEarned: 0,
};

function sanitize(raw) {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_STATE };
  return {
    rubbings: { ...(raw.rubbings || {}) },
    solved: { ...(raw.solved || {}) },
    printed: { ...(raw.printed || {}) },
    claimed: { ...(raw.claimed || {}) },
    nightBonusClaimed: Boolean(raw.nightBonusClaimed),
    hints: typeof raw.hints === 'number' && Number.isFinite(raw.hints) ? Math.max(0, raw.hints) : 3,
    coinsEarned: typeof raw.coinsEarned === 'number' ? raw.coinsEarned : 0,
    expEarned: typeof raw.expEarned === 'number' ? raw.expEarned : 0,
  };
}

function readLocal() {
  try {
    return sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return { ...EMPTY_STATE };
  }
}

function writeLocal(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota
  }
}

function mergeProgress(localState, remoteState) {
  const l = sanitize(localState);
  const r = sanitize(remoteState);
  const rubbings = { ...l.rubbings, ...r.rubbings };
  const solved = { ...l.solved, ...r.solved };
  const printed = { ...l.printed, ...r.printed };
  const claimed = { ...l.claimed, ...r.claimed };
  return {
    rubbings,
    solved,
    printed,
    claimed,
    nightBonusClaimed: l.nightBonusClaimed || r.nightBonusClaimed,
    hints: Math.max(l.hints, r.hints),
    coinsEarned: Math.max(l.coinsEarned, r.coinsEarned),
    expEarned: Math.max(l.expEarned, r.expEarned),
  };
}

export function useHarborProgress() {
  const [progress, setProgress] = useState(readLocal);
  const [userInfo, setUserInfo] = useState({ uid: null, name: 'Nhà Khám Phá', coins: 0, exp: 0 });
  const [notice, setNotice] = useState(null);

  const pushNotice = useCallback((title, body) => {
    const id = Date.now() + Math.random();
    setNotice({ id, title, body });
    setTimeout(() => {
      setNotice((curr) => (curr && curr.id === id ? null : curr));
    }, 4400);
  }, []);

  // Sync with Firebase Auth + RTDB players/{uid}
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setUserInfo({ uid: null, name: 'Nhà Khám Phá', coins: 0, exp: 0 });
        return;
      }
      try {
        const playerRef = ref(rtdb, `players/${user.uid}`);
        const snap = await get(playerRef);
        const data = snap.val() || {};
        setUserInfo({
          uid: user.uid,
          name: data.name || user.displayName || 'Nhà Khám Phá',
          coins: data.coins || 0,
          exp: data.exp || 0,
        });
        if (data.harborProgress) {
          setProgress((prev) => {
            const merged = mergeProgress(prev, data.harborProgress);
            writeLocal(merged);
            return merged;
          });
        }
      } catch {
        setUserInfo({
          uid: user.uid,
          name: user.displayName || 'Nhà Khám Phá',
          coins: 0,
          exp: 0,
        });
      }
    });
    return () => unsub();
  }, []);

  const persistRemote = useCallback((next, uid) => {
    if (!uid) return;
    update(ref(rtdb, `players/${uid}`), { harborProgress: next }).catch(() => {});
  }, []);

  // Record a discovered Night Memory Ink rubbing (grants +3 Dragon Hints once all 3 are found!)
  const recordRubbing = useCallback(
    (chapterId) => {
      setProgress((prev) => {
        if (prev.rubbings[chapterId]) return prev;
        const rubbings = { ...prev.rubbings, [chapterId]: true };
        const foundCount = CHAPTERS.filter((c) => rubbings[c.id]).length;
        let hints = prev.hints;
        let nightBonusClaimed = prev.nightBonusClaimed;
        if (foundCount === CHAPTERS.length && !nightBonusClaimed) {
          nightBonusClaimed = true;
          hints += NIGHT_CLUE_BONUS_HINTS;
          pushNotice(
            'Khai mở đủ 3 Dấu Mực Ẩn!',
            `Rồng Hồng tặng bạn +${NIGHT_CLUE_BONUS_HINTS} lượt Hỏi Rồng Hồng cho hành trình.`
          );
        } else {
          pushNotice('Đã lưu Dấu Mực Ẩn', `Thu thập được ${foundCount}/${CHAPTERS.length} dấu tích ban đêm.`);
        }
        const next = { ...prev, rubbings, hints, nightBonusClaimed };
        writeLocal(next);
        persistRemote(next, userInfo.uid);
        return next;
      });
    },
    [persistRemote, pushNotice, userInfo.uid]
  );

  // Mark a station's challenge as solved (earns carved woodblock to bring to Xưởng In)
  const recordSolved = useCallback(
    (chapterId) => {
      setProgress((prev) => {
        if (prev.solved[chapterId]) return prev;
        const next = {
          ...prev,
          solved: { ...prev.solved, [chapterId]: true },
        };
        writeLocal(next);
        persistRemote(next, userInfo.uid);
        return next;
      });
    },
    [persistRemote, userInfo.uid]
  );

  // Mint card at Xưởng In (awards coins/EXP once per chapter with RTDB transaction safety)
  const recordPrinted = useCallback(
    async (chapterId) => {
      let grantedNow = false;
      setProgress((prev) => {
        const alreadyClaimed = Boolean(prev.claimed[chapterId]);
        grantedNow = !alreadyClaimed;
        const next = {
          ...prev,
          solved: { ...prev.solved, [chapterId]: true },
          printed: { ...prev.printed, [chapterId]: true },
          claimed: { ...prev.claimed, [chapterId]: true },
          hints: prev.hints + (alreadyClaimed ? 0 : REWARD_PER_CARD.hints),
          coinsEarned: prev.coinsEarned + (alreadyClaimed ? 0 : REWARD_PER_CARD.coins),
          expEarned: prev.expEarned + (alreadyClaimed ? 0 : REWARD_PER_CARD.exp),
        };
        writeLocal(next);
        return next;
      });

      const uid = userInfo.uid;
      if (uid) {
        try {
          const playerRef = ref(rtdb, `players/${uid}`);
          const res = await runTransaction(playerRef, (current) => {
            const p = current || { coins: 0, exp: 0 };
            const hp = sanitize(p.harborProgress);
            const firstTime = !hp.claimed[chapterId];
            hp.solved[chapterId] = true;
            hp.printed[chapterId] = true;
            hp.claimed[chapterId] = true;
            if (firstTime) {
              hp.hints += REWARD_PER_CARD.hints;
              hp.coinsEarned += REWARD_PER_CARD.coins;
              hp.expEarned += REWARD_PER_CARD.exp;
              p.coins = (p.coins || 0) + REWARD_PER_CARD.coins;
              p.exp = (p.exp || 0) + REWARD_PER_CARD.exp;
            }
            p.harborProgress = hp;
            return p;
          });
          const val = res.snapshot?.val();
          if (val) {
            setUserInfo((prev) => ({
              ...prev,
              coins: val.coins || prev.coins,
              exp: val.exp || prev.exp,
            }));
          }
        } catch {
          // Offline or permission fallback already saved locally
        }
      }
      return grantedNow;
    },
    [userInfo.uid]
  );

  // Spend 1 Dragon Hint
  const spendHint = useCallback(() => {
    let ok = false;
    setProgress((prev) => {
      if (prev.hints <= 0) return prev;
      ok = true;
      const next = { ...prev, hints: prev.hints - 1 };
      writeLocal(next);
      persistRemote(next, userInfo.uid);
      return next;
    });
    return ok;
  }, [persistRemote, userInfo.uid]);

  const printedCount = CHAPTERS.filter((c) => progress.printed[c.id]).length;
  const solvedCount = CHAPTERS.filter((c) => progress.solved[c.id]).length;
  const rubbingCount = CHAPTERS.filter((c) => progress.rubbings[c.id]).length;
  const readyToPrintIds = CHAPTERS.filter((c) => progress.solved[c.id] && !progress.printed[c.id]).map((c) => c.id);

  return {
    progress,
    userInfo,
    notice,
    printedCount,
    solvedCount,
    rubbingCount,
    readyToPrintIds,
    recordRubbing,
    recordSolved,
    recordPrinted,
    spendHint,
    pushNotice,
  };
}
