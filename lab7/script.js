// ===== Theme toggle (data-theme + custom properties) =====
var root = document.documentElement;
var themeBtn = document.getElementById('themeBtn');

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);
  var dark = theme === 'dark';
  themeBtn.setAttribute('aria-pressed', String(dark));
  themeBtn.textContent = dark ? 'Гэгээлэг горим' : 'Харанхуй горим';
  try { localStorage.setItem('theme', theme); } catch (e) {}
}

var saved = null;
try { saved = localStorage.getItem('theme'); } catch (e) {}
var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
applyTheme(saved || (prefersDark ? 'dark' : 'light'));

themeBtn.addEventListener('click', function () {
  applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
});

// ===== Flip товч (keyboard / touch) =====
document.querySelectorAll('.flip').forEach(function (card) {
  var btn = card.querySelector('.flip__btn');
  var back = card.querySelector('.flip__face--back');
  btn.addEventListener('click', function () {
    var flipped = card.classList.toggle('is-flipped');
    btn.setAttribute('aria-pressed', String(flipped));
    back.setAttribute('aria-hidden', String(!flipped));
    btn.textContent = flipped ? 'Буцаах' : 'Эргүүлэх';
  });
});
