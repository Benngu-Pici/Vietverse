export const coats = [
  ['#bd3542', 'Đỏ son'], ['#edb640', 'Vàng nghệ'],
  ['#fff1d4', 'Trắng ngà'], ['#318079', 'Xanh ngọc'],
];
export const hats = [['non','Nón lá'], ['khan','Khăn đóng'], ['toc','Tóc tự nhiên']];
export const defaultLook = { form:'nam', coat:coats[0][0], hat:'non' };
export const guestLookKey = 'vietverse.guest.appearance.v1';

export function normalizeLook(value) {
  return {
    form:value?.form === 'nu' ? 'nu' : 'nam',
    coat:coats.some(([color]) => color === value?.coat) ? value.coat : defaultLook.coat,
    hat:hats.some(([id]) => id === value?.hat) ? value.hat : defaultLook.hat,
  };
}

export function readGuestLook() {
  try { return normalizeLook(JSON.parse(localStorage.getItem(guestLookKey))); }
  catch { return defaultLook; }
}
