# Лаб 8. Bootstrap ба Tailwind CSS: нэг хуудас, хоёр арга

Фото цомгийн хуудсыг Bootstrap 5.3.9 ба Tailwind CSS 4.3.5-аар хоёр удаа бүтээж харьцуулав.

## Бүтэц

```
lab8/
├── img/                    # хоёр хуудсанд дундын зураг (photo-1..6.svg, favicon.svg)
├── bootstrap/
│   ├── index.html          # CDN-ээр Bootstrap холбосон
│   └── custom.css          # --brand хувьсагч, .btn-brand
└── tailwind/
    ├── index.html
    ├── package.json        # npm run build / npm run watch
    ├── src/input.css       # @import, @custom-variant dark, @theme
    └── dist/output.css     # build хийгдсэн, minify-тай
```

## Ажиллуулах

Bootstrap: `bootstrap/index.html`-ийг шууд нээнэ (CDN тул интернэт хэрэгтэй).

Tailwind:

```bash
cd tailwind
npm install
npm run build     # tailwindcss -i ./src/input.css -o ./dist/output.css --minify
npm run watch     # хөгжүүлэлтийн үед
```

## Даалгавар бүр хаана байгаа

| # | Даалгавар | Bootstrap | Tailwind |
|---|-----------|-----------|----------|
| 1–2 | Navbar | `.navbar.navbar-expand-lg` + collapse | `flex` + `lg:hidden` товч, JS-ээр `hidden` сэлгэнэ |
| 1–2 | 3 баганатай grid | `.row.row-cols-1.row-cols-md-2.row-cols-lg-3.g-4` | `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6` |
| 1–2 | Form validation | `.needs-validation` + `.was-validated` + `.invalid-feedback` | form дээр `group` + `data-submitted`, input дээр `peer`, `group-data-submitted:peer-invalid:block` |
| 3 | Dark mode | `<html data-bs-theme="dark">` | `@custom-variant dark (&:where(.dark, .dark *));` + `<html class="dark">` |
| 4 | Брэнд өнгө | `custom.css`: `--brand` → `.btn-brand { --bs-btn-bg: var(--brand); … }` | `@theme { --color-brand: #0f766e; }` → `bg-brand`, `accent-brand` |

Хоёр хуудас theme-ийг `localStorage`-д хадгална.

## Даалгавар 5. Хэмжилт

| Үзүүлэлт | Bootstrap | Tailwind |
|---|---|---|
| CSS (framework) | 232.4 kB (gzip 30.8 kB) | 14.0 kB (gzip 3.6 kB) |
| Нэмэлт CSS | custom.css 1.2 kB | — |
| JS (framework) | bootstrap.bundle.min.js 80.7 kB (gzip 23.8 kB) | 0 (зөвхөн inline ~1 kB) |
| HTML | 10.5 kB | 13.9 kB |
| **Нийт** | **324.7 kB (gzip 58.2 kB)** | **27.9 kB (gzip 7.1 kB)** |
| Нэг card-ын class тоо | 13 | 33 |
| Хуудасны нийт class (давхардсан / ялгаатай) | 164 / 61 | 456 / 117 |
| Lighthouse Performance | 97 | 100 |
| Lighthouse Accessibility | 100 | 100 |
| Lighthouse Best Practices | 100 | 100 |
| Lighthouse SEO | 100 | 100 |
| FCP / LCP | 2.1 s / 2.1 s | 0.8 s / 0.8 s |

Хэмжсэн нөхцөл:

- Хэмжээ: файлын бодит байт, 1 kB = 1000 B, gzip -9. Зураг ороогүй (хоёуланд ижил).
- Card-ын class: Bootstrap-д `.col` боодлоос эхлээд `<article>` дотор байгаа бүх class; Tailwind-д `<article>` дотор байгаа бүх class.
- Lighthouse 13.6.0, mobile горим, simulated throttling, headless Chrome, 3 удаа ажиллуулахад ижил гарсан.
- **Анхаар:** Lighthouse-ийг localhost дээр, Bootstrap-ийн файлыг CDN-ээс биш локал хуулбараас, gzip-гүйгээр ачаалж хэмжсэн. Жинхэнэ CDN (шахалттай) дээр Bootstrap-ийн Performance оноо, FCP арай дээр гарах боломжтой. Тайланд оруулахын өмнө өөрийн Chrome DevTools → Lighthouse-аар дахин хэмжиж, тоог сольж бичээрэй.

### Дүгнэлт

Ижил хуудсыг хоёр аргаар бүтээхэд Bootstrap нь бэлэн компонент (`navbar`, `card`, `was-validated`)-той тул HTML богино, нэг card-д 13 class хүрэлцсэн бөгөөд collapse цэс, validation-ийн загвар зэргийг өөрөө бичих шаардлагагүй байсан нь хурдан эхлэхэд давуу. Харин хуудсанд хэрэглээгүй бүх компонентын CSS, JS хамт ачаалагддаг тул нийт хэмжээ 324.7 kB болж, Tailwind-ийн 27.9 kB-аас 11 дахин их, FCP 2.1 с ба 0.8 с гэж зөрсөн. Tailwind нь зөвхөн хэрэглэсэн utility-г build хийдэг тул CSS маш бага, брэнд өнгө (`@theme`) болон dark mode (`@custom-variant`)-ийг нэг мөрөөр тохируулж болсон ч нэг card-д 33 class бичиж, navbar болон validation-ийн төлөвийг гараар угсрах хэрэгтэй болсон тул HTML урт, уншихад төвөгтэй. Иймд бэлэн загвараар хурдан хийх жижиг төсөл, админ самбарт Bootstrap; өөрийн дизайнтай, хэмжээ ба хурд чухал төсөлд Tailwind илүү тохирно гэж дүгнэв.
