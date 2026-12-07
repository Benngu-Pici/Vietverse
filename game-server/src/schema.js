// Schema trạng thái đồng bộ nhị phân (@colyseus/schema v3) cho phòng khám phá 3D.
import { schema } from '@colyseus/schema';

export const PlayerState = schema({
  uid: 'string',
  seat: 'uint8',
  j: 'float64',
  n: 'string',
  c: 'string',
  x: 'float32',
  z: 'float32',
  f: 'float32',
  a: 'uint8',
  s: 'uint32',
  at: 'float64',
});

export const ExploreState = schema({
  roomKey: 'string',
  hostUid: 'string',
  players: { map: PlayerState },
});
