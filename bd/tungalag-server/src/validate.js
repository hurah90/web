// Захиалгыг серверт ДАХИН шалгана. Frontend-ийн шалгалтыг DevTools-оор тойрч болдог тул
// сервер хэзээ ч хэрэглэгчээс ирсэн өгөгдөлд итгэхгүй.

export const DISTRICTS = [
  'Багануур', 'Багахангай', 'Баянгол', 'Баянзүрх', 'Налайх',
  'Сонгинохайрхан', 'Сүхбаатар', 'Хан-Уул', 'Чингэлтэй', 'Орон нутаг',
];
export const PRODUCT_TYPES = ['sink', 'counter', 'jug', 'part'];
export const STATUSES = ['new', 'confirmed', 'installed', 'cancelled'];

const pad = (x) => String(x).padStart(2, '0');
export const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Мөр биш бол '', удирдах тэмдэгтийг хасаж trim хийгээд max тэмдэгтээр таслана
const text = (v, max) =>
  typeof v === 'string' ? [...v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()].slice(0, max).join('') : '';

const isRealDate = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
};

// Буцаах: { ok, data, errors }. errors-ийн түлхүүр нь формын талбарын нэртэй ижил.
export function validateOrder(body, today = localDate()) {
  const errors = {};
  const src = body && typeof body === 'object' ? body : {};

  const name = text(src.name, 100);
  if ([...name].length < 2) errors.name = 'Нэрээ бичнэ үү (2-оос дээш тэмдэгт).';

  const phone = typeof src.phone === 'string' ? src.phone.replace(/[\s-]/g, '') : '';
  if (!/^\d{8}$/.test(phone)) errors.phone = '8 оронтой утасны дугаар оруулна уу.';

  const district = text(src.district, 40);
  if (!DISTRICTS.includes(district)) errors.district = 'Дүүргээ жагсаалтаас сонгоно уу.';

  const installDate = text(src.installDate, 10);
  if (installDate && !isRealDate(installDate)) errors.installDate = 'Огноо буруу байна.';
  else if (installDate && installDate <= today) errors.installDate = 'Маргаашаас хойших өдөр сонгоно уу.';

  const note = text(src.note, 500);

  // Бараа: [{ id, qty }], ижил id-г нийлүүлнэ
  const merged = new Map();
  const rawItems = Array.isArray(src.items) ? src.items : [];
  if (rawItems.length === 0 || rawItems.length > 10) {
    errors.items = 'Дор хаяж нэг бараа сонгоно уу (10-аас ихгүй).';
  } else {
    for (const it of rawItems) {
      const id = typeof it?.id === 'string' ? it.id.trim() : '';
      const qty = Number(it?.qty);
      if (!/^[a-z0-9-]{1,20}$/.test(id) || !Number.isInteger(qty) || qty < 1 || qty > 20) {
        errors.items = 'Барааны мэдээлэл буруу байна.';
        break;
      }
      merged.set(id, Math.min(20, (merged.get(id) ?? 0) + qty));
    }
  }

  return {
    ok: Object.keys(errors).length === 0,
    data: {
      name,
      phone,
      district,
      installDate: installDate || null,
      note: note || null,
      items: [...merged].map(([id, qty]) => ({ id, qty })),
    },
    errors,
  };
}
