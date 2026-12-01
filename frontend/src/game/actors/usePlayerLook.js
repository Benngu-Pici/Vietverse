import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { onValue, ref } from 'firebase/database';
import { auth, rtdb } from '../../config/firebase';
import { defaultLook, guestLookKey, readGuestLook, normalizeLook } from './appearance';

export function usePlayerLook() {
  const [look, setLook] = useState(defaultLook);
  useEffect(() => {
    let detach;
    const stop = onAuthStateChanged(auth, user => {
      detach?.();
      setLook(user ? defaultLook : readGuestLook());
      if (user) detach = onValue(ref(rtdb, 'players/' + user.uid + '/adventureLook'),
        snapshot => setLook(normalizeLook(snapshot.val())));
    });
    const syncGuest = event => { if (!auth.currentUser && (!event.key || event.key === guestLookKey)) setLook(readGuestLook()); };
    window.addEventListener('storage', syncGuest);
    return () => { stop(); detach?.(); window.removeEventListener('storage',syncGuest); };
  }, []);
  return look;
}
