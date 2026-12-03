// Жишиг сервер. Жинхэнэ сүлжээ байхгүй: хугацаа хүлээж, заримдаа алдаа гаргана.
import { sleep } from './async.js';

// Хожлын дүрэм: 777777 бол супер шагнал, 77-оор төгсвөл 50 000₮, 7-оор төгсвөл 5 000₮
export const prizeFor = (number) => {
  if (number === '777777') return 1_000_000;
  if (number.endsWith('77')) return 50_000;
  if (number.endsWith('7')) return 5_000;
  return 0;
};

const httpError = (status, message) => Object.assign(new Error(`${status}: ${message}`), { status });

// Тохиргоо:
//   minDelay, maxDelay  хариу ирэх хугацааны завсар (мс)
//   failRate            санамсаргүй 500 алдааны магадлал (0..1)
//   delayFor(number)    тодорхой хугацаа (тестэд)
//   fail(number, n)     n дахь дуудлагад алдаа гаргах эсэх (тестэд)
export function createMockApi({
  minDelay = 150, maxDelay = 900, failRate = 0.1, random = Math.random, delayFor, fail,
} = {}) {
  const stats = { calls: 0, active: 0, maxActive: 0 };
  const callsByNumber = new Map();

  async function check(number, { signal } = {}) {
    stats.calls++;
    stats.active++;
    stats.maxActive = Math.max(stats.maxActive, stats.active);
    const n = (callsByNumber.get(number) ?? 0) + 1;
    callsByNumber.set(number, n);
    try {
      const ms = delayFor ? delayFor(number) : minDelay + random() * (maxDelay - minDelay);
      await sleep(ms, { signal });
      if (!/^\d{6}$/.test(number)) throw httpError(400, 'буруу дугаар');
      const shouldFail = fail ? fail(number, n) : random() < failRate;
      if (shouldFail) throw httpError(500, 'серверийн алдаа');
      const prize = prizeFor(number);
      return { number, win: prize > 0, prize };
    } finally {
      stats.active--;
    }
  }

  return { check, stats };
}

// Хуудсанд ашиглах анхдагч сервер
export const api = createMockApi();
