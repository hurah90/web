// Даалгавар 1. Функц — бүгд arrow функц

// n-ийг [min, max] завсарт барина
export const clamp = (n, min, max) => Math.min(Math.max(n, min), max);

// Rest параметр: хэдэн ч тоо авна. Хоосон бол 0.
export const average = (...nums) =>
  nums.length === 0 ? 0 : nums.reduce((sum, n) => sum + n, 0) / nums.length;

// Анхдагч утгатай параметр
export const greet = (name = 'Зочин') => `Сайн байна уу, ${name}!`;

// Closure: count хувьсагч гаднаас харагдахгүй, зөвхөн буцаасан функцуудаар өөрчлөгдөнө
export const makeCounter = (start = 0) => {
  let count = start;
  return {
    inc: () => ++count,
    dec: () => --count,
    get: () => count,
    reset: () => (count = start),
  };
};

// fn-ийг x дээр n удаа давтан хэрэглэнэ: fn(fn(...fn(x)))
export const applyN = (fn, n, x) =>
  Array.from({ length: Math.max(0, n) }).reduce((acc) => fn(acc), x);

// compose(f, g)(x) === f(g(x))
export const compose = (f, g) => (x) => f(g(x));
