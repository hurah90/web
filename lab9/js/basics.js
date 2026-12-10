// Даалгавар 1 — Хувьсагч, төрөл, хөрвүүлэлтийн туршилт
// Browser-ийн Console (F12) дээр үр дүнг харна.

// ---------- 1. Хувьсагч ----------
const albumTitle = 'Зуны аялал';   // өөрчлөгдөхгүй утга → const
let photoCount = 24;               // өөрчлөгдөх утга → let
photoCount = photoCount + 1;
// var-ыг ашиглахгүй: block scope-гүй, hoisting-оос болж алдаа гаргадаг

console.log('Цомог:', albumTitle, '| Зураг:', photoCount);

// ---------- 2. Төрлүүд (typeof) ----------
const samples = {
  string: 'Сайн байна уу',
  number: 42,
  float: 3.14,
  boolean: true,
  undefined: undefined,
  null: null,
  array: [1, 2, 3],
  object: { name: 'Bat' },
  function: function () {},
  bigint: 10n,
  symbol: Symbol('id'),
};

const typeRows = [];
for (const key in samples) {
  typeRows[typeRows.length] = { 'Утга': key, 'typeof': typeof samples[key] };
}
console.log('--- typeof ---');
console.table(typeRows);
// Анхаар: typeof null === 'object' (JS-ийн түүхэн алдаа)
//         typeof []   === 'object' → массив эсэхийг Array.isArray()-аар шалгана

// ---------- 3. Төрөл хөрвүүлэлт ----------
const conversions = [
  { 'Илэрхийлэл': '"5" + 3',          'Үр дүн': '5' + 3 },           // "53"  (string залгалт)
  { 'Илэрхийлэл': '"5" - 3',          'Үр дүн': '5' - 3 },           // 2     (тоо болгоно)
  { 'Илэрхийлэл': '"5" * "2"',        'Үр дүн': '5' * '2' },         // 10
  { 'Илэрхийлэл': 'Number("42")',     'Үр дүн': Number('42') },      // 42
  { 'Илэрхийлэл': 'Number("42px")',   'Үр дүн': Number('42px') },    // NaN
  { 'Илэрхийлэл': 'parseInt("42px")', 'Үр дүн': parseInt('42px') },  // 42
  { 'Илэрхийлэл': 'Number("")',       'Үр дүн': Number('') },        // 0
  { 'Илэрхийлэл': 'String(123)',      'Үр дүн': String(123) },       // "123"
  { 'Илэрхийлэл': 'Boolean("")',      'Үр дүн': Boolean('') },       // false
  { 'Илэрхийлэл': 'Boolean("0")',     'Үр дүн': Boolean('0') },      // true
  { 'Илэрхийлэл': 'Boolean(0)',       'Үр дүн': Boolean(0) },        // false
  { 'Илэрхийлэл': '5 == "5"',         'Үр дүн': 5 == '5' },          // true  (төрөл хөрвүүлнэ)
  { 'Илэрхийлэл': '5 === "5"',        'Үр дүн': 5 === '5' },         // false (төрөл шалгана)
  { 'Илэрхийлэл': 'null == undefined','Үр дүн': null == undefined }, // true
  { 'Илэрхийлэл': 'typeof NaN',       'Үр дүн': typeof NaN },        // "number"
];
console.log('--- Хөрвүүлэлт ---');
console.table(conversions);

// ---------- 4. 0.1 + 0.2 ----------
const sum = 0.1 + 0.2;
console.log('--- 0.1 + 0.2 ---');
console.table([
  { 'Илэрхийлэл': '0.1 + 0.2',                         'Үр дүн': sum },                                   // 0.30000000000000004
  { 'Илэрхийлэл': '0.1 + 0.2 === 0.3',                 'Үр дүн': sum === 0.3 },                           // false
  { 'Илэрхийлэл': '(0.1 + 0.2).toFixed(2)',            'Үр дүн': sum.toFixed(2) },                        // "0.30"
  { 'Илэрхийлэл': 'Math.abs(sum - 0.3) < EPSILON',     'Үр дүн': Math.abs(sum - 0.3) < Number.EPSILON },  // true
  { 'Илэрхийлэл': '(0.1*10 + 0.2*10) / 10',            'Үр дүн': (0.1 * 10 + 0.2 * 10) / 10 },            // 0.3
]);
// Шалтгаан: тоог IEEE 754 хоёртын бутархайгаар хадгалдаг тул 0.1, 0.2-ыг
// яг төлөөлж чадахгүй. Мөнгө тооцохдоо бүхэл тоогоор (мөнгө → төгрөг/мөнгө) ажиллана.
