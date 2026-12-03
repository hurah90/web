// Даалгавар 1. Like

// Closure: n нь гаднаас харагдахгүй. 0-ээс доош буухгүй.
export const createCounter = (start = 0) => {
  let n = start;
  return {
    inc: () => ++n,
    dec: () => (n = Math.max(0, n - 1)),
    get value() { return n; },
  };
};

// Immutable: эх Set-ийг өөрчлөхгүй, ШИНЭ Set буцаана
export const toggleInSet = (set, value) => {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
};
