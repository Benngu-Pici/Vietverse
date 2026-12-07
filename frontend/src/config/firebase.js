import { initializeApp, getApps, getApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { connectDatabaseEmulator, getDatabase } from 'firebase/database';

const liveConfig = {
  apiKey: 'AIzaSyAq52d5zrc5rN6UFflwb22bJD9GSjdS0ts',
  authDomain: 'vvss-b7a49.firebaseapp.com',
  databaseURL: 'https://vvss-b7a49-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'vvss-b7a49',
  storageBucket: 'vvss-b7a49.firebasestorage.app',
  messagingSenderId: '562837285603',
  appId: '1:562837285603:web:e75d7a983e1ef644c9b3d6',
  measurementId: 'G-BRSGSK6MSM',
};

const params = import.meta.env?.DEV && typeof window !== 'undefined'
  && ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ? new URLSearchParams(window.location.search)
  : null;
const emulator = params?.has('debug') && params?.has('emulator');
const demoConfig = import.meta.env?.VITE_FIREBASE_CONFIG;
export const firebaseConfig = emulator ? {
  apiKey: 'demo-vietverse-key',
  authDomain: 'demo-vietverse.firebaseapp.com',
  projectId: 'demo-vietverse',
  databaseURL: 'https://demo-vietverse-default-rtdb.firebaseio.com',
} : demoConfig ? JSON.parse(demoConfig) : liveConfig;

const initialized = getApps().length > 0;
export const app = initialized ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
// Nội dung công khai của thư viện và Explore vẫn lấy từ kho bài hiện có.
const contentApp = !emulator && demoConfig
  ? getApps().find(({ name }) => name === 'vietverse-content') || initializeApp(liveConfig, 'vietverse-content')
  : app;
export const db = getFirestore(contentApp);
export const rtdb = getDatabase(app);
if (emulator && !initialized) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectDatabaseEmulator(rtdb, '127.0.0.1', 9000);
  if (params.get('emulator') === 'guest') {
    import('firebase/auth').then(({ signInAnonymously }) => signInAnonymously(auth))
      .catch((error) => console.error('[Vietverse emulator]', error.message));
  }
}

export const AI_BACKEND_URL = 'https://vietverse-gzwx.onrender.com';
export const AI_CHAT_ENDPOINT = `${AI_BACKEND_URL}/api/chat`;
