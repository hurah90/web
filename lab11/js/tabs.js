// Даалгавар 2. Tab

// ---------- Цэвэр функцүүд ----------

// Индексийг [0, n) завсарт эргүүлнэ: -1 → n-1, n → 0
export const wrapIndex = (i, n) => ((i % n) + n) % n;

// Товчлуураас шинэ tab-ийн индекс. Хамааралгүй товч бол null.
export const tabIndexFromKey = (key, current, n) => {
  switch (key) {
    case 'ArrowRight': return wrapIndex(current + 1, n);
    case 'ArrowLeft':  return wrapIndex(current - 1, n);
    case 'Home':       return 0;
    case 'End':        return n - 1;
    default:           return null;
  }
};

export const filterByTab = (photos, tab) =>
  tab === 'all' ? [...photos] : photos.filter((p) => p.cat === tab);

// ---------- DOM хэсэг ----------
// WAI-ARIA tabs: role="tab", aria-selected, roving tabindex (зөвхөн идэвхтэй tab нь Tab-аар хүрнэ)
export function initTabs(tablist, panel, tabs, { onChange }) {
  let current = 0;

  const buttons = tabs.map((t, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = `tab-${t.id}`;
    b.className = 'tab';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', panel.id);
    b.textContent = t.label;
    b.addEventListener('click', () => select(i, false));
    return b;
  });
  tablist.replaceChildren(...buttons);

  function select(i, moveFocus) {
    current = i;
    buttons.forEach((b, j) => {
      b.setAttribute('aria-selected', String(j === i));
      b.tabIndex = j === i ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', buttons[i].id);
    if (moveFocus) buttons[i].focus();
    onChange(tabs[i].id);
  }

  tablist.addEventListener('keydown', (event) => {
    const next = tabIndexFromKey(event.key, current, tabs.length);
    if (next === null) return;
    event.preventDefault();
    select(next, true);
  });

  select(0, false);
}
