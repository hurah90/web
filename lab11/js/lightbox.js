// Даалгавар 3. Lightbox

// ---------- Цэвэр функцүүд ----------
export const stepIndex = (i, delta, n) => (((i + delta) % n) + n) % n;

export const captionText = (photo, i, n) => `${i + 1} / ${n}. ${photo.title}, ${photo.place}`;

// ---------- DOM хэсэг: <dialog> ----------
// ← → сум, Esc (dialog өөрөө хаана), хаагдахад фокус нээсэн товч руу буцна.
export function createLightbox(dialog) {
  const img = dialog.querySelector('.lb__img');
  const caption = dialog.querySelector('.lb__caption');
  const prev = dialog.querySelector('.lb__prev');
  const next = dialog.querySelector('.lb__next');
  const close = dialog.querySelector('.lb__close');

  let list = [];
  let index = 0;
  let opener = null;

  const show = () => {
    const photo = list[index];
    img.src = photo.src;
    img.alt = photo.title;
    caption.textContent = captionText(photo, index, list.length);
  };
  const go = (delta) => {
    index = stepIndex(index, delta, list.length);
    show();
  };

  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  close.addEventListener('click', () => dialog.close());

  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); go(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); go(1); }
  });
  // Арын бараан хэсэг дээр дарвал хаана
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  // Esc, хаах товч, арын хэсэг: бүгд энд ирнэ
  dialog.addEventListener('close', () => opener?.focus());

  return {
    open(items, startIndex, from) {
      list = items;
      index = startIndex;
      opener = from;
      show();
      dialog.showModal();
      close.focus();
    },
  };
}
