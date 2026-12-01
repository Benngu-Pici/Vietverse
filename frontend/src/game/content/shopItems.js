export const SHOP_NAME = 'Sạp Phụ Kiện Bến Vạn Sắc';

export const SHOP_GROUPS = [
  {
    name: 'Nhà khám phá',
    items: [
      { id: 'lacquer-ao-ngu-than', slot: 'coat', name: 'Áo Dài Đỏ Sơn Mài', price: 24, color: '#681012', detail: 'Màu son thắm cho áo dài truyền thống.' },
      { id: 'quai-thao', slot: 'hat', name: 'Nón Quai Thao', price: 18, detail: 'Vành phẳng đan tre với quai lụa đỏ.' },
      { id: 'carp-lantern', slot: 'lantern', name: 'Đèn Lồng Cá Chép', price: 19, detail: 'Đèn giấy hình cá chép, sáng dịu khi trời tối.' },
      { id: 'lotus-lantern', slot: 'lantern', name: 'Đèn Lồng Hoa Sen', price: 20, detail: 'Đèn giấy xếp cánh sen hồng.' },
    ],
  },
  {
    name: 'Rồng Hồng',
    items: [
      { id: 'dragon-mini-non', slot: 'dragonHat', name: 'Nón Lá Mini', price: 16, detail: 'Nón lá nhỏ đội lệch trên sừng Rồng Hồng.' },
      { id: 'dragon-red-scarf', slot: 'dragonScarf', name: 'Khăn Đỏ Son', price: 18, detail: 'Khăn lụa đỏ thêu chỉ vàng.' },
      { id: 'dragon-jade-necklace', slot: 'dragonNecklace', name: 'Vòng Ngọc Cổ', price: 22, detail: 'Hạt ngọc xanh và mặt vòng đồng cổ.' },
    ],
  },
  {
    name: 'Nâng cấp hành trình',
    items: [
      { id: 'fast-oar', name: 'Mái Chèo Tre Lướt Nước', price: 28, speed: 3.5, detail: 'Tốc độ chèo tăng từ 2,8 lên 3,5 m/s.' },
      { id: 'wide-dragon-radar', name: 'Radar Rồng Tầm Xa', price: 32, range: 18, detail: 'Tầm dò kho báu tăng từ 12 lên 18 m.' },
    ],
  },
];

const SHOP_ITEMS = SHOP_GROUPS.flatMap(({ items }) => items);
export const SHOP_ITEM_BY_ID = Object.fromEntries(SHOP_ITEMS.map((item) => [item.id, item]));
export const EMPTY_SHOP = { owned: {}, equipped: {}, spent: 0 };

export function sanitizeShop(raw) {
  const owned = {};
  const equipped = {};
  for (const { id, slot } of SHOP_ITEMS) {
    if (raw?.owned?.[id] !== true) continue;
    owned[id] = true;
    if (slot && raw.equipped?.[slot] === id) equipped[slot] = id;
  }
  const spent = Number.isSafeInteger(raw?.spent) ? Math.max(0, raw.spent) : 0;
  return { owned, equipped, spent };
}

export function applyShopAction(shop, balance, id, action) {
  if (!Object.hasOwn(SHOP_ITEM_BY_ID, id)) return { status: 'invalid' };
  const item = SHOP_ITEM_BY_ID[id];
  if (action === 'buy') {
    if (shop.owned[id]) return { status: 'owned' };
    if (balance < item.price) return { status: 'insufficient' };
    return {
      status: 'bought', charge: item.price,
      shop: { ...shop, owned: { ...shop.owned, [id]: true }, spent: shop.spent + item.price },
    };
  }
  if (!item.slot || !shop.owned[id] || (action !== 'equip' && action !== 'unequip')) return { status: 'invalid' };
  const equipped = { ...shop.equipped };
  if (action === 'equip') equipped[item.slot] = id;
  else if (equipped[item.slot] === id) delete equipped[item.slot];
  return { status: action === 'equip' ? 'equipped' : 'unequipped', charge: 0, shop: { ...shop, equipped } };
}
