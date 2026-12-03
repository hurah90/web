// Даалгавар 5. Алдаа олох
// Функц бүр нэг алдаатай байсан. Алдаатай мөрийг тайлбарт үлдээж, засварыг доор нь бичив.

// 1. Дундаж like
// АЛДАА:  return photos.reduce((sum, p) => sum + p.likes) / photos.length;
// Тест: averageLikes([{likes:2},{likes:4}]) → NaN гарсан.
// Олсон нь: reduce дотор console.log(sum) хийхэд эхний sum нь {likes:2} ОБЪЕКТ байв.
//   Анхны утга (0) өгөөгүй тул reduce эхний элементийг sum болгодог.
//   '[object Object]4' гэсэн мөр болж, хуваахад NaN.
// ЗАСВАР: анхны утга 0, хоосон массивт 0 буцаана.
export const averageLikes = (photos) =>
  photos.length === 0 ? 0 : photos.reduce((sum, p) => sum + p.likes, 0) / photos.length;

// 2. Шинэ нь эхэндээ эрэмбэлэх
// АЛДАА:  return photos.toSorted((a, b) => b.date - a.date);
// Тест: эрэмбэ огт өөрчлөгдөөгүй.
// Олсон нь: comparator дотор breakpoint тавихад b.date - a.date = NaN.
//   '2024-07-14' мэт мөрүүдийг хасахад NaN гардаг, sort NaN-ийг 0 гэж үздэг.
// ЗАСВАР: YYYY-MM-DD мөрийг шууд localeCompare-аар харьцуулна.
export const newestFirst = (photos) => photos.toSorted((a, b) => b.date.localeCompare(a.date));

// 3. Нэрээр хайх
// АЛДАА:  return photos.find((p) => (p.title = title));
// Тест: ямар нэр өгсөн ч эхний зураг буцсан, эхний зургийн нэр солигдсон.
// Олсон нь: дуудахаас өмнө ба дараа нь console.log(photos[0].title) → өөр утга.
//   = нь харьцуулалт биш ОНООЛТ. Үр дүн нь үнэн утга тул эхний элемент олддог.
// ЗАСВАР: === ашиглаж, том жижиг үсэг ба захын зайг үл тоомсорлоно.
export const findByTitle = (photos, title) => {
  const q = String(title).trim().toLocaleLowerCase('mn');
  return photos.find((p) => p.title.toLocaleLowerCase('mn') === q);
};
