// Điểm vào máy chủ Colyseus cho Render & chạy local.
import { createGameServer } from './server.js';

const instance = createGameServer();

instance.listen().then(({ port, host }) => {
  console.log(
    `[Vietverse Colyseus] Listening on http://${host}:${port} `
    + `(projects=${instance.cfg.firebaseProjectIds.join(',')}, `
    + `maxRooms=${instance.cfg.maxRooms}, maxRoomSize=${instance.cfg.maxRoomSize}, `
    + `patchRate=${instance.cfg.patchRateMs}ms)`,
  );
}).catch((err) => {
  console.error('[Vietverse Colyseus] Failed to start:', err);
  process.exit(1);
});

const shutdown = (signal) => {
  console.log(`[Vietverse Colyseus] Received ${signal}, shutting down...`);
  instance.close().finally(() => process.exit(0));
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
