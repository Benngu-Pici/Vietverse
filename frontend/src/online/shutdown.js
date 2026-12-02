// Dọn dẹp online trước khi đăng xuất (REVIEW Pha 7 · mục 3).
// Module rất nhỏ, không import firebase: trang nào cũng import tĩnh được mà không kéo transport theo.
// useOnline đăng ký hàm dừng presence; ProfilePage gọi shutdownOnline() rồi mới signOut,
// để remove(connPath) và set(lastSeen) còn chạy khi auth.uid vẫn hợp lệ.

const hooks = new Set();

/** @param {() => (void|Promise<void>)} fn @returns {() => void} hủy đăng ký */
export function registerOnlineShutdown(fn) {
  if (typeof fn !== 'function') return () => {};
  hooks.add(fn);
  return () => { hooks.delete(fn); };
}

/** Dừng mọi phiên online đang chạy; không bao giờ ném lỗi, tối đa `timeoutMs`. */
export async function shutdownOnline(timeoutMs = 2000) {
  const list = [...hooks];
  hooks.clear();
  if (list.length === 0) return;
  const work = Promise.allSettled(list.map((fn) => {
    try {
      return Promise.resolve(fn());
    } catch {
      return Promise.resolve();
    }
  }));
  let timer;
  const limit = new Promise((resolve) => { timer = setTimeout(resolve, timeoutMs); });
  await Promise.race([work, limit]);
  clearTimeout(timer);
}
