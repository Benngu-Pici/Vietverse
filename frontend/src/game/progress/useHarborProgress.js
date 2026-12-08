import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { onValue, ref, runTransaction } from 'firebase/database';
import { auth, rtdb } from '../../config/firebase.js';
import { canAccessMistIsland, CHAPTERS, HERITAGE_SEALS, MIST_SHRINE_SEAL } from '../content/chapters.js';
import { FISHING_LOOT_BY_ID } from '../content/fishing.js';
import { RACE_REWARD, RACE_SECONDS } from '../content/boatRace.js';
import { EMPTY_SHOP, applyShopAction, sanitizeShop } from '../content/shopItems.js';
import { TREASURES, TREASURE_BY_ID } from '../content/treasures.js';
import { advanceOnboarding, getOnboardingStep, ONBOARDING_STEPS } from '../content/onboarding.js';
import { CARD_REWARD, NIGHT_HINTS } from '../content/economy.js';
import { localDay, recordErrand } from '../content/dailyErrands.js';
import { readCultureNote } from '../content/cultureNotes.js';
import { DEMO_STORAGE_KEY, demoProgress } from '../content/demoScript.js';

const STORAGE_KEY = 'vietverse.harbor.progress.v1';
const MIGRATION_KEY = `${STORAGE_KEY}.legacyOwner`;
const GUEST_SHOP_KEY = 'vietverse.harbor.guest.shop.v1';
const GUEST = { uid: null, name: 'Nhà Khám Phá', coins: 0, exp: 0, shop: EMPTY_SHOP, wallet: 'ready' };

export const REWARD_PER_CARD = CARD_REWARD;
export const NIGHT_CLUE_BONUS_HINTS = NIGHT_HINTS;

const EMPTY_STATE = {
  onboardingStep: null,
  onboardingDone: false,
  cultureRead: {},
  dailyErrands: null,
  rubbings: {}, // { hanoi: true, danang: true, saigon: true }
  solved: {},   // { hanoi: true, ... } (woodblock ready to stamp at Xưởng In)
  printed: {},  // { hanoi: true, ... } (minted card + world restored)
  claimed: {},  // anti-double-claim receipt for Firebase RTDB coins/EXP
  treasuresFound: {},
  mapFragments: {},
  puzzleSteps: {},
  heritageSeals: {},
  placedSeals: {},
  lighthouseLit: false,
  fishingHauls: {},
  raceWins: {},
  bestRaceSec: null,
  shop: EMPTY_SHOP,
  nightBonusClaimed: false,
  hints: 3,
  coinsEarned: 0,
  expEarned: 0,
};

function sanitize(raw) {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_STATE };
  return {
    onboardingStep: Number.isInteger(raw.onboardingStep)
      ? Math.max(0, Math.min(ONBOARDING_STEPS.length, raw.onboardingStep)) : null,
    onboardingDone: raw.onboardingDone === true,
    cultureRead: { ...raw.cultureRead },
    dailyErrands: raw.dailyErrands?.day && Array.isArray(raw.dailyErrands.tasks) ? raw.dailyErrands : null,
    rubbings: { ...(raw.rubbings || {}) },
    solved: { ...(raw.solved || {}) },
    printed: { ...(raw.printed || {}) },
    claimed: { ...(raw.claimed || {}) },
    treasuresFound: { ...raw.treasuresFound },
    mapFragments: { ...raw.mapFragments },
    puzzleSteps: { ...raw.puzzleSteps },
    heritageSeals: mergeSeals({}, raw.heritageSeals),
    placedSeals: mergeSeals({}, raw.placedSeals),
    lighthouseLit: raw.lighthouseLit === true,
    fishingHauls: { ...raw.fishingHauls },
    raceWins: { ...raw.raceWins },
    bestRaceSec: validRaceTime(raw.bestRaceSec) ? raw.bestRaceSec : null,
    shop: sanitizeShop(raw.shop),
    nightBonusClaimed: Boolean(raw.nightBonusClaimed),
    hints: typeof raw.hints === 'number' && Number.isFinite(raw.hints) ? Math.max(0, raw.hints) : 3,
    coinsEarned: typeof raw.coinsEarned === 'number' ? raw.coinsEarned : 0,
    expEarned: typeof raw.expEarned === 'number' ? raw.expEarned : 0,
  };
}

