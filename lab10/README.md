# Лаб 10. Функц, массив, объект, class: цомгийн өгөгдөл

## Ажиллуулах

- Хуудас: `D:\web`-ийг VS Code Live Server-ээр нээгээд `lab10/index.html` руу орно. ES module тул `file://`-аар шууд нээвэл ажиллахгүй.
- Тест: `lab10` хавтсанд `node tests/run-tests.js` (эсвэл `npm test`). Одоогоор 56 тест бүгд давж байна.

## Файлууд

| Файл | Агуулга |
|---|---|
| `js/utils.js` | `clamp`, `average`, `greet`, `makeCounter`, `applyN`, `compose`. Бүгд arrow функц. |
| `js/photoTools.js` | `filterByPlace`, `searchPhotos`, `sortPhotos`, `getTitles`, `topLiked`, `uniqueTags`, `likePhoto`, `placeStats`. for/while байхгүй, шинэ массив буцаана. |
| `js/objectTools.js` | `pick`, `omit`, `merge`, `updatePhoto`, `addTag`, `describe`, `groupByPlace`, `indexById`, мөн нэмэлт `groupByPlaceNative`. |
| `js/album.js` | `class Album` (`#photos`, `size`, `photos`, `find`, `add`, `remove`, `like`, `toJSON`, `static from`) ба `class FeaturedAlbum extends Album`. |
| `js/app.js` | Бэлэн `makeCard`, `renderCards`, мөн `currentList()`, like ба шүүлтүүрийн listener, нэмэх form. |
| `js/bugs.js` | Алдаатай байсан 3 функц, тус бүрийн засвар. |
| `js/validateDate.js` | Нэмэх form-ын огнооны шалгалт (Лаб 9-ийн validator-уудтай ижил загвар). |
| `tests/run-tests.js` | Тестүүд. |

## Тайлан

### Даалгавар 4. Album ба хуудас

- `#photos` нь private талбар. `album.photos = []` гэж оноох гэвэл TypeError шиднэ (setter байхгүй). `Object.keys(album)` хоосон байна.
- `photos` getter нь `structuredClone` ашиглан ГҮН хуулбар буцаадаг. Буцаасан объектын `tags`-д push хийсэн ч цомог өөрчлөгдөхгүй.
- Like товч дарахад `album.like(id)` дуудагдаж, `render()` дахин зурна. Шинэ DOM үүсэх тул фокусыг ижил `data-id`-тай товч руу буцаана.
- `JSON.stringify(album)` нь `toJSON()`-ийг дуудна. `FeaturedAlbum.from(...)`-аар localStorage-оос сэргээнэ.

### Даалгавар 5. Олсон алдаанууд

| Функц | Алдаа | Хэрхэн олсон | Засвар |
|---|---|---|---|
| `averageLikes` | `reduce`-д анхны утга байхгүй. Эхний `sum` нь объект болж, үр дүн NaN гарсан. | reduce дотор `console.log(sum)` | анхны утга `0`, хоосон массивт `0` |
| `newestFirst` | `'2024-07-14' - '2024-06-28'` нь NaN тул эрэмбэлэгдээгүй. | comparator дотор breakpoint тавьсан | `b.date.localeCompare(a.date)` |
| `findByTitle` | `p.title = title` (оноолт). Үргэлж эхний зургийг буцааж, нэрийг нь сольсон. | дуудахын өмнө ба дараа `console.log(photos[0].title)` | `===`, том жижиг үсэг ялгахгүй |

### Нэмэлт. Object.groupBy-ийн хөтчийн дэмжлэг (caniuse)

`groupByPlaceNative` нь `Object.groupBy(photos, ({ place }) => place)`-ээр бичигдсэн.

- Chrome 117, Edge 117, Firefox 119, Safari 17.4-өөс дэмжигдэнэ. Node.js 21-ээс эхэлсэн.
- MDN-д 2024 оны 3-р сараас «Baseline 2024, newly available» гэж тэмдэглэсэн. Өөрөөр хэлбэл шинэ хөтчүүдэд ажиллана, хуучин хөтөч, төхөөрөмж дээр ажиллахгүй байж болно.
- caniuse дээр KaiOS, UC Browser, QQ Browser зэрэгт дэмжлэггүй, Samsung Internet 24-өөс эхэлж дэмжигдэнэ.
- Анхаарах зүйл: `Object.groupBy`-ийн үр дүн prototype-гүй объект. Тестэд `{ ...result }` болгож энгийн объекттой харьцуулсан.
- Хуучин хөтөчийг дэмжих шаардлагатай бол `reduce` хувилбар (`groupByPlace`) эсвэл core-js polyfill ашиглана.

### MDN

- `structuredClone()`: объектын гүн хуулбар. `Album`-ийн getter-үүдэд ашигласан.
- `Array.prototype.toSorted()`: эх массивыг өөрчлөхгүйгээр эрэмбэлсэн шинэ массив буцаана. `sortPhotos`, `topLiked`-д ашигласан.
- `Object.groupBy()`: дээрх хэсгийг үзнэ үү.

### Өөрийн 5 шинэ тест

1. Хоосон массив дээр функцууд алдаагүй хоосон үр дүн буцаана.
2. Давхардсан like: хоёр удаа дарахад 2-оор нэмэгдэнэ.
3. Зөвхөн зай (space, tab, newline) бүхий хайлт бүх зургийг буцаана.
4. Хайлтын захын зайг үл тоомсорлоно.
5. Хоосон цомогт `add` хийхэд id = 1 болно.
