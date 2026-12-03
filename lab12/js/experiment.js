// Даалгавар 5. 5 дугаарыг дараалан (limit 1), 3-аар (limit 3), бүгдийг зэрэг (limit 5) шалгаж хугацааг хэмжинэ.
import { createMockApi } from './mockApi.js';
import { checkMany } from './checker.js';

export const SAMPLE = ['123457', '555555', '240177', '901234', '777777'];

// Онол: ceil(n / limit) "давалгаа", давалгаа бүр delay мс
export const theoretical = (n, limit, delay) => Math.ceil(n / Math.min(limit, n)) * delay;

export async function runExperiment({ numbers = SAMPLE, limits = [1, 3, numbers.length], delay = 300, now = () => performance.now() } = {}) {
  const rows = [];
  for (const limit of limits) {
    const api = createMockApi({ delayFor: () => delay, failRate: 0 });
    const start = now();
    await checkMany(numbers, { api, limit, retries: 0, timeout: delay * 10 });
    const measured = Math.round(now() - start);
    rows.push({ limit, theory: theoretical(numbers.length, limit, delay), measured, maxActive: api.stats.maxActive });
  }
  return rows;
}