function validRaceTime(value) {
  return Number.isFinite(value) && value > 0 && value <= RACE_SECONDS;
}

function progressKey(uid) {
  return uid ? `${STORAGE_KEY}:${uid}` : STORAGE_KEY;
}

function readLocal(uid = null, demo = false) {
  try {
    const raw = JSON.parse(localStorage.getItem(demo ? DEMO_STORAGE_KEY : progressKey(uid)));
    if (demo) return sanitize(raw || demoProgress());
    if (raw || !uid) return sanitize(raw);

    const legacyOwner = localStorage.getItem(MIGRATION_KEY);
    const legacy = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (legacy && !Object.hasOwn(legacy, 'fishingHauls') && (!legacyOwner || legacyOwner === uid)) {
      localStorage.setItem(MIGRATION_KEY, uid);
      return sanitize(legacy);
    }
  } catch {
    // Storage may be disabled in private contexts.
  }
  return demo ? sanitize(demoProgress()) : { ...EMPTY_STATE };
}

function writeLocal(next, uid, demo) {
  try {
    localStorage.setItem(demo ? DEMO_STORAGE_KEY : progressKey(uid), JSON.stringify(next));
  } catch {
    // ignore storage quota
  }
}

function readGuestShop(fallback = EMPTY_SHOP, key = GUEST_SHOP_KEY) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return sanitizeShop(JSON.parse(raw));
  } catch {
    // The guest can still shop in memory when storage is disabled.
  }
  return fallback;
}

function activitiesFrom(progress) {
  const { fishingHauls, raceWins, bestRaceSec } = progress ?? EMPTY_STATE;
  return { fishingHauls, raceWins, bestRaceSec };
}

function mergeSeals(current, incoming) {
  const fresh = HERITAGE_SEALS.filter(({ id }) => !current[id] && incoming?.[id] === true);
  if (!fresh.length) return current;
  return { ...current, ...Object.fromEntries(fresh.map(({ id }) => [id, true])) };
}

function expeditionFrom(progress) {
  const { treasuresFound, mapFragments, puzzleSteps, heritageSeals, placedSeals, lighthouseLit } = progress ?? EMPTY_STATE;
  return { treasuresFound, mapFragments, puzzleSteps, heritageSeals, placedSeals, lighthouseLit, ...activitiesFrom(progress) };
}

function addExpedition(progress, discoveries) {
  const { treasuresFound, mapFragments, puzzleSteps, heritageSeals } = progress;
  const fresh = TREASURES.filter(({ id }) => discoveries.treasuresFound?.[id] && !treasuresFound[id]);
  const fragments = { ...mapFragments, ...discoveries.mapFragments };
  const fishingHauls = { ...progress.fishingHauls };
  let fishingCoins = 0;
  // Each session sends its running totals so retries and reconnects can safely replay them.
  for (const [session, incoming] of Object.entries(discoveries.fishingHauls || {})) {
    const tally = { ...fishingHauls[session] };
    for (const [id, count] of Object.entries(incoming || {})) {
      if (!Object.hasOwn(FISHING_LOOT_BY_ID, id)) continue;
      const previous = tally[id] || 0;
      if (!Number.isSafeInteger(count) || count <= previous) continue;
      const loot = FISHING_LOOT_BY_ID[id];
      tally[id] = count;
      fishingCoins += (count - previous) * loot.coins;
      if (loot.fragment) fragments[loot.fragment] = true;
    }
    fishingHauls[session] = tally;
  }
  const raceWins = { ...progress.raceWins };
  let raceCoins = 0;
  for (const [session, count] of Object.entries(discoveries.raceWins || {})) {
    const previous = raceWins[session] || 0;
    if (!Number.isSafeInteger(count) || count <= previous) continue;
    raceWins[session] = count;
    raceCoins += (count - previous) * RACE_REWARD.coins;
  }
  const bestRaceSec = validRaceTime(discoveries.bestRaceSec)
    ? Math.min(progress.bestRaceSec ?? Infinity, discoveries.bestRaceSec)
    : progress.bestRaceSec;
  return {
    ...progress,
    treasuresFound: { ...treasuresFound, ...discoveries.treasuresFound },
    mapFragments: fragments,
    puzzleSteps: { ...puzzleSteps, ...discoveries.puzzleSteps },
    heritageSeals: mergeSeals(heritageSeals, {
      ...discoveries.heritageSeals,
      ...(bestRaceSec ? { [RACE_REWARD.seal]: true } : {}),
    }),
    placedSeals: mergeSeals(progress.placedSeals, discoveries.placedSeals),
    lighthouseLit: progress.lighthouseLit || discoveries.lighthouseLit === true,
    fishingHauls,
    raceWins,
    bestRaceSec,
    coinsEarned: progress.coinsEarned + fishingCoins + raceCoins + fresh.reduce((sum, treasure) => sum + treasure.coins, 0),
    expEarned: progress.expEarned + fresh.reduce((sum, treasure) => sum + treasure.exp, 0),
  };
}

