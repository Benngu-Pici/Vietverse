// Khởi tạo Express + Colyseus Server cho Vietverse (có /health cho Render & UptimeRobot).
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { Server, matchMaker } from 'colyseus';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { ROOM_NAME, readServerEnv } from './config.js';
import { createFirebaseAuthVerifier } from './auth.js';
import { ExploreRoom } from './rooms/ExploreRoom.js';
import { pickExploreRoomKey } from './roomPicker.js';

/**
 * @param {{ env?: Record<string,string>, verifyAuth?: Function }} [options]
 */
export function createGameServer(options = {}) {
  const cfg = readServerEnv(options.env || process.env);
  const startedAt = Date.now();
  const verifyAuth = options.verifyAuth || createFirebaseAuthVerifier({
    projectIds: cfg.firebaseProjectIds,
    allowDevAuth: cfg.allowDevAuth,
  });

  const app = express();
  app.use(cors({
    origin: cfg.corsOrigins,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }));
  app.use(express.json({ limit: '16kb' }));

  const healthHandler = async (_req, res) => {
    try {
      const listings = await matchMaker.query({ name: ROOM_NAME });
      const players = listings.reduce((sum, r) => sum + (Number(r.clients) || 0), 0);
      res.status(200).json({
        ok: true,
        service: 'vietverse-colyseus',
        rooms: listings.length,
        players,
        maxRooms: cfg.maxRooms,
        maxRoomSize: cfg.maxRoomSize,
        uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
      });
    } catch {
      res.status(200).json({
        ok: true,
        service: 'vietverse-colyseus',
        uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
      });
    }
  };

  app.get('/', healthHandler);
  app.get('/health', healthHandler);

  app.get('/api/rooms', async (_req, res) => {
    try {
      const listings = await matchMaker.query({ name: ROOM_NAME });
      const rooms = listings
        .map((r) => ({
          roomKey: r.metadata?.roomKey || r.roomId,
          clients: Number(r.clients) || 0,
          maxClients: Number(r.maxClients) || cfg.maxRoomSize,
          locked: Boolean(r.locked),
        }))
        .sort((a, b) => a.roomKey.localeCompare(b.roomKey, undefined, { numeric: true }));
      res.json({ rooms, maxRooms: cfg.maxRooms, maxRoomSize: cfg.maxRoomSize });
    } catch (err) {
      res.status(500).json({ error: err?.message || 'query_failed' });
    }
  });

  app.post('/api/rooms/allocate', async (req, res) => {
    try {
      const preferRoomIds = Array.isArray(req.body?.preferRoomIds) ? req.body.preferRoomIds : [];
      const listings = await matchMaker.query({ name: ROOM_NAME });
      const roomKey = pickExploreRoomKey(listings, {
        preferRoomIds,
        maxRooms: cfg.maxRooms,
        maxRoomSize: cfg.maxRoomSize,
      });
      if (!roomKey) {
        res.status(503).json({ error: 'rooms_full' });
        return;
      }
      res.json({ roomKey });
    } catch (err) {
      res.status(500).json({ error: err?.message || 'allocate_failed' });
    }
  });

  const httpServer = http.createServer(app);
  const transport = new WebSocketTransport({ server: httpServer });
  const gameServer = new Server({ transport });

  gameServer
    .define(ROOM_NAME, ExploreRoom, {
      verifyAuth,
      maxRoomSize: cfg.maxRoomSize,
      patchRateMs: cfg.patchRateMs,
    })
    .filterBy(['roomKey']);

  return {
    app,
    cfg,
    httpServer,
    gameServer,
    async listen(port = cfg.port, host = '0.0.0.0') {
      await gameServer.listen(port, host);
      const addr = httpServer.address();
      const actualPort = typeof addr === 'object' && addr ? addr.port : port;
      return { port: actualPort, host };
    },
    async close() {
      await gameServer.gracefullyShutdown(false);
    },
  };
}
