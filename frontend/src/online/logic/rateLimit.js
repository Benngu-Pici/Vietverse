// Giới hạn tốc độ gửi tin phía client (docs/specs/T21.md mục 3). Logic thuần, không đụng đồng hồ hệ thống.

const WINDOW_MS = 60_000;

/**
 * @param {{ minIntervalMs:number, perMinute:number }} cfg
 * @returns {{ check(now:number): {ok:boolean, retryInMs:number}, record(now:number): void }}
 */
export function createRateLimiter(cfg = {}) {
  const minIntervalMs = Math.max(0, Number(cfg.minIntervalMs) || 0);
  const perMinute = Math.max(1, Math.floor(Number(cfg.perMinute) || 1));
  let times = [];

  const prune = (now) => {
    times = times.filter((t) => t > now - WINDOW_MS);
  };

  return {
    check(now) {
      let retry = 0;
      if (times.length) {
        const since = now - times[times.length - 1];
        if (since < minIntervalMs) retry = Math.max(retry, minIntervalMs - since);
      }
      const recent = times.filter((t) => t > now - WINDOW_MS);
      if (recent.length >= perMinute) {
        const pivot = recent[recent.length - perMinute];
        retry = Math.max(retry, pivot + WINDOW_MS - now);
      }
      return retry > 0 ? { ok: false, retryInMs: retry } : { ok: true, retryInMs: 0 };
    },
    record(now) {
      times.push(now);
      prune(now);
    },
  };
}
