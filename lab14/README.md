# Лаб 14. PHP backend, frontend өөрчлөлтгүй

Лаб 13 байхгүй тул frontend болон PHP backend-ийг энд цуг хийсэн. Frontend (`index.html`, `app.js`) нь зөвхөн доорх HTTP API-аар харьцдаг. Ижил API-тай Node сервер байсан ч frontend-ийг өөрчлөх шаардлагагүй.

| Арга | Хаяг | Хариу |
|---|---|---|
| GET | `api/photos?q=&place=&sort=&dir=&page=&per=` | 200 `{items, page, per, total, pages, has_prev, has_next, places}` |
| GET | `api/photos/{id}` | 200 зураг / 404 |
| POST | `api/photos` (JSON) | 201 + `Location` / 400 буруу JSON / 422 `{errors}` |
| POST | `api/photos/{id}/like` | 200 `{id, likes}` / 404 |
| OPTIONS | дээрх бүх хаяг | 204 preflight, `Allow`, CORS |
| бусад арга | | 405 + `Allow` |

## Ажиллуулах (PHP 8.0+ хэрэгтэй)

Live Server PHP ажиллуулдаггүй. PHP-ийн суурилагдсан сервер ашиглана:

```powershell
cd D:\web\lab14
php -S localhost:8000 router.php
```

Хөтчөөр http://localhost:8000 нээнэ. XAMPP ашиглавал `lab14`-ийг `htdocs` руу хуулна (`.htaccess` нь `api/...`-г `api.php` руу дамжуулна).
GitLab Pages зөвхөн статик файл өгдөг тул Лаб 14 тэнд ажиллахгүй.

Тест:

```powershell
php tests/run-tests.php    # 142 тест: 57 + 33 + 31 + 21
php tests/http-tests.php   # 14 жинхэнэ HTTP тест (php -S-ийг өөрөө асаана)
php experiments/like-race.php
```

Тестүүд түр файлтай ажилладаг тул `data/photos.json` өөрчлөгдөхгүй. mbstring, intl өргөтгөл идэвхгүй PHP дээр ч ажиллана (`php -n`-ээр шалгасан).

## Файлууд

| Файл | Агуулга |
|---|---|
| `lib/helpers.php` | `e`, `input_string`, `input_int`, `norm_text`, `mn_compare`, `filter_photos`, `paginate` |
| `lib/validate.php` | `validate_submission` |
| `lib/submit.php` + `submit.php` | Form: шалгалт, sticky утга, PRG, XSS хамгаалалт |
| `lib/store.php` | `list_photos`, `like_photo`, `create_photo` (flock-той JSON файл) |
| `lib/api.php` + `api.php` | `cors_headers`, `route_api`, `send_response` |
| `router.php` | `php -S`-д зориулсан: `/api/*`-г api.php руу, `lib/`, `data/` руу хандахыг хориглоно (403) |
| `.htaccess` | Apache/XAMPP-д зориулсан ижил дүрэм |
| `data/photos.json` | Өгөгдөл. `photos.seed.json` нь тестийн анхны өгөгдөл |

## Тайлан

### 1. Цэвэр функцүүд

- `mn_compare`: `strcmp` нь UTF-8 кодоор харьцуулдаг тул Ө, Ү үсгүүд Я-ийн ард очдог. Иймээс монгол цагаан толгойн дарааллаар (… О Ө П … У Ү Ф …) харьцуулдаг функц бичсэн. Газрууд: Баян-Өлгий, Дорнод, Өвөрхангай, Өмнөговь, Төв, Хөвсгөл.
- `input_string`: массив, буруу UTF-8, удирдах тэмдэгтийг хаяж, байтаар биш тэмдэгтээр таслана.
- mbstring байхгүй үед `u_lower`, `u_len` нь preg ба кирилл үсгийн хүснэгтээр ажиллана.

### 2. submit.php

- Шалгалт: нэр 2–60 тэмдэгт, газар 2–40 (үсэг, зай, зураас), огноо `checkdate`-ээр, ирээдүйн огноо байж болохгүй, шошго 5 хүртэл.
- Sticky form: алдаа гарвал 422 буцааж, бичсэн утгууд талбартаа үлдэнэ.
- PRG: амжилттай бол `303 See Other` → `submit.php?ok=ID`. F5 дарахад давхар илгээгдэхгүй.
- XSS: бүх гаралт `e()`-ээр (`htmlspecialchars`, ENT_QUOTES) дамжина. `"><script>` гэж оруулахад `&quot;&gt;&lt;script&gt;` болж харагдана. Нэмэлтээр `Content-Security-Policy: script-src 'self'` толгой илгээнэ.

### 4. CORS ба 405

- Хөтөч JSON POST илгээхээс өмнө `OPTIONS` preflight хүсэлт явуулдаг. Үүнд 204 болон `Access-Control-Allow-Methods/Headers` буцаана.
- Анхдагчаар `Access-Control-Allow-Origin: *`. `CORS_ORIGINS=http://localhost:5500` гэж тохируулбал зөвхөн тэр origin-ийг зөвшөөрч, `Vary: Origin` нэмнэ.
- Тухайн хаягт байхгүй арга ирвэл 405 болон тэр хаягт зөвшөөрөгдсөн аргуудыг `Allow` толгойд буцаана. Жишээ нь `GET .../like` → `Allow: POST, OPTIONS`.

### 5. Зэрэг like-ийн туршилт, flock-ийн нөлөө

8 PHP процесс зэрэг нэг зурагт тус бүр 50 like дарсан (нийт 400). Хоёр горимыг харьцуулахын тулд уншсаны дараа 2 мс хүлээлгэсэн.

| Горим | Хүлээгдэх | Амжилттай | Алдаа | Эцсийн like | Алдагдсан | Хугацаа |
|---|---|---|---|---|---|---|
| flock-той | 400 | 400 | 0 | 400 | 0 | ≈1000 мс |
| flock-гүй | 400 | 335–363 | 37–65 | 60–61 | 339–340 | ≈200 мс |

Хүлээлтгүй (4 × 25) үед ч flock-гүй горимд 100-аас 60 like алдагдсан.

Яагаад: `like_photo` нь файлыг уншиж, тоог нэмэгдүүлж, буцааж бичдэг. Түгжээгүй үед хоёр процесс ижил хуучин утгыг (жишээ нь 10) уншиж, хоёулаа 11 гэж бичнэ. Ингэж нэг like алга болдог (lost update). Мөн нэг процесс файлыг `ftruncate` хийж байх агшинд нөгөө нь уншвал хоосон эсвэл тасархай JSON авдаг тул «Алдаа» баганад тоологдсон.

`flock(LOCK_EX)` нь унших, өөрчлөх, бичих гурван алхмыг нэг процесс дуустал бусдыг хүлээлгэнэ. Ингэснээр 400 like бүгд хадгалагдсан. Үнэ нь хурд: хүсэлтүүд дараалж явдаг тул 5 дахин удаан болсон. Жинхэнэ системд энэ ажлыг өгөгдлийн сан (`UPDATE photos SET likes = likes + 1`) гүйцэтгэдэг.
