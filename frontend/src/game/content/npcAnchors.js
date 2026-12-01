// 12 standardized NPC anchor slots spread across all 5 archipelago regions.
// Top-level (x, z, facing) keep safe walkable V1 coordinates until T05 switches the live scene;
// v2 holds verified 140m x 140m coordinates matched to world/terrain.js (T04).

export const NPC_ANCHORS = [
  {
    id: 'village_plaza',
    region: 'lang',
    label: 'Quảng trường Làng Bến',
    x: 1.8,
    z: -7.0,
    facing: -0.3,
    v1: { x: 1.8, z: -7.0, facing: -0.3 },
    v2: { x: 3.8, z: -2.2, facing: -0.4 },
  },
  {
    id: 'village_press',
    region: 'lang',
    label: 'Sân Xưởng In Vietverse',
    x: -8.5,
    z: -7.5,
    facing: 0.5,
    v1: { x: -8.5, z: -7.5, facing: 0.5 },
    v2: { x: -6.8, z: -7.5, facing: 0.45 },
  },
  {
    id: 'village_pier',
    region: 'lang',
    label: 'Bến thuyền Làng',
    x: 3.2,
    z: -11.0,
    facing: 0.1,
    v1: { x: 3.2, z: -11.0, facing: 0.1 },
    v2: { x: 9.5, z: 6.0, facing: -0.8 },
  },
  {
    id: 'hill_gate',
    region: 'doi-truc',
    label: 'Cổng Cổ Thành Bắc (V1: Sân ngói An Nhiên)',
    x: -3.25,
    z: -5.65,
    facing: 0.35,
    v1: { x: -3.25, z: -5.65, facing: 0.35 },
    v2: { x: -2.5, z: -26.0, facing: 0.1 },
  },
  {
    id: 'hill_bamboo',
    region: 'doi-truc',
    label: 'Lối Rừng Trúc',
    x: -1.5,
    z: -13.5,
    facing: 0.15,
    v1: { x: -1.5, z: -13.5, facing: 0.15 },
    v2: { x: 8.5, z: -38.5, facing: -0.5 },
  },
  {
    id: 'hill_lookout',
    region: 'doi-truc',
    label: 'Đài Vọng Cảnh',
    x: -11.5,
    z: -12.0,
    facing: 0.6,
    v1: { x: -11.5, z: -12.0, facing: 0.6 },
    v2: { x: 0.0, z: -52.0, facing: 0.0 },
  },
  {
    id: 'east_cove',
    region: 'hai-dang',
    label: 'Vịnh San Hô (V1: Bàn hải đồ Hải An)',
    x: 6.55,
    z: 5.55,
    facing: -0.75,
    v1: { x: 6.55, z: 5.55, facing: -0.75 },
    v2: { x: 34.0, z: 4.0, facing: -1.1 },
  },
  {
    id: 'east_lighthouse',
    region: 'hai-dang',
    label: 'Đồi Hải Đăng Đông',
    x: 18.5,
    z: -7.5,
    facing: -0.6,
    v1: { x: 18.5, z: -7.5, facing: -0.6 },
    v2: { x: 49.5, z: -6.0, facing: -1.4 },
  },
  {
    id: 'south_market',
    region: 'cho-noi',
    label: 'Bến Chợ Nổi Nam (V1: Góc bưu ảnh Minh Khang)',
    x: 7.05,
    z: 9.05,
    facing: 0.65,
    v1: { x: 7.05, z: 9.05, facing: 0.65 },
    v2: { x: -4.0, z: 32.0, facing: 0.3 },
  },
  {
    id: 'south_flowerboat',
    region: 'cho-noi',
    label: 'Bến Thuyền Hoa Đăng',
    x: 14.5,
    z: 9.8,
    facing: -0.5,
    v1: { x: 14.5, z: 9.8, facing: -0.5 },
    v2: { x: 9.5, z: 40.5, facing: -0.6 },
  },
  {
    id: 'south_fishing',
    region: 'cho-noi',
    label: 'Chòi Câu Cá Rừng Tràm',
    x: -3.5,
    z: 9.2,
    facing: 0.4,
    v1: { x: -3.5, z: 9.2, facing: 0.4 },
    v2: { x: -12.5, z: 44.0, facing: 0.8 },
  },
  {
    id: 'mist_shrine',
    region: 'dao-suong-mu',
    label: 'Miếu Cổ Rồng Lạc Hồng',
    x: -18.0,
    z: 9.5,
    facing: 0.8,
    v1: { x: -18.0, z: 9.5, facing: 0.8 },
    v2: { x: -46.0, z: 4.0, facing: 1.5 },
  },
];

export const NPC_ANCHOR_BY_ID = Object.fromEntries(
  NPC_ANCHORS.map((anchor) => [anchor.id, anchor])
);

export function getNpcAnchor(anchorId, mode = 'active') {
  const anchor = NPC_ANCHOR_BY_ID[anchorId];
  if (!anchor) return null;
  if (mode === 'v1') return { ...anchor, ...anchor.v1 };
  if (mode === 'v2') return { ...anchor, ...anchor.v2 };
  return anchor;
}
