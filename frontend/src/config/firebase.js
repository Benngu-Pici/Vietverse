import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';

export const firebaseConfig = {
  apiKey: 'AIzaSyAq52d5zrc5rN6UFflwb22bJD9GSjdS0ts',
  authDomain: 'vvss-b7a49.firebaseapp.com',
  databaseURL: 'https://vvss-b7a49-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'vvss-b7a49',
  storageBucket: 'vvss-b7a49.firebasestorage.app',
  messagingSenderId: '562837285603',
  appId: '1:562837285603:web:e75d7a983e1ef644c9b3d6',
  measurementId: 'G-BRSGSK6MSM',
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
export const rtdb = getDatabase(app);

export const AI_BACKEND_URL = 'https://vietverse-gzwx.onrender.com';
export const AI_CHAT_ENDPOINT = `${AI_BACKEND_URL}/api/chat`;