function mergeProgress(localState, remoteState) {
  const l = sanitize(localState);
  const r = sanitize(remoteState);
  const rubbings = { ...l.rubbings, ...r.rubbings };
  const solved = { ...l.solved, ...r.solved };
  const printed = { ...l.printed, ...r.printed };
  const claimed = { ...l.claimed, ...r.claimed };
  const fromLocal = addExpedition(l, expeditionFrom(r));
  const fromRemote = addExpedition(r, expeditionFrom(l));
  return {
    ...fromLocal,
    rubbings,
    solved,
    printed,
    claimed,
    nightBonusClaimed: l.nightBonusClaimed || r.nightBonusClaimed,
    hints: Math.max(l.hints, r.hints),
    coinsEarned: Math.max(fromLocal.coinsEarned, fromRemote.coinsEarned),
    expEarned: Math.max(fromLocal.expEarned, fromRemote.expEarned),
  };
}

function mergeSharedExpedition(local, incoming) {
  const before = expeditionFrom(local);
  const next = addExpedition(local, expeditionFrom(incoming));
  return JSON.stringify(expeditionFrom(next)) === JSON.stringify(before) ? local : next;
}

/**
 * T24 · Cộng thưởng online đúng một lần cho mỗi claimId (hàm thuần dùng trong runTransaction).
 * @param {object|null} player bản ghi players/{uid} hiện tại
 * @param {string} claimId @param {{coins:number, exp:number}} reward
 * @returns {object|undefined} bản ghi mới; undefined nếu claimId đã nhận (hủy transaction)
 */
export function applyOnlineReward(player, claimId, reward) {
  const p = player && typeof player === 'object' ? player : {};
  const receipts = p.onlineReceipts && typeof p.onlineReceipts === 'object' ? p.onlineReceipts : {};
  if (!claimId || receipts[claimId]) return undefined;
  const coins = Math.max(0, Math.floor(Number(reward?.coins) || 0));
  const exp = Math.max(0, Math.floor(Number(reward?.exp) || 0));
  return {
    ...p,
    coins: Math.max(0, Number(p.coins) || 0) + coins,
    exp: Math.max(0, Number(p.exp) || 0) + exp,
    onlineReceipts: { ...receipts, [claimId]: Date.now() },
  };
}

