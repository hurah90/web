// Даалгавар 1. sleep, withTimeout, retry

export const abortError = () => new DOMException('Хүсэлт цуцлагдлаа', 'AbortError');

export class TimeoutError extends Error {
  constructor(ms) {
    super(`${ms} мс дотор хариу ирсэнгүй`);
    this.name = 'TimeoutError';
    this.ms = ms;
  }
}

// ms хүлээнэ. signal цуцлагдвал шууд AbortError-оор reject болно.
export const sleep = (ms, { signal } = {}) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });

// task: Promise эсвэл (signal) => Promise.
// ms дотор дуусахгүй бол TimeoutError. Функц хэлбэрийн task-ийн хүсэлтийг бас цуцална.
export function withTimeout(task, ms) {
  const controller = new AbortController();
  const promise = typeof task === 'function' ? task(controller.signal) : task;
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new TimeoutError(ms);
      reject(err);              // эхлээд TimeoutError
      controller.abort(err);    // дараа нь хүсэлтийг зогсооно
    }, ms);
  });
  return Promise.race([Promise.resolve(promise), timeout]).finally(() => clearTimeout(timer));
}

// fn-ийг амжилттай болтол дахин оролдоно. Нийт оролдлого = retries + 1.
// Хүлээх хугацаа: delay, delay*2, delay*4, ... AbortError-ийг дахин оролдохгүй.
export async function retry(fn, { retries = 2, delay = 100, factor = 2, signal, shouldRetry = () => true } = {}) {
  for (let attempt = 0; ; attempt++) {
    if (signal?.aborted) throw abortError();
    try {
      return await fn(attempt);
    } catch (err) {
      const last = attempt >= retries;
      if (err?.name === 'AbortError' || last || !shouldRetry(err)) throw err;
      await sleep(delay * factor ** attempt, { signal });
    }
  }
}

// Аль нэг нь цуцлагдвал цуцлагдах signal
export function anySignal(signals) {
  const list = signals.filter(Boolean);
  if (list.length === 1) return list[0];
  if (typeof AbortSignal.any === 'function') return AbortSignal.any(list);
  const controller = new AbortController();
  list.forEach((s) => {
    if (s.aborted) controller.abort(s.reason);
    else s.addEventListener('abort', () => controller.abort(s.reason), { once: true });
  });
  return controller.signal;
}
