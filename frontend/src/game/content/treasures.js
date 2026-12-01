export const TREASURES = [
  { id: 'village-sand', region: 'lang', x: 2, z: 4, name: 'Hạt Cườm Bến Làng', coins: 8, exp: 15 },
  { id: 'village-pottery', region: 'lang', x: -5, z: 7, name: 'Mảnh Gốm Men Ngọc', coins: 10, exp: 20 },
  { id: 'heritage-silk', region: 'lang', x: 10, z: 7, name: 'Đại Rương Di Sản · Áo dài & Nón lá', coins: 40, exp: 80, type: 'heritage', seal: 'the2', requires: ['river-chest'] },
  { id: 'hill-bronze', region: 'doi-truc', x: 4, z: -28, name: 'Đồng Tiền Dưới Gốc Trúc', coins: 12, exp: 25 },
  { id: 'hill-script', region: 'doi-truc', x: -6, z: -36, name: 'Rương Chữ Khắc Cổ Thành', coins: 18, exp: 35, type: 'lock' },
  { id: 'heritage-pagoda', region: 'doi-truc', x: 0, z: -54.5, name: 'Đại Rương Di Sản · Chùa Một Cột', coins: 50, exp: 90, type: 'heritage', seal: 'the6', requires: ['shipwreck', 'river-bottle'] },
  { id: 'east-shell', region: 'hai-dang', x: 38, z: -1, name: 'Vỏ Ốc Ánh Xà Cừ', coins: 10, exp: 20 },
  { id: 'east-mask', region: 'hai-dang', x: 46, z: -2, name: 'Rương Mặt Nạ Hát Bội', coins: 22, exp: 45, type: 'lock', seal: 'the4' },
  { id: 'east-tile', region: 'hai-dang', x: 50, z: 2, name: 'Mảnh Ngói Vịnh San Hô', coins: 14, exp: 28 },
  { id: 'market-chest', region: 'cho-noi', x: 2, z: 32, name: 'Rương Người Lái Ghe', coins: 12, exp: 24, fragment: 'river-chest' },
  { id: 'market-jade', region: 'cho-noi', x: -6, z: 32, name: 'Vòng Ngọc Chợ Nổi', coins: 12, exp: 24 },
  { id: 'market-fireflies', region: 'cho-noi', x: 4, z: 36, name: 'Rương Đom Đóm', coins: 25, exp: 50, type: 'hidden', seal: 'the5' },
  { id: 'mist-beads', region: 'dao-suong-mu', x: -42, z: 2, name: 'Chuỗi Hạt Trong Sương', coins: 20, exp: 35 },
  { id: 'mist-bell', region: 'dao-suong-mu', x: -48, z: -2, name: 'Rương Chuông Đồng Miếu Cổ', coins: 24, exp: 45, type: 'lock' },
  { id: 'mist-ink', region: 'dao-suong-mu', x: -49, z: 10, name: 'Nghiên Mực Đá Xanh', coins: 20, exp: 40 },
];

export const TREASURE_BY_ID = Object.fromEntries(TREASURES.map((treasure) => [treasure.id, treasure]));
export const HERITAGE_CHESTS = TREASURES.filter(({ type }) => type === 'heritage');

export const MAP_FRAGMENTS = [
  { id: 'river-chest', name: 'Mảnh Bờ Làng', clue: 'Trong rương người lái ghe ở Chợ Nổi Nam.' },
  { id: 'shipwreck', name: 'Mảnh Vịnh San Hô', clue: 'Mắc trong xác thuyền gỗ cổ của Vịnh San Hô.' },
  { id: 'river-bottle', name: 'Mảnh Dòng Nước', clue: 'Trong chai thư trôi dạt ở bờ bắc Chợ Nổi Nam.' },
];

export const MAP_PICKUPS = [
  { id: 'shipwreck', x: 35, z: -6, label: 'Nhặt mảnh bản đồ trên xác thuyền' },
  { id: 'river-bottle', x: 4.5, z: 29, label: 'Vớt chai thư' },
];

export function treasureIsVisible(treasure, progress) {
  return treasure.type !== 'hidden' || Boolean(progress.puzzleSteps.fireflies || progress.treasuresFound[treasure.id]);
}

export function treasureIsUnlocked(treasure, progress) {
  return treasureIsVisible(treasure, progress)
    && (!treasure.requires || treasure.requires.every((id) => progress.mapFragments[id]));
}
