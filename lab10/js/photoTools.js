// Даалгавар 2. Массивын аргууд
// Дүрэм: for, while ашиглахгүй. Оролтын массивыг өөрчлөхгүй, ШИНЭ массив буцаана.

const norm = (s) => String(s ?? '').trim().toLocaleLowerCase('mn');

// 1. Газраар шүүх (filter). place хоосон бол бүгдийг хуулбарлаж буцаана.
export const filterByPlace = (photos, place) =>
  place ? photos.filter((p) => p.place === place) : [...photos];

// 2. Нэр, газар, шошгоор хайх (filter + some). Хоосон эсвэл зөвхөн зайтай хайлт бол бүгд.
export const searchPhotos = (photos, query) => {
  const q = norm(query);
  if (q === '') return [...photos];
  return photos.filter((p) => [p.title, p.place, ...(p.tags ?? [])].some((s) => norm(s).includes(q)));
};

// 3. Эрэмбэлэх (toSorted — эх массивыг өөрчлөхгүй). key: 'date' | 'likes' | 'title'
export const sortPhotos = (photos, key = 'date', dir = 'asc') => {
  const sign = dir === 'desc' ? -1 : 1;
  return photos.toSorted((a, b) => {
    const x = a[key];
    const y = b[key];
    const diff = typeof x === 'number' && typeof y === 'number'
      ? x - y
      : String(x).localeCompare(String(y), 'mn');
    return sign * diff || a.id - b.id;
  });
};

// 4. Зөвхөн нэрсийг авах (map)
export const getTitles = (photos) => photos.map((p) => p.title);

// 5. Хамгийн их like-тай n зураг
export const topLiked = (photos, n = 3) =>
  photos.toSorted((a, b) => b.likes - a.likes || a.id - b.id).slice(0, Math.max(0, n));

// 6. Давхардалгүй бүх шошго (flatMap + Set), цагаан толгойн дарааллаар
export const uniqueTags = (photos) =>
  [...new Set(photos.flatMap((p) => p.tags ?? []))].toSorted((a, b) => a.localeCompare(b, 'mn'));

// 7. id-тай зургийн like-ийг 1-ээр нэмсэн ШИНЭ массив (map + spread)
export const likePhoto = (photos, id) =>
  photos.map((p) => (p.id === id ? { ...p, likes: p.likes + 1 } : p));

// 8. Газар бүрийн статистик: [{ place, count, likes }] (reduce + Object.entries + map)
export const placeStats = (photos) =>
  Object.entries(
    photos.reduce((acc, { place, likes }) => ({
      ...acc,
      [place]: { count: (acc[place]?.count ?? 0) + 1, likes: (acc[place]?.likes ?? 0) + likes },
    }), {}),
  ).map(([place, s]) => ({ place, ...s }));