export function useHarborProgress({ freshGuide = false, demo = false, festivalPhoto = false } = {}) {
  const shopKey = demo ? `${GUEST_SHOP_KEY}:demo` : GUEST_SHOP_KEY;
  const [sessionId] = useState(() => `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const [progress, setProgress] = useState(() => festivalPhoto ? sanitize(demoProgress(true)) : readLocal(null, demo));
  const progressRef = useRef(progress);
  const localUid = useRef(null);
  const [userInfo, setUserInfo] = useState(demo ? GUEST : { ...GUEST, wallet: 'loading' });
  const [guestShop, setGuestShop] = useState(() => readGuestShop(EMPTY_SHOP, shopKey));
  const [notice, setNotice] = useState(null);
  const pendingShop = useRef(null);
  const saveProgress = useCallback((next) => {
    progressRef.current = next;
    if (!festivalPhoto) writeLocal(next, localUid.current, demo);
    setProgress(next);
  }, [demo, festivalPhoto]);
  const resetDemo = useCallback(() => {
    if (!demo) return;
    saveProgress(sanitize(demoProgress()));
    setGuestShop(EMPTY_SHOP);
    try { localStorage.setItem(shopKey, JSON.stringify(EMPTY_SHOP)); } catch { /* phiên hiện tại */ }
  }, [demo, saveProgress, shopKey]);
  const [freshStep, setFreshStep] = useState(0);
  const onboardingStep = freshGuide ? freshStep : getOnboardingStep(progress);
  useEffect(() => {
    const current = progressRef.current;
    if (!freshGuide && userInfo.wallet !== 'loading' && current.onboardingStep === null && getOnboardingStep(current) === 0) {
      saveProgress({ ...current, onboardingStep: 0 });
    }
  }, [freshGuide, saveProgress, userInfo.uid, userInfo.wallet]);
  const guideEvent = useCallback((event) => {
    if (freshGuide) {
      setFreshStep((step) => advanceOnboarding(step, event));
      return;
    }
    const current = progressRef.current;
    const step = getOnboardingStep(current);
    const next = advanceOnboarding(step, event);
    if (next === step) return;
    saveProgress({ ...current, onboardingStep: next, onboardingDone: next === ONBOARDING_STEPS.length });
  }, [freshGuide, saveProgress]);

  const pushNotice = useCallback((title, body) => {
    const id = Date.now() + Math.random();
    setNotice({ id, title, body });
    setTimeout(() => {
      setNotice((curr) => (curr && curr.id === id ? null : curr));
    }, 4400);
  }, []);

  // Sync with Firebase Auth + RTDB players/{uid}
  useEffect(() => {
    if (demo) return undefined;
    let stopPlayer;
    const stopAuth = onAuthStateChanged(auth, (user) => {
      stopPlayer?.();
      const owner = user?.uid ?? null;
      if (localUid.current !== owner) {
        localUid.current = owner;
        saveProgress(readLocal(owner));
      }
      if (!user) {
        setUserInfo(GUEST);
        return;
      }
      const account = { ...GUEST, uid: user.uid, name: user.displayName || GUEST.name, shop: progressRef.current.shop };
      setUserInfo({ ...account, wallet: 'loading' });
      let loaded = false;
      stopPlayer = onValue(ref(rtdb, `players/${user.uid}`), (snap) => {
        if (auth.currentUser?.uid !== user.uid) return;
        const data = snap.val() || {};
        const shop = sanitizeShop(data.harborProgress?.shop);
        const local = progressRef.current;
        const shopChanged = JSON.stringify(local.shop) !== JSON.stringify(shop);
        if (data.harborProgress || shopChanged) {
          const next = loaded ? mergeSharedExpedition(local, data.harborProgress) : mergeProgress(local, data.harborProgress);
          if (next !== local || shopChanged) saveProgress({ ...next, shop });
        }
        loaded = true;
        setUserInfo({
          ...account,
          name: data.name || account.name,
          coins: data.coins || 0,
          exp: data.exp || 0,
          shop,
        });
      }, () => {
        if (auth.currentUser?.uid === user.uid) setUserInfo({ ...account, wallet: 'unavailable' });
      });
    });
    return () => {
      stopAuth();
      stopPlayer?.();
    };
  }, [demo, saveProgress]);

  useEffect(() => {
    function syncLocal(event) {
      if (event.key === shopKey) setGuestShop(readGuestShop(EMPTY_SHOP, shopKey));
      if (event.key !== (demo ? DEMO_STORAGE_KEY : progressKey(localUid.current)) || !event.newValue) return;
      const local = progressRef.current;
      const next = mergeSharedExpedition(local, readLocal(localUid.current, demo));
      if (next !== local) saveProgress(next);
    }
    window.addEventListener('storage', syncLocal);
    return () => window.removeEventListener('storage', syncLocal);
  }, [demo, saveProgress, shopKey]);

  const expeditionJson = useMemo(() => JSON.stringify(expeditionFrom(progress)), [progress]);
  const uid = userInfo.uid;
  useEffect(() => {
    if (!uid || userInfo.wallet !== 'ready' || auth.currentUser?.uid !== uid) return;
    const discoveries = JSON.parse(expeditionJson);
    if (!discoveries.lighthouseLit && Object.values(discoveries).every((value) => !value || Object.keys(value).length === 0)) return;

    runTransaction(ref(rtdb, `players/${uid}`), (current) => {
      if (auth.currentUser?.uid !== uid) return;
      const player = current || {};
      const previous = sanitize(player.harborProgress);
      const next = addExpedition(previous, discoveries);
      if (JSON.stringify(expeditionFrom(previous)) === JSON.stringify(expeditionFrom(next))) return;
      return {
        ...player,
        coins: (player.coins || 0) + next.coinsEarned - previous.coinsEarned,
        exp: (player.exp || 0) + next.expEarned - previous.expEarned,
        harborProgress: next,
      };
    }, { applyLocally: false }).catch(() => {});
  }, [expeditionJson, uid, userInfo.wallet]);

  const recordExpedition = useCallback((discoveries) => {
    saveProgress(addExpedition(progressRef.current, discoveries));
  }, [saveProgress]);

  const placeHeritageSeal = useCallback((id) => {
    const current = progressRef.current;
    if (!HERITAGE_SEALS.some((seal) => seal.id === id) || current.heritageSeals[id] !== true || current.placedSeals[id]) return false;
    recordExpedition({ placedSeals: { [id]: true } });
    return true;
  }, [recordExpedition]);

  const claimShrineSeal = useCallback(() => {
    const current = progressRef.current;
    if (!canAccessMistIsland(current) || current.heritageSeals[MIST_SHRINE_SEAL]) return false;
    recordExpedition({ heritageSeals: { [MIST_SHRINE_SEAL]: true } });
    return true;
  }, [recordExpedition]);

  const recordFishingCatch = useCallback((id) => {
    if (!Object.hasOwn(FISHING_LOOT_BY_ID, id)) return;
    const count = progressRef.current.fishingHauls[sessionId]?.[id] || 0;
    recordExpedition({ fishingHauls: { [sessionId]: { [id]: count + 1 } } });
    const current = progressRef.current;
    const next = recordErrand(current, localDay(), 'fish', id);
    if (next !== current) saveProgress(next);
  }, [recordExpedition, saveProgress, sessionId]);

  const recordRaceResult = useCallback((seconds) => {
    if (!validRaceTime(seconds)) return null;
    const previous = progressRef.current;
    const newBest = previous.bestRaceSec === null || seconds < previous.bestRaceSec;
    const newSeal = !previous.heritageSeals[RACE_REWARD.seal];
    recordExpedition({ bestRaceSec: seconds, raceWins: { [sessionId]: (previous.raceWins[sessionId] || 0) + 1 } });
    const current = progressRef.current;
    const next = recordErrand(current, localDay(), 'race', seconds);
    if (next !== current) saveProgress(next);
    return { newBest, newSeal };
  }, [recordExpedition, saveProgress, sessionId]);

  const recordCultureNote = useCallback((id) => {
    const prev = progressRef.current;
    const next = recordErrand(readCultureNote(prev, id), localDay(), 'card', id);
    if (next !== prev) saveProgress(next);
  }, [saveProgress]);

  const shopAction = useCallback(async (id, action) => {
    if (userInfo.wallet !== 'ready' || (!demo && (auth.currentUser?.uid ?? null) !== uid)) return 'unavailable';
    if (!uid) {
      const updateGuestShop = () => {
        if (!demo && auth.currentUser) return 'unavailable';
        const current = readGuestShop(guestShop, shopKey);
        const progress = mergeSharedExpedition(progressRef.current, readLocal(null, demo));
        const result = applyShopAction(current, progress.coinsEarned - current.spent, id, action);
        if (result.shop) {
          try {
            localStorage.setItem(shopKey, JSON.stringify(result.shop));
          } catch {
            // Retain the purchase in this visit when storage is unavailable.
          }
          setGuestShop(result.shop);
        }
        return result.status;
      };
      return navigator.locks ? navigator.locks.request(shopKey, updateGuestShop) : updateGuestShop();
    }

    if (pendingShop.current?.uid === uid) return 'pending';
    const request = { uid };
    pendingShop.current = request;
    const discoveries = expeditionFrom(progressRef.current);
    let status = 'unavailable';
    try {
      const result = await runTransaction(ref(rtdb, `players/${uid}`), (current) => {
        if (auth.currentUser?.uid !== uid) return;
        const player = current || {};
        const previous = sanitize(player.harborProgress);
        const next = addExpedition(previous, discoveries);
        const balance = (player.coins || 0) + next.coinsEarned - previous.coinsEarned;
        const purchase = applyShopAction(next.shop, balance, id, action);
        status = purchase.status;
        // Returning the current value lets Firebase retry if its initial cache was stale.
        if (!purchase.shop) return current;
        return {
          ...player,
          coins: balance - purchase.charge,
          exp: (player.exp || 0) + next.expEarned - previous.expEarned,
          harborProgress: { ...next, shop: purchase.shop },
        };
      }, { applyLocally: false });
      return result.committed ? status : 'unavailable';
    } catch {
      return 'unavailable';
    } finally {
      if (pendingShop.current === request) pendingShop.current = null;
    }
  }, [demo, guestShop, shopKey, uid, userInfo.wallet]);

  const recordTreasure = useCallback((id) => {
    const treasure = TREASURE_BY_ID[id];
    if (!treasure || progressRef.current.treasuresFound[id]) return false;
    const { fragment, seal } = treasure;
    recordExpedition({
      treasuresFound: { [id]: true },
      mapFragments: fragment ? { [fragment]: true } : {},
      heritageSeals: seal ? { [seal]: true } : {},
    });
    return true;
  }, [recordExpedition]);

  const persistRemote = useCallback((patch, uid) => {
    if (!uid) return;
    runTransaction(ref(rtdb, `players/${uid}`), (current) => {
      const player = current || {};
      const hp = sanitize(player.harborProgress);
      const rubbings = { ...hp.rubbings, ...patch.rubbings };
      const solved = { ...hp.solved, ...patch.solved };
      const nightBonus = patch.rubbings && !hp.nightBonusClaimed && CHAPTERS.every(({ id }) => rubbings[id]);
      return {
        ...player,
        harborProgress: {
          ...hp,
          rubbings,
          solved,
          nightBonusClaimed: hp.nightBonusClaimed || Boolean(nightBonus),
          hints: Math.max(0, hp.hints + (nightBonus ? NIGHT_CLUE_BONUS_HINTS : 0) + (patch.hintsDelta || 0)),
        },
      };
    }).catch(() => {});
  }, []);

  // Record a discovered Night Memory Ink rubbing (grants +3 Dragon Hints once all 3 are found!)
  const recordRubbing = useCallback(
    (chapterId) => {
      const prev = progressRef.current;
      if (prev.rubbings[chapterId]) return;
      const rubbings = { ...prev.rubbings, [chapterId]: true };
      const foundCount = CHAPTERS.filter((c) => rubbings[c.id]).length;
      const nightBonus = foundCount === CHAPTERS.length && !prev.nightBonusClaimed;
      if (nightBonus) {
        pushNotice(
          'Khai mở đủ 3 Dấu Mực Ẩn!',
          `Rồng Hồng tặng bạn +${NIGHT_CLUE_BONUS_HINTS} lượt Hỏi Rồng Hồng cho hành trình.`
        );
      } else {
        pushNotice('Đã lưu Dấu Mực Ẩn', `Thu thập được ${foundCount}/${CHAPTERS.length} dấu tích ban đêm.`);
      }
      const hints = prev.hints + (nightBonus ? NIGHT_CLUE_BONUS_HINTS : 0);
      saveProgress({ ...prev, rubbings, hints, nightBonusClaimed: prev.nightBonusClaimed || nightBonus });
      persistRemote({ rubbings }, userInfo.uid);
    },
    [persistRemote, pushNotice, saveProgress, userInfo.uid]
  );

  // Mark a station's challenge as solved (earns carved woodblock to bring to Xưởng In)
  const recordSolved = useCallback(
    (chapterId) => {
      const prev = progressRef.current;
      if (prev.solved[chapterId]) return;
      const solved = { ...prev.solved, [chapterId]: true };
      saveProgress({ ...prev, solved });
      persistRemote({ solved }, userInfo.uid);
    },
    [persistRemote, saveProgress, userInfo.uid]
  );

  // Mint card at Xưởng In (awards coins/EXP once per chapter with RTDB transaction safety)
  const recordPrinted = useCallback(
    async (chapterId) => {
      const prev = progressRef.current;
      const grantedNow = !prev.claimed[chapterId];
      saveProgress({
        ...prev,
        solved: { ...prev.solved, [chapterId]: true },
        printed: { ...prev.printed, [chapterId]: true },
        claimed: { ...prev.claimed, [chapterId]: true },
        hints: prev.hints + (grantedNow ? REWARD_PER_CARD.hints : 0),
        coinsEarned: prev.coinsEarned + (grantedNow ? REWARD_PER_CARD.coins : 0),
        expEarned: prev.expEarned + (grantedNow ? REWARD_PER_CARD.exp : 0),
      });

      const uid = userInfo.uid;
      if (uid) {
        try {
          const playerRef = ref(rtdb, `players/${uid}`);
          await runTransaction(playerRef, (current) => {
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
          }, { applyLocally: false });
        } catch {
          // Offline or permission fallback already saved locally
        }
      }
      return grantedNow;
    },
    [saveProgress, userInfo.uid]
  );

  // Spend 1 Dragon Hint
  const spendHint = useCallback(() => {
    const prev = progressRef.current;
    if (prev.hints <= 0) return false;
    saveProgress({ ...prev, hints: prev.hints - 1 });
    persistRemote({ hintsDelta: -1 }, userInfo.uid);
    return true;
  }, [persistRemote, saveProgress, userInfo.uid]);

  // T24 · thưởng thử thách hợp tác: cộng vào ví players/{uid} đúng một lần mỗi claimId.
  const grantOnlineReward = useCallback(async (claimId, reward, title = 'Thưởng đồng đội') => {
    if (!uid || userInfo.wallet !== 'ready' || auth.currentUser?.uid !== uid || !claimId) return 'unavailable';
    let duplicate = false;
    try {
      const result = await runTransaction(ref(rtdb, `players/${uid}`), (current) => {
        if (auth.currentUser?.uid !== uid) return undefined;
        const next = applyOnlineReward(current, claimId, reward);
        duplicate = next === undefined;
        return next;
      }, { applyLocally: false });
      if (!result.committed) return duplicate ? 'duplicate' : 'unavailable';
      pushNotice(title, `+${Number(reward?.coins) || 0} Xu · +${Number(reward?.exp) || 0} EXP`);
      return 'granted';
    } catch {
      return 'unavailable';
    }
  }, [pushNotice, uid, userInfo.wallet]);

  const printedCount = CHAPTERS.filter((c) => progress.printed[c.id]).length;
  const solvedCount = CHAPTERS.filter((c) => progress.solved[c.id]).length;
  const rubbingCount = CHAPTERS.filter((c) => progress.rubbings[c.id]).length;
  const readyToPrintIds = CHAPTERS.filter((c) => progress.solved[c.id] && !progress.printed[c.id]).map((c) => c.id);

  return {
    progress,
    onboardingStep,
    guideEvent,
    recordCultureNote,
    resetDemo,
    userInfo,
    notice,
    printedCount,
    solvedCount,
    rubbingCount,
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
    shop: uid ? userInfo.shop : guestShop,
    shopBalance: uid ? userInfo.coins : Math.max(0, progress.coinsEarned - guestShop.spent),
    shopAction,
    spendHint,
    pushNotice,
    grantOnlineReward,
  };
}
