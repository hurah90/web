// Даалгавар 2 — Алгоритмын 8 функц
// Бэлэн функц (reduce, Math.max, reverse, split, includes, toLowerCase ...) ашиглаагүй.
// Зөвхөн давталт, нөхцөл, индекс (str[i]), .length ашигласан.

// ---------- Туслах: нэг тэмдэгтийг жижиг үсэг болгох ----------
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZАБВГДЕЁЖЗИЙКЛМНОӨПРСТУҮФХЦЧШЩЪЫЬЭЮЯ';
const LOWER = 'abcdefghijklmnopqrstuvwxyzабвгдеёжзийклмноөпрстуүфхцчшщъыьэюя';

function toLowerChar(ch) {
  for (let i = 0; i < UPPER.length; i++) {
    if (UPPER[i] === ch) return LOWER[i];
  }
  return ch;
}

function isLetterOrDigit(ch) {
  if (ch >= '0' && ch <= '9') return true;
  for (let i = 0; i < LOWER.length; i++) {
    if (LOWER[i] === ch || UPPER[i] === ch) return true;
  }
  return false;
}

// 1. 1-ээс n хүртэлх тооны нийлбэр. sumTo(5) → 15
function sumTo(n) {
  let sum = 0;
  for (let i = 1; i <= n; i++) {
    sum += i;
  }
  return sum;
}

// 2. Факториал. factorial(5) → 120, factorial(0) → 1
function factorial(n) {
  if (n < 0) return undefined; // сөрөг тооны факториал тодорхойлогдоогүй
  let result = 1;
  for (let i = 2; i <= n; i++) {
    result *= i;
  }
  return result;
}

// 3. Анхны тоо эсэх. isPrime(7) → true, isPrime(1) → false
function isPrime(n) {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) { // √n хүртэл шалгахад хангалттай
    if (n % i === 0) return false;
  }
  return true;
}

// 4. FizzBuzz: 1..n массив. 3-т хуваагдвал "Fizz", 5-д "Buzz", 15-д "FizzBuzz"
function fizzBuzz(n) {
  const result = [];
  for (let i = 1; i <= n; i++) {
    let value;
    if (i % 15 === 0) value = 'FizzBuzz';
    else if (i % 3 === 0) value = 'Fizz';
    else if (i % 5 === 0) value = 'Buzz';
    else value = '' + i;
    result[result.length] = value;
  }
  return result;
}

// 5. Эгшгийн тоо (латин + кирилл). countVowels("Монгол Hello") → 4
function countVowels(str) {
  const vowels = 'aeiouаэиоуөүеёюяы';
  let count = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = toLowerChar(str[i]);
    for (let j = 0; j < vowels.length; j++) {
      if (ch === vowels[j]) {
        count++;
        break;
      }
    }
  }
  return count;
}

// 6. Палиндром эсэх (том/жижиг үсэг, зай, цэг таслалыг үл тооно).
// isPalindrome("A man, a plan, a canal: Panama") → true
function isPalindrome(str) {
  let left = 0;
  let right = str.length - 1;
  while (left < right) {
    if (!isLetterOrDigit(str[left])) { left++; continue; }
    if (!isLetterOrDigit(str[right])) { right--; continue; }
    if (toLowerChar(str[left]) !== toLowerChar(str[right])) return false;
    left++;
    right--;
  }
  return true;
}

// 7. Массивын хамгийн их утга. maxOf([3, 9, 2]) → 9, maxOf([]) → undefined
function maxOf(arr) {
  if (arr.length === 0) return undefined;
  let max = arr[0];
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] > max) max = arr[i];
  }
  return max;
}

// 8. Цифрүүдийн нийлбэр. digitSum(1234) → 10, digitSum(-56) → 11
function digitSum(n) {
  if (n < 0) n = -n;
  let sum = 0;
  while (n > 0) {
    const digit = n % 10;
    sum += digit;
    n = (n - digit) / 10; // Math.floor-гүйгээр сүүлийн цифрийг хасна
  }
  return sum;
}

// ---------- Console дээр шалгах ----------
console.log('--- algorithms.js ---');
console.table([
  { 'Функц': 'sumTo(5)',                      'Хүлээгдэх': 15,     'Үр дүн': sumTo(5) },
  { 'Функц': 'factorial(5)',                  'Хүлээгдэх': 120,    'Үр дүн': factorial(5) },
  { 'Функц': 'factorial(0)',                  'Хүлээгдэх': 1,      'Үр дүн': factorial(0) },
  { 'Функц': 'isPrime(7)',                    'Хүлээгдэх': true,   'Үр дүн': isPrime(7) },
  { 'Функц': 'isPrime(1)',                    'Хүлээгдэх': false,  'Үр дүн': isPrime(1) },
  { 'Функц': 'fizzBuzz(15)',                  'Хүлээгдэх': '…Fizz,14,FizzBuzz', 'Үр дүн': '' + fizzBuzz(15) },
  { 'Функц': 'countVowels("Монгол Hello")',   'Хүлээгдэх': 4,      'Үр дүн': countVowels('Монгол Hello') },
  { 'Функц': 'isPalindrome("Racecar")',       'Хүлээгдэх': true,   'Үр дүн': isPalindrome('Racecar') },
  { 'Функц': 'isPalindrome("A man, a plan, a canal: Panama")', 'Хүлээгдэх': true, 'Үр дүн': isPalindrome('A man, a plan, a canal: Panama') },
  { 'Функц': 'isPalindrome("Зураг")',         'Хүлээгдэх': false,  'Үр дүн': isPalindrome('Зураг') },
  { 'Функц': 'maxOf([3, 9, -2, 7])',          'Хүлээгдэх': 9,      'Үр дүн': maxOf([3, 9, -2, 7]) },
  { 'Функц': 'digitSum(1234)',                'Хүлээгдэх': 10,     'Үр дүн': digitSum(1234) },
]);
