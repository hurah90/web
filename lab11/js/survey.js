// Санал асуулга: DOM-оор асуултуудыг үүсгэж, event-ээр шалгаж, үр дүнг харуулна.
import { PHOTOS } from "./data.js";

// ---------- Өгөгдөл ----------
export const PLACES = [...new Set(PHOTOS.map((p) => p.place))];
export const RATINGS = ["Муу", "Дунд зэрэг", "Боломжийн", "Сайн", "Маш сайн"];
export const FEATURES = [
  { id: "search", label: "Хайлт" },
  { id: "tabs", label: "Ангилал (tab)" },
  { id: "lightbox", label: "Томоор харах (lightbox)" },
  { id: "like", label: "Like дарах" },
];
export const RETURNS = [
  { id: "yes", label: "Тийм" },
  { id: "maybe", label: "Магадгүй" },
  { id: "no", label: "Үгүй" },
];
const MAX_COMMENT = 300;
const STORAGE_KEY = "lab11-survey";

// ---------- Цэвэр функцүүд ----------

// Хариултыг шалгана. Буруу талбар бүрт мессеж буцаана: { place: '...', ... }
export function validateSurvey(a) {
  const errors = {};
  if (!PLACES.includes(a.place)) errors.place = "Нэг газар сонгоно уу.";
  if (!Number.isInteger(a.rating) || a.rating < 1 || a.rating > 5) {
    errors.rating = "1-ээс 5 хүртэл оноо сонгоно уу.";
  }
  const featureIds = FEATURES.map((f) => f.id);
  if (!a.features.length || !a.features.every((f) => featureIds.includes(f))) {
    errors.features = "Дор хаяж нэг боломж сонгоно уу.";
  }
  if (!RETURNS.some((r) => r.id === a.ret)) errors.ret = "Нэг хариулт сонгоно уу.";
  if (a.comment.length > MAX_COMMENT) {
    errors.comment = `Сэтгэгдэл ${MAX_COMMENT} тэмдэгтээс ихгүй.`;
  }
  return errors;
}

// Бүх хариултаас статистик гаргана
export function tally(responses) {
  const count = (list, pick) =>
    list.map((item) => ({
      label: item.label ?? item,
      n: responses.filter((r) => pick(r, item.id ?? item)).length,
    }));
  const total = responses.length;
  return {
    total,
    avg: total ? responses.reduce((s, r) => s + r.rating, 0) / total : 0,
    places: count(PLACES, (r, id) => r.place === id),
    features: count(FEATURES, (r, id) => r.features.includes(id)),
    returns: count(RETURNS, (r, id) => r.ret === id),
    comments: responses
      .filter((r) => r.comment)
      .slice(-5)
      .reverse(),
  };
}

// ---------- Хадгалах (зөвхөн энэ хөтөч) ----------
const load = () => {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};
const save = (list) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* хадгалах боломжгүй (private горим гэх мэт) */
  }
};

// ---------- DOM ----------
const $ = (sel) => document.querySelector(sel);
const form = $("#survey");
const results = $("#results");

// Radio / checkbox-ийг createElement-ээр үүсгэнэ (innerHTML ашиглахгүй)
function option(type, name, value, text) {
  const label = document.createElement("label");
  label.className = "opt";
  const input = document.createElement("input");
  input.type = type;
  input.name = name;
  input.value = value;
  const span = document.createElement("span");
  span.textContent = text;
  label.append(input, span);
  return label;
}

$("#placeOpts").append(...PLACES.map((p) => option("radio", "place", p, p)));
$("#ratingOpts").append(
  ...RATINGS.map((text, i) => {
    const label = option("radio", "rating", String(i + 1), String(i + 1));
    label.title = text;
    label.querySelector("input").setAttribute("aria-label", `${i + 1}: ${text}`);
    return label;
  }),
);
$("#featureOpts").append(
  ...FEATURES.map((f) => option("checkbox", "features", f.id, f.label)),
);
$("#retOpts").append(...RETURNS.map((r) => option("radio", "ret", r.id, r.label)));

// Сэтгэгдлийн тоолуур
const comment = $("#comment");
const counter = $("#comment-count");
comment.addEventListener("input", () => {
  counter.textContent = `${comment.value.length} / ${MAX_COMMENT}`;
});

