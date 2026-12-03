// Даалгавар 2–3. checkOne, mapLimit, checkMany
import { withTimeout, retry, anySignal } from './async.js';

export const NUMBER_RE = /^\d{6}$/;

// "123 456", "123-456" → "123456"
export const normalizeNumber = (raw) => String(raw ?? '').replace(/[\s-]/g, '');

// Нэг дугаар шалгана. ХЭЗЭЭ Ч шидэхгүй: үр дүнг status-аар ангилна.
//   ok       { number, status: 'ok', win, prize }
//   invalid  дугаар 6 оронтой тоо биш (серверт илгээхгүй)
//   timeout  бүх оролдлого хугацаа хэтэрсэн
//   error    серверийн алдаа (500 гэх мэт)
//   aborted  хэрэглэгч цуцалсан
export async function checkOne(raw, { api, timeout = 1500, retries = 1, retryDelay = 100, signal } = {}) {
  const number = normalizeNumber(raw);
  if (!NUMBER_RE.test(number)) {
    return { number: String(raw ?? ''), status: 'invalid', message: '6 оронтой тоо оруулна уу' };
  }
  if (signal?.aborted) return { number, status: 'aborted' };

  try {
    const data = await retry(
      () => withTimeout((timeoutSignal) => api.check(number, { signal: anySignal([signal, timeoutSignal]) }), timeout),
      { retries, delay: retryDelay, signal, shouldRetry: (err) => err?.status !== 400 },
    );
    return { number, status: 'ok', win: data.win, prize: data.prize };
  } catch (err) {
    if (signal?.aborted || err?.name === 'AbortError') return { number, status: 'aborted' };
    if (err?.name === 'TimeoutError') return { number, status: 'timeout', message: err.message };
    if (err?.status === 400) return { number, status: 'invalid', message: err.message };
    return { number, status: 'error', message: err?.message ?? String(err) };
  }
}

// items-ийг fn-ээр боловсруулна. Нэгэн зэрэг хамгийн ихдээ limit ажил.
// Үр дүнгийн дараалал оролтынхтой ижил. fn алдаа шидвэл бүхэлдээ reject болно.
export async function mapLimit(items, limit, fn) {
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError('limit нь 1-ээс их бүхэл тоо байна');
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

// Олон дугаар. onResult(result, index) нь дугаар бүр дуусах бүрд дуудагдана.
export function checkMany(numbers, { limit = 3, onResult, ...options } = {}) {
  return mapLimit(numbers, limit, async (number, i) => {
    const result = await checkOne(number, options);
    onResult?.(result, i);
    return result;
  });
}
