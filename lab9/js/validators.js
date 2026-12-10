// Даалгавар 3 — Validation функцууд
// Функц бүр: зөв бол '' (хоосон мөр), буруу бол алдааны мессеж буцаана.

// Нэр: хоёр захын зайг хасна, хоосон биш, 2–50 тэмдэгт, тоо агуулахгүй
function validateName(value) {
  const name = value.trim();
  if (name === '') return 'Нэрээ оруулна уу.';
  if (name.length < 2) return 'Нэр дор хаяж 2 тэмдэгт байна.';
  if (name.length > 50) return 'Нэр 50 тэмдэгтээс хэтрэхгүй.';
  if (/\d/.test(name)) return 'Нэр тоо агуулж болохгүй.';
  return '';
}

// И-мэйл: хоосон биш, нэр@домэйн.өргөтгөл хэлбэр, зай агуулахгүй
function validateEmail(value) {
  if (value.trim() === '') return 'И-мэйлээ оруулна уу.';
  if (/\s/.test(value)) return 'И-мэйл зай агуулж болохгүй.';
  //            нэр      @  домэйн   .  өргөтгөл (2+ үсэг)
  const pattern = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-zA-Z]{2,}$/;
  if (!pattern.test(value)) return 'И-мэйл «нэр@домэйн.өргөтгөл» хэлбэртэй байна.';
  return '';
}

// Нууц үг: дор хаяж 8 тэмдэгт, зайгүй, үсэг (кирилл/латин) ба тоо агуулна
function validatePassword(value) {
  if (value === '') return 'Нууц үгээ оруулна уу.';
  if (value.length < 8) return 'Нууц үг дор хаяж 8 тэмдэгт байна.';
  if (/\s/.test(value)) return 'Нууц үг хоосон зай агуулж болохгүй.';
  if (!/[a-zA-Zа-яА-ЯёЁөӨүҮ]/.test(value)) return 'Нууц үг дор хаяж нэг үсэг агуулна.';
  if (!/\d/.test(value)) return 'Нууц үг дор хаяж нэг тоо агуулна.';
  return '';
}

// Мессеж: хоёр захын зайг хасна, 10–500 тэмдэгт
function validateMessage(value) {
  const message = value.trim();
  if (message === '') return 'Мессежээ бичнэ үү.';
  if (message.length < 10) return 'Мессеж дор хаяж 10 тэмдэгт байна.';
  if (message.length > 500) return 'Мессеж 500 тэмдэгтээс хэтрэхгүй.';
  return '';
}
