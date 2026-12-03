// Лаб 9-ийн validator-уудтай ижил загвар: зөв бол '' (хоосон мөр), буруу бол алдааны мессеж.
export function validateDate(value, today = new Date()) {
  const v = String(value ?? '').trim();
  if (v === '') return 'Огноогоо оруулна уу.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'Огноо ОООО-СС-ӨӨ хэлбэртэй байна.';

  const [y, m, d] = v.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    return 'Ийм огноо байхгүй.';
  }
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (date > startOfToday) return 'Ирээдүйн огноо байж болохгүй.';
  return '';
}