// Формоос хариултыг унших
function readAnswers() {
  const fd = new FormData(form);
  return {
    place: fd.get("place") ?? "",
    rating: Number(fd.get("rating")),
    features: fd.getAll("features"),
    ret: fd.get("ret") ?? "",
    comment: String(fd.get("comment") ?? "").trim(),
  };
}

// Алдааг харуулах / арилгах
const FIELDS = ["place", "rating", "features", "ret"];
function showErrors(errors) {
  for (const name of FIELDS) {
    const msg = errors[name] ?? "";
    $(`#e-${name}`).textContent = msg;
    $(`#q-${name}`).classList.toggle("q--invalid", msg !== "");
  }
}

// Сонголт хийх бүрд зөвхөн тухайн асуултыг дахин шалгана
form.addEventListener("change", (e) => {
  const name = e.target.name;
  if (!FIELDS.includes(name)) return;
  const msg = validateSurvey(readAnswers())[name] ?? "";
  $(`#e-${name}`).textContent = msg;
  $(`#q-${name}`).classList.toggle("q--invalid", msg !== "");
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const answers = readAnswers();
  const errors = validateSurvey(answers);
  showErrors(errors);
  const firstBad = FIELDS.find((f) => errors[f]);
  if (firstBad) {
    $(`#q-${firstBad} input`).focus();
    return;
  }
  const list = load();
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const at = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  list.push({ ...answers, at });
  save(list);
  showResults(true);
});

// ---------- Үр дүн ----------
function bars(ul, rows, total) {
  ul.replaceChildren(
    ...rows.map(({ label, n }) => {
      const li = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = label;
      const track = document.createElement("span");
      track.className = "bar";
      const fill = document.createElement("span");
      fill.style.width = total ? `${(n / total) * 100}%` : "0%";
      track.append(fill);
      const num = document.createElement("span");
      num.className = "n";
      num.textContent = String(n);
      li.append(name, track, num);
      return li;
    }),
  );
}

function showResults(justSubmitted = false) {
  const t = tally(load());
  $("#res-thanks").hidden = !justSubmitted;
  $("#res-summary").textContent = t.total
    ? `Нийт ${t.total} хариулт. Дундаж үнэлгээ ${t.avg.toFixed(1)} / 5.`
    : "Одоогоор хариулт алга.";
  bars($("#res-place"), t.places, t.total);
  bars($("#res-features"), t.features, t.total);
  bars($("#res-ret"), t.returns, t.total);

  // Хэрэглэгчийн бичсэн текстийг textContent-ээр (XSS-ээс хамгаална)
  const list = $("#res-comments");
  list.replaceChildren(
    ...t.comments.map((r) => {
      const li = document.createElement("li");
      const text = document.createElement("p");
      text.textContent = r.comment;
      const meta = document.createElement("small");
      meta.textContent = `${r.place}, ${r.rating}/5, ${r.at}`;
      li.append(text, meta);
      return li;
    }),
  );
  if (!t.comments.length) {
    const li = document.createElement("li");
    li.textContent = "Сэтгэгдэл алга.";
    list.append(li);
  }

  form.hidden = true;
  results.hidden = false;
  results.focus();
}

$("#show-results").hidden = load().length === 0;
$("#show-results").addEventListener("click", () => showResults(false));

$("#again").addEventListener("click", () => {
  form.reset();
  counter.textContent = `0 / ${MAX_COMMENT}`;
  showErrors({});
  $("#show-results").hidden = load().length === 0;
  results.hidden = true;
  form.hidden = false;
  form.querySelector("input").focus();
});

// Арилгах: эхний дарахад баталгаажуулалт асууна, хоёр дахь дарахад арилгана
const clearBtn = $("#clear");
clearBtn.addEventListener("click", () => {
  if (clearBtn.dataset.confirm !== "1") {
    clearBtn.dataset.confirm = "1";
    clearBtn.textContent = "Итгэлтэй байна уу? Дахин дарна уу";
    return;
  }
  save([]);
  clearBtn.dataset.confirm = "";
  clearBtn.textContent = "Бүх хариултыг арилгах";
  showResults(false);
});
clearBtn.addEventListener("blur", () => {
  clearBtn.dataset.confirm = "";
  clearBtn.textContent = "Бүх хариултыг арилгах";
});
