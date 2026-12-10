// Даалгавар 4 — Validation-ийг form-той холбох
// validators.js-ийн дараа ачаалагдана.

const form = document.getElementById('feedback-form');
const successBox = document.getElementById('form-success');
const messageCounter = document.getElementById('message-counter');

// Талбар бүр ↔ түүний validation функц
const fields = {
  name: validateName,
  email: validateEmail,
  password: validatePassword,
  message: validateMessage,
};

// Нэг талбарыг шалгаж, алдааг доор нь харуулна. Зөв бол true.
function checkField(fieldName) {
  const input = form.elements[fieldName];
  const errorEl = document.getElementById(fieldName + '-error');
  const error = fields[fieldName](input.value);

  errorEl.textContent = error;
  input.classList.toggle('is-invalid', error !== '');
  input.classList.toggle('is-valid', error === '');
  input.setAttribute('aria-invalid', error !== '' ? 'true' : 'false');

  return error === '';
}

// Хэрэглэгч талбараас гармагц (blur) шалгана,
// нэг удаа алдаа гарсан бол бичих бүрд (input) дахин шалгана.
for (const fieldName in fields) {
  const input = form.elements[fieldName];

  input.addEventListener('blur', () => checkField(fieldName));
  input.addEventListener('input', () => {
    successBox.hidden = true;
    if (input.classList.contains('is-invalid')) checkField(fieldName);
  });
}

// Мессежийн тэмдэгт тоолуур
form.elements.message.addEventListener('input', () => {
  const length = form.elements.message.value.trim().length;
  messageCounter.textContent = length + ' / 500';
  messageCounter.classList.toggle('is-over', length > 500);
});

// Илгээх
form.addEventListener('submit', (event) => {
  event.preventDefault();

  let firstInvalid = null;
  for (const fieldName in fields) {
    const ok = checkField(fieldName);
    if (!ok && firstInvalid === null) firstInvalid = form.elements[fieldName];
  }

  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }

  // Бүх талбар зөв
  console.table({
    name: form.elements.name.value.trim(),
    email: form.elements.email.value,
    message: form.elements.message.value.trim(),
  });

  successBox.hidden = false;
  form.reset();
  messageCounter.textContent = '0 / 500';
  for (const fieldName in fields) {
    form.elements[fieldName].classList.remove('is-valid', 'is-invalid');
    form.elements[fieldName].removeAttribute('aria-invalid');
  }
});
