// Даалгавар 5. Хугацааны туршилт. Ажиллуулах: lab12 хавтсанд  node tests/bench.js
import { runExperiment, SAMPLE } from '../js/experiment.js';

const delay = 300;
console.log(`${SAMPLE.length} дугаар, сервер бүр ${delay} мс\n`);
const rows = await runExperiment({ delay });
console.table(rows.map((r) => ({
  'Горим': r.limit === 1 ? 'дараалан' : r.limit >= SAMPLE.length ? 'бүгдийг зэрэг' : `${r.limit}-аар`,
  'limit': r.limit,
  'Онол (мс)': r.theory,
  'Хэмжсэн (мс)': r.measured,
  'Зөрүү (мс)': r.measured - r.theory,
  'Зэрэг хүсэлт': r.maxActive,
})));
