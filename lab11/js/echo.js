// Даалгавар 4. Аюулгүй хайлт

// XSS НҮХ (өмнөх код):
//   out.innerHTML = 'Та «' + q + '» гэж хайлаа. ' + count + ' зураг олдлоо.';
// Хайлтын талбарт  <img src=x onerror="alert(document.cookie)">  гэж бичихэд
// хөтөч үүнийг жинхэнэ <img> болгож, onerror доторх скрипт ажилладаг байв.
//
// ЗАСВАР: хэрэглэгчийн текстийг HTML-д оруулахын өмнө escapeHtml-ээр
// < > & " ' тэмдэгтүүдийг entity болгоно. Ингэснээр текст зөвхөн текст хэвээр харагдана.
// (Зөвхөн текст харуулах бол textContent ашиглах нь хамгийн энгийн.)

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ENTITIES[ch]);

// Сүүлийн дуудлагаас хойш ms хугацаа өнгөрсний дараа л fn-ийг нэг удаа дуудна
export const debounce = (fn, ms = 250) => {
  let timer;
  const debounced = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
};

export const searchList = (photos, query) => {
  const q = String(query ?? '').trim().toLocaleLowerCase('mn');
  if (q === '') return [...photos];
  return photos.filter((p) => `${p.title} ${p.place}`.toLocaleLowerCase('mn').includes(q));
};

export const echoHtml = (query, count) => {
  const q = String(query ?? '').trim();
  if (q === '') return '';
  return `Та «<mark>${escapeHtml(q)}</mark>» гэж хайлаа. ${count} зураг олдлоо.`;
};

export function renderEcho(out, query, count) {
  out.innerHTML = echoHtml(query, count); // escapeHtml хийгдсэн тул аюулгүй
}
