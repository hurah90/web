// Даалгавар 3. Объект
// Spread (...), destructuring, rest ашиглана. Оролтын объект, массивыг өөрчлөхгүй.

// 1. Зөвхөн заасан түлхүүрүүдийг авах (rest параметр)
export const pick = (obj, ...keys) =>
  Object.fromEntries(keys.filter((k) => k in obj).map((k) => [k, obj[k]]));

// 2. Заасан түлхүүрүүдийг хасах (destructuring [k, v])
export const omit = (obj, ...keys) =>
  Object.fromEntries(Object.entries(obj).filter(([k]) => !keys.includes(k)));

// 3. Олон объектыг нэгтгэх. Сүүлийнх нь давуу.
export const merge = (...objs) => objs.reduce((acc, o) => ({ ...acc, ...o }), {});

// 4. Зургийг шинэчлэх. id-г өөрчлөхийг зөвшөөрөхгүй (rest-ээр id-г салгана).
export const updatePhoto = (photo, changes) => {
  const { id, ...rest } = changes;
  return { ...photo, ...rest };
};

// 5. Шошго нэмэх. Давхардсан, хоосон шошгыг нэмэхгүй.
export const addTag = (photo, tag) => {
  const t = String(tag ?? '').trim();
  const tags = photo.tags ?? [];
  return { ...photo, tags: t === '' || tags.includes(t) ? [...tags] : [...tags, t] };
};

// 6. Нэг мөр тайлбар (параметрт destructuring + анхдагч утга)
export const describe = ({ title, place = 'Тодорхойгүй', likes = 0 }) =>
  `${title} (${place}), ${likes} like`;

// 7. Газраар бүлэглэх (reduce + spread)
export const groupByPlace = (photos) =>
  photos.reduce((acc, p) => ({ ...acc, [p.place]: [...(acc[p.place] ?? []), p] }), {});

// 8. id-аар хайх хүснэгт: { 1: {title, ...}, 2: {...} } (rest-ээр id-г салгана)
export const indexById = (photos) =>
  Object.fromEntries(photos.map(({ id, ...rest }) => [id, rest]));

// Нэмэлт: groupByPlace-ийг Object.groupBy-аар (ES2024). Үр дүн нь prototype-гүй объект.
export const groupByPlaceNative = (photos) => Object.groupBy(photos, ({ place }) => place);
