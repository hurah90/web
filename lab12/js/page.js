// Даалгавар 4. Хуудас: setBusy, showResult, onSubmit, цуцлах
// Хэрэглэгчийн дугаарыг ҮРГЭЛЖ textContent-ээр харуулна (innerHTML ашиглахгүй).
import { checkMany } from './checker.js';

const money = (n) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export const parseNumbers = (text) =>
  String(text ?? '').split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);

export function resultText(result) {
  switch (result.status) {
    case 'ok':      return result.win ? `Хожсон: ${money(result.prize)}₮` : 'Хожоогүй';
    case 'invalid': return 'Буруу дугаар (6 оронтой тоо)';
    case 'timeout': return 'Хугацаа хэтэрсэн';
    case 'error':   return 'Серверийн алдаа';
    case 'aborted': return 'Цуцлагдсан';
    default:        return 'Хүлээж байна';
  }
}

export function setBusy(ui, busy) {
  ui.submit.disabled = busy;
  ui.cancel.disabled = !busy;
  ui.input.readOnly = busy;
  ui.limit.disabled = busy;
  ui.form.setAttribute('aria-busy', String(busy));
  if (busy) ui.status.textContent = 'Шалгаж байна…';
}

function makeItem(doc, number) {
  const li = doc.createElement('li');
  li.className = 'res res--pending';
  const num = doc.createElement('span');
  num.className = 'res__num';
  num.textContent = number;
  const msg = doc.createElement('span');
  msg.className = 'res__msg';
  msg.textContent = 'Хүлээж байна';
  li.append(num, msg);
  return li;
}

export function renderPending(list, numbers, doc = document) {
  list.replaceChildren(...numbers.map((n) => makeItem(doc, n)));
}

// index дахь мөрийг үр дүнгээр шинэчилнэ (мөр байхгүй бол нэмнэ)
export function showResult(list, result, index, doc = document) {
  let li = list.children[index];
  if (!li) {
    li = makeItem(doc, result.number);
    list.append(li);
  }
  li.className = `res res--${result.status}${result.win ? ' res--win' : ''}`;
  li.children[0].textContent = result.number;
  li.children[1].textContent = resultText(result);
  return li;
}

export function summary(results, ms) {
  const count = (pred) => results.filter(pred).length;
  const parts = [
    `${count((r) => r.win)} хожсон`,
    `${count((r) => r.status === 'ok' && !r.win)} хожоогүй`,
  ];
  const short = { invalid: 'буруу дугаар', timeout: 'хугацаа хэтэрсэн', error: 'серверийн алдаа', aborted: 'цуцлагдсан' };
  Object.entries(short).forEach(([status, label]) => {
    const n = count((r) => r.status === status);
    if (n) parts.push(`${n} ${label}`);
  });
  return `${results.length} дугаар ${ms} мс-д шалгагдлаа: ${parts.join(', ')}.`;
}

// ui: { form, input, limit, submit, cancel, list, status }
export function createApp({ ui, api, doc = document, now = () => performance.now() }) {
  let controller = null;

  async function onSubmit(event) {
    event?.preventDefault?.();
    if (controller) return null;
    const numbers = parseNumbers(ui.input.value);
    if (numbers.length === 0) {
      ui.status.textContent = 'Дор хаяж нэг дугаар оруулна уу.';
      return [];
    }
    controller = new AbortController();
    renderPending(ui.list, numbers, doc);
    setBusy(ui, true);
    const start = now();
    const results = await checkMany(numbers, {
      api,
      limit: Number(ui.limit.value) || 3,
      signal: controller.signal,
      onResult: (result, i) => showResult(ui.list, result, i, doc),
    });
    controller = null;
    setBusy(ui, false);
    ui.status.textContent = summary(results, Math.round(now() - start));
    return results;
  }

  function cancel() {
    controller?.abort();
  }

  return { onSubmit, cancel, get running() { return controller !== null; } };
}
