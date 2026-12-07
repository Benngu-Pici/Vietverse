// Run with firebase emulators:exec --only auth,database --project demo-vietverse.
import assert from 'node:assert/strict';
import { deleteApp, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import { connectDatabaseEmulator, getDatabase, goOffline } from 'firebase/database';
import { createFirebaseStore } from '../src/online/store/firebaseStore.js';
import { createOnline } from '../src/online/transport/index.js';
import { paths } from '../src/online/config.js';

const projectId = 'demo-vietverse';
const dbHost = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
if (!dbHost?.startsWith('127.0.0.1:') || !authHost?.startsWith('127.0.0.1:')) {
  throw new Error('This test requires local Auth and Database emulators.');
}

const clients = [];
async function start(name) {
  const app = initializeApp({
    projectId, apiKey: 'demo-vietverse-key', databaseURL: `https://${projectId}-default-rtdb.firebaseio.com`,
  }, name);
  const auth = getAuth(app);
  const rtdb = getDatabase(app);
  connectAuthEmulator(auth, `http://${authHost}`, { disableWarnings: true });
  connectDatabaseEmulator(rtdb, '127.0.0.1', Number(dbHost.split(':')[1]));
  const store = createFirebaseStore({ rtdb, auth });
  const client = { app, store, rtdb, online: createOnline({ store }) };
  clients.push(client);
  const { user } = await signInAnonymously(auth);
  client.uid = user.uid;
  await client.online.profile.ensureProfile({ name, look: { form: name === 'Hải An' ? 'nu' : 'nam', hat: 'khan' } });
  client.stop = await client.online.presence.start({ playing: true });
  return client;
}

let checkpoint = 'sign-in';
try {
  const [a, b, outsider] = await Promise.all(['An Nhiên', 'Hải An', 'Minh Khang'].map(start));
  checkpoint = 'private saves and public profiles';
  await a.store.set(`players/${a.uid}`, { harbor: { lighthouseLit: true } });
  assert.equal((await a.store.get(`players/${a.uid}`)).harbor.lighthouseLit, true);
  await assert.rejects(() => outsider.store.get(`players/${a.uid}`), /permission.denied/i);
  await assert.rejects(() => outsider.store.set(`players/${a.uid}/coins`, 500), /permission.denied/i);
  assert.equal((await b.online.profile.getProfile(a.uid)).avatar.look.hat, 'khan');
  checkpoint = 'send friend request';
  await a.online.friends.send(b.uid);
  checkpoint = 'accept friend request';
  await b.online.friends.accept(a.uid);
  assert.ok(await a.store.get(paths.friends(a.uid, b.uid)));
  checkpoint = 'region chat';
  await a.online.chat.sendRegion('lang', 'Chào Bến Vạn Sắc', 'An Nhiên');
  await assert.rejects(() => a.online.chat.sendRegion('lang', 'Tin gửi quá sát', 'An Nhiên'));
  checkpoint = 'direct message';
  await b.online.chat.sendDm(a.uid, 'Hẹn gặp ở Làng Bến');
  checkpoint = 'team create';
  const team = await a.online.teams.create('An Nhiên');
  checkpoint = 'team invite';
  await a.online.teams.invite(b.uid);
  checkpoint = 'team accept';
  await b.online.teams.accept(team);
  assert.equal(await b.store.get(paths.teamOf(b.uid)), team);
  await assert.rejects(() => outsider.online.chat.sendTeam(team, 'Không có quyền', 'Minh Khang'));

  checkpoint = 'exploration join';
  const joined = await Promise.all([a, b, outsider].map((player) => player.online.rooms.join({ name: player.app.name })));
  assert.equal(new Set(joined.map(({ roomId }) => roomId)).size, 1);
  assert.equal(new Set(joined.map(({ seat }) => seat)).size, 3);
  const room = joined[0].roomId;
  checkpoint = 'quiz open';
  const { matchId } = await a.online.matches.open(room, 'quiz', { name: 'An Nhiên' });
  checkpoint = 'quiz join';
  await b.online.matches.join(matchId, { name: 'Hải An' });
  await Promise.all([a, b].map(({ online }) => online.matches.setReady(matchId, true)));
  checkpoint = 'quiz start';
  await a.online.matches.start(matchId);
  assert.equal((await b.store.get(paths.match(matchId))).phase, 'countdown');
  checkpoint = 'pose and leave';
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { off(); reject(new Error('Timed out waiting for peer pose')); }, 5000);
    const off = b.online.rooms.watchPlayers(({ uid, player }) => {
      if (uid !== a.uid || player?.x !== 2) return;
      clearTimeout(timeout);
      off();
      resolve();
    });
    setTimeout(() => a.online.rooms.tickPose({ x: 2, z: 1, facing: 1, aboard: false }), 300);
  });
  await a.online.rooms.leave();
  assert.equal(await b.store.get(paths.roomPlayers(room, a.uid)), null);
  assert.equal(await b.store.get(paths.roomSeats(room, joined[0].seat)), null);
  console.log('PASS · 3 users, private saves, looks, friends, chat, team access, room sync and quiz lobby.');
} catch (error) {
  throw new Error(`Failed at ${checkpoint}: ${error.message}`, { cause: error });
} finally {
  await Promise.allSettled(clients.map(async ({ app, rtdb, online, store, stop }) => {
    await online.rooms.leave();
    await stop?.();
    store.dispose();
    goOffline(rtdb);
    await deleteApp(app);
  }));
}
process.exit(0);
