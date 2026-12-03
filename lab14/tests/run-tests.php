<?php
// Лаб 14 тест. Ажиллуулах: lab14 хавтсанд  php tests/run-tests.php
declare(strict_types=1);

require __DIR__ . '/lib.php';
require __DIR__ . '/../lib/helpers.php';
require __DIR__ . '/../lib/validate.php';
require __DIR__ . '/../lib/store.php';
require __DIR__ . '/../lib/submit.php';
require __DIR__ . '/../lib/api.php';

putenv('CORS_ORIGINS');
$ids = fn (array $list) => array_map(fn ($p) => $p['id'], $list);

// =====================================================================
group('Даалгавар 1. Цэвэр функцүүд', 57);

// e
test('e: < > &', fn () => eq('&lt;b&gt;A &amp; B&lt;/b&gt;', e('<b>A & B</b>')));
test('e: " ба \'', fn () => eq('&quot;x&quot; &apos;y&apos;', e('"x" \'y\'')));
test('e: null → хоосон', fn () => eq('', e(null)));
test('e: тоо', fn () => eq('42', e(42)));
test('e: &amp; дахин escape хийгдэнэ', fn () => eq('&amp;amp;', e('&amp;')));
test('e: буруу UTF-8-ийг � болгоно', fn () => ok(str_contains(e("ab\xC3("), "\u{FFFD}")));

// input_string
test('input_string: байхгүй бол хоосон', fn () => eq('', input_string([], 'q')));
test('input_string: trim', fn () => eq('нуур', input_string(['q' => "  нуур \n"], 'q')));
test('input_string: массив бол хоосон', fn () => eq('', input_string(['q' => ['a']], 'q')));
test('input_string: max тэмдэгт (байт биш)', fn () => eq('Хөвсгөл', input_string(['q' => 'Хөвсгөл нуур'], 'q', 7)));
test('input_string: удирдах тэмдэгт хасна', fn () => eq('ab', input_string(['q' => "a\x00\x07b"], 'q')));
test('input_string: буруу UTF-8 бол хоосон', fn () => eq('', input_string(['q' => "\xFF\xFE"], 'q')));
test('input_string: тоо → мөр', fn () => eq('5', input_string(['q' => 5], 'q')));
test('input_string: max 0', fn () => eq('', input_string(['q' => 'abc'], 'q', 0)));
test('input_string: дундах шинэ мөр үлдэнэ', fn () => eq("a\nb", input_string(['q' => "a\nb"], 'q')));

// input_int
test('input_int: "12"', fn () => eq(12, input_int(['p' => '12'], 'p')));
test('input_int: байхгүй бол default', fn () => eq(1, input_int([], 'p', 1)));
test('input_int: "abc" бол default', fn () => eq(1, input_int(['p' => 'abc'], 'p', 1)));
test('input_int: "12abc" бол default', fn () => eq(1, input_int(['p' => '12abc'], 'p', 1)));
test('input_int: " 7 " зайтай', fn () => eq(7, input_int(['p' => ' 7 '], 'p')));
test('input_int: min-ээс бага бол min', fn () => eq(1, input_int(['p' => '-3'], 'p', 1, 1)));
test('input_int: max-аас их бол max', fn () => eq(50, input_int(['p' => '999'], 'p', 6, 1, 50)));
test('input_int: "1.5" бол default', fn () => eq(6, input_int(['p' => '1.5'], 'p', 6)));
test('input_int: массив бол default', fn () => eq(6, input_int(['p' => [1]], 'p', 6)));

// norm_text
test('norm_text: Ө, Ү-тэй том үсэг', fn () => eq('өвөл үе', norm_text('ӨВӨЛ ҮЕ')));
test('norm_text: зай, tab, мөр', fn () => eq('хөвсгөл нуур', norm_text("  Хөвсгөл \t\n  нуур ")));
test('norm_text: хоосон', fn () => eq('', norm_text('   ')));
test('norm_text: латин холимог', fn () => eq('хөвсгөл lake', norm_text('Хөвсгөл LAKE')));
test('norm_text: NFC (и + ̆ = й)', function () {
    ok(!class_exists('Normalizer') || norm_text("и\u{0306}") === norm_text('й'));
});
test('norm_text: хоёр удаа хэрэглэсэн ч ижил', fn () => eq(norm_text(' ААА  Ббб '), norm_text(norm_text(' ААА  Ббб '))));

// mn_compare
test('mn_compare: О < Ө < П', fn () => ok(mn_compare('о', 'ө') < 0 && mn_compare('ө', 'п') < 0));
test('mn_compare: У < Ү < Ф', fn () => ok(mn_compare('у', 'ү') < 0 && mn_compare('ү', 'ф') < 0));
test('mn_compare: Өвөл < Ямаа (strcmp буруу дараалалтай)', fn () => ok(mn_compare('Өвөл', 'Ямаа') < 0 && strcmp('Өвөл', 'Ямаа') > 0));
test('mn_compare: том жижиг үсэг үл хамаарна', fn () => ok(mn_compare('аав', 'Аба') < 0 && strcmp('аав', 'Аба') > 0));
test('mn_compare: богино нь эхэндээ', fn () => ok(mn_compare('Хөвсгөл', 'Хөвсгөл нуур') < 0));
test('mn_compare: ижил бол 0', fn () => eq(0, mn_compare('Төв', 'Төв')));
test('mn_compare: эсрэг тэмдэгтэй', function () {
    foreach ([['Ёлын', 'Ерөөл'], ['Үүр', 'Уул'], ['б', 'Б']] as [$a, $b]) {
        eq(-mn_compare($b, $a), mn_compare($a, $b));
    }
});
test('mn_compare: газрын нэрсийг зөв эрэмбэлнэ', function () {
    $places = ['Өмнөговь', 'Баян-Өлгий', 'Төв', 'Дорнод', 'Хөвсгөл', 'Өвөрхангай'];
    usort($places, 'mn_compare');
    eq(['Баян-Өлгий', 'Дорнод', 'Өвөрхангай', 'Өмнөговь', 'Төв', 'Хөвсгөл'], $places);
});
test('mn_compare: тоо үсгээс өмнө', fn () => ok(mn_compare('2 нуур', 'а нуур') < 0));

// filter_photos
test('filter_photos: анхдагч нь огноо буурахаар, бүгд', function () use ($ids) {
    $r = filter_photos(seed_photos());
    eq(9, count($r));
    eq(9, $r[0]['id']);
});
test('filter_photos: q нэр, шошгоор', fn () => eq([7, 1], $ids(filter_photos(seed_photos(), ['q' => 'нуур']))));
test('filter_photos: q том үсгээр', fn () => eq([8, 2], $ids(filter_photos(seed_photos(), ['q' => 'ГОВЬ']))));
test('filter_photos: зөвхөн зайтай q бол бүгд', fn () => eq(9, count(filter_photos(seed_photos(), ['q' => "   \t"]))));
test('filter_photos: газраар (жижиг үсгээр ч)', fn () => eq([9, 3], $ids(filter_photos(seed_photos(), ['place' => 'төв']))));
test('filter_photos: газар + q', fn () => eq([2], $ids(filter_photos(seed_photos(), ['place' => 'Өмнөговь', 'q' => 'элс']))));
test('filter_photos: like буурахаар', fn () => eq([3, 1, 5], array_slice($ids(filter_photos(seed_photos(), ['sort' => 'likes'])), 0, 3)));
test('filter_photos: нэрээр (монгол цагаан толгой)', fn () => eq([5, 3, 8, 9, 4, 6, 7, 2, 1], $ids(filter_photos(seed_photos(), ['sort' => 'title']))));
test('filter_photos: буруу sort бол огноо', fn () => eq(9, filter_photos(seed_photos(), ['sort' => 'DROP TABLE'])[0]['id']));
test('filter_photos: оролтыг өөрчлөхгүй, list буцаана', function () {
    $in = seed_photos();
    $copy = $in;
    $out = filter_photos($in, ['q' => 'уул']);
    eq($copy, $in);
    ok(array_is_list($out));
});

// paginate
$nums = range(1, 14);
test('paginate: эхний хуудас', fn () => eq([1, 2, 3, 4, 5, 6], paginate($nums, 1, 6)['items']));
test('paginate: сүүлийн хуудас дутуу', fn () => eq([13, 14], paginate($nums, 3, 6)['items']));
test('paginate: хэтэрсэн хуудас → сүүлийнх', fn () => eq(3, paginate($nums, 99, 6)['page']));
test('paginate: 0, сөрөг хуудас → 1', fn () => ok(paginate($nums, 0, 6)['page'] === 1 && paginate($nums, -5, 6)['page'] === 1));
test('paginate: per [1, 50]', fn () => ok(paginate($nums, 1, 0)['per'] === 1 && paginate($nums, 1, 500)['per'] === 50));
test('paginate: хоосон', fn () => eq(['items' => [], 'page' => 1, 'per' => 6, 'total' => 0, 'pages' => 1, 'has_prev' => false, 'has_next' => false], paginate([], 1, 6)));
test('paginate: has_prev / has_next', function () use ($nums) {
    $p = paginate($nums, 2, 6);
    ok($p['has_prev'] && $p['has_next']);
    ok(!paginate($nums, 3, 6)['has_next']);
});
test('paginate: total, pages', fn () => ok(paginate($nums, 1, 6)['total'] === 14 && paginate($nums, 1, 6)['pages'] === 3));

// =====================================================================
group('Даалгавар 2. validate_submission ба submit.php', 33);

$today = '2025-06-01';
$good = ['title' => '  Хар нуур ', 'place' => 'Ховд', 'date' => '2024-08-01', 'tags' => 'нуур, Зун'];
$errs = fn (array $over) => validate_submission(array_merge($good, $over), $today)['errors'];

test('зөв өгөгдөл: ok, trim хийгдсэн', function () use ($good, $today) {
    $v = validate_submission($good, $today);
    ok($v['ok']);
    eq('Хар нуур', $v['data']['title']);
});
test('нэр байхгүй', fn () => eq('Нэрээ оруулна уу.', $errs(['title' => ''])['title'] ?? null));
test('нэр 1 тэмдэгт', fn () => ok(isset($errs(['title' => 'А'])['title'])));
test('нэр 61 тэмдэгт', fn () => ok(isset($errs(['title' => str_repeat('а', 61)])['title'])));
test('нэр кирилл 60 тэмдэгт зөв (байт биш тэмдэгт тоолно)', fn () => ok(!isset($errs(['title' => str_repeat('ө', 60)])['title'])));
test('газар байхгүй', fn () => ok(isset($errs(['place' => ''])['place'])));
test('газарт тоо байж болохгүй', fn () => ok(isset($errs(['place' => 'Төв 2'])['place'])));
test('газарт зураас болно: Баян-Өлгий', fn () => ok(!isset($errs(['place' => 'Баян-Өлгий'])['place'])));
test('газар зураасаар эхэлж болохгүй', fn () => ok(isset($errs(['place' => '-Төв'])['place'])));
test('огноо байхгүй', fn () => ok(isset($errs(['date' => ''])['date'])));
test('огноо буруу хэлбэр', fn () => eq('Огноо ОООО-СС-ӨӨ хэлбэртэй байна.', $errs(['date' => '14/07/2024'])['date'] ?? null));
test('огноо байхгүй өдөр 2024-02-30', fn () => eq('Ийм огноо байхгүй.', $errs(['date' => '2024-02-30'])['date'] ?? null));
test('өндөр жилийн 2024-02-29 зөв', fn () => ok(!isset($errs(['date' => '2024-02-29'])['date'])));
test('ирээдүйн огноо', fn () => ok(isset($errs(['date' => '2025-06-02'])['date'])));
test('1900 оноос өмнө', fn () => ok(isset($errs(['date' => '1899-12-31'])['date'])));
test('шошго: салгаж, жижиг үсэг, давхардалгүй', fn () => eq(['нуур', 'зун'], validate_submission(array_merge($good, ['tags' => ' нуур, Зун ,, НУУР']), $today)['data']['tags']));
test('шошго массиваар', fn () => eq(['уул', 'өвөл'], validate_submission(array_merge($good, ['tags' => ['Уул', 'өвөл']]), $today)['data']['tags']));
test('шошго 5-аас их', fn () => ok(isset($errs(['tags' => 'а,б,в,г,д,е'])['tags'])));
test('шошго 20 тэмдэгтээс урт', fn () => ok(isset($errs(['tags' => str_repeat('ж', 21)])['tags'])));
test('шошго хоосон бол []', fn () => eq([], validate_submission(array_merge($good, ['tags' => '']), $today)['data']['tags']));
test('validation нь HTML-ийг устгахгүй (гаргахдаа escape хийнэ)', function () use ($good, $today) {
    $v = validate_submission(array_merge($good, ['title' => '<b>Нуур</b>']), $today);
    ok($v['ok']);
    eq('<b>Нуур</b>', $v['data']['title']);
});

$created = [];
$fakeCreate = function (array $data) use (&$created): array {
    $created[] = $data;
    return ['id' => 11] + $data;
};
test('GET: 200, form', function () use ($fakeCreate) {
    $r = handle_submit('GET', [], [], $fakeCreate);
    eq(200, $r['status']);
    ok(str_contains($r['html'], '<form method="post"') && !str_contains($r['html'], 'class="notice'));
});
test('GET ?ok=5: амжилтын мэдээ', fn () => ok(str_contains(handle_submit('GET', [], ['ok' => '5'], $fakeCreate)['html'], 'id 5')));
test('GET ?ok=abc: мэдээ харуулахгүй', fn () => ok(!str_contains(handle_submit('GET', [], ['ok' => 'abc'], $fakeCreate)['html'], 'class="notice')));
test('POST зөв: 303, Location (PRG)', function () use ($good, $fakeCreate, $today, &$created) {
    $created = [];
    $r = handle_submit('POST', $good, [], $fakeCreate, $today);
    eq(303, $r['status']);
    eq('submit.php?ok=11', $r['headers']['Location']);
    eq(1, count($created));
});
test('POST зөв: body хоосон', fn () => eq('', handle_submit('POST', $good, [], $fakeCreate, $today)['html']));
test('POST алдаатай: 422, хадгалахгүй', function () use ($fakeCreate, $today, &$created) {
    $created = [];
    eq(422, handle_submit('POST', ['title' => ''], [], $fakeCreate, $today)['status']);
    eq(0, count($created));
});
test('POST алдаатай: бичсэн утга талбартаа үлдэнэ (sticky)', function () use ($fakeCreate, $today) {
    $html = handle_submit('POST', ['title' => 'Миний зураг', 'place' => ''], [], $fakeCreate, $today)['html'];
    ok(str_contains($html, 'value="Миний зураг"'));
});
test('POST XSS: скрипт escape хийгдэнэ', function () use ($fakeCreate, $today) {
    $html = handle_submit('POST', ['title' => '"><script>alert(1)</script>', 'place' => ''], [], $fakeCreate, $today)['html'];
    ok(!str_contains($html, '<script>alert'));
    ok(str_contains($html, '&quot;&gt;&lt;script&gt;'));
});
test('POST алдаатай: мессеж, aria-invalid', function () use ($fakeCreate, $today) {
    $html = handle_submit('POST', ['title' => ''], [], $fakeCreate, $today)['html'];
    ok(str_contains($html, 'Нэрээ оруулна уу.') && str_contains($html, 'aria-invalid="true"'));
});
test('PUT: 405, Allow', function () use ($fakeCreate) {
    $r = handle_submit('PUT', [], [], $fakeCreate);
    eq(405, $r['status']);
    eq('GET, POST', $r['headers']['Allow']);
});
test('POST: массив шошго sticky', fn () => ok(str_contains(handle_submit('POST', ['tags' => ['уул', 'нуур']], [], $fakeCreate, $today)['html'], 'value="уул, нуур"')));
test('Апостроф, хашилт value-д escape', fn () => ok(str_contains(handle_submit('POST', ['title' => "О'Нил \"А\""], [], $fakeCreate, $today)['html'], 'value="О&apos;Нил &quot;А&quot;"')));

// =====================================================================
group('Даалгавар 3. list_photos, like_photo, create_photo', 31);

test('load_photos: 9 зураг', function () { fresh_store(); eq(9, count(load_photos())); });
test('find_photo: байгаа', function () { fresh_store(); eq('Горхи-Тэрэлж', find_photo(3)['title'] ?? null); });
test('find_photo: байхгүй бол null', function () { fresh_store(); eq(null, find_photo(404)); });
test('файл байхгүй бол RuntimeException', function () {
    putenv('PHOTOS_FILE=' . sys_get_temp_dir() . '/no_such_lab14_file.json');
    throws(fn () => load_photos(), RuntimeException::class);
});

test('list_photos: анхдагч 1-р хуудас, 6 зураг', function () {
    fresh_store();
    $r = list_photos();
    ok(count($r['items']) === 6 && $r['total'] === 9 && $r['pages'] === 2);
});
test('list_photos: page=2', function () { fresh_store(); eq(3, count(list_photos(['page' => '2'])['items'])); });
test('list_photos: per=3, page=3', function () {
    fresh_store();
    $r = list_photos(['per' => '3', 'page' => '3']);
    ok(count($r['items']) === 3 && !$r['has_next']);
});
test('list_photos: q', function () { fresh_store(); eq(2, list_photos(['q' => 'өвөл'])['total']); });
test('list_photos: place', function () { fresh_store(); eq(2, list_photos(['place' => 'Хөвсгөл'])['total']); });
test('list_photos: sort=likes', function () { fresh_store(); eq(3, list_photos(['sort' => 'likes'])['items'][0]['id']); });
test('list_photos: places давхардалгүй, монгол дараалал', function () {
    fresh_store();
    eq(['Баян-Өлгий', 'Дорнод', 'Өвөрхангай', 'Өмнөговь', 'Төв', 'Хөвсгөл'], list_photos()['places']);
});
test('list_photos: page="x" → 1', function () { fresh_store(); eq(1, list_photos(['page' => 'x'])['page']); });
test('list_photos: per=1000 → 50', function () { fresh_store(); eq(50, list_photos(['per' => '1000'])['per']); });
test('list_photos: HTML-тэй q эвдрэхгүй', function () { fresh_store(); eq(0, list_photos(['q' => '<script>'])['total']); });

test('like_photo: {id, likes}', function () { fresh_store(); eq(['id' => 1, 'likes' => 13], like_photo(1)); });
test('like_photo: файлд хадгалагдана', function () { fresh_store(); like_photo(2); eq(9, find_photo(2)['likes']); });
test('like_photo: байхгүй id бол null, файл өөрчлөгдөхгүй', function () {
    $f = fresh_store();
    $before = file_get_contents($f);
    eq(null, like_photo(404));
    eq($before, file_get_contents($f));
});
test('like_photo: хоёр удаа → +2', function () { fresh_store(); like_photo(6); eq(6, like_photo(6)['likes']); });
test('like_photo: бусад зураг хэвээр', function () {
    fresh_store();
    like_photo(1);
    eq(array_slice(seed_photos(), 1), array_slice(load_photos(), 1));
});
test('like_photo: JSON зөв, кирилл escape-гүй', function () {
    $f = fresh_store();
    like_photo(1);
    $raw = (string) file_get_contents($f);
    ok(json_decode($raw, true) !== null && str_contains($raw, 'Хөвсгөл'));
});
test('like_photo: хоосон өгөгдөл → null', function () { fresh_store([]); eq(null, like_photo(1)); });
test('like_photo: дараалан 20 удаа → +20', function () {
    fresh_store();
    for ($i = 0; $i < 20; $i++) like_photo(4);
    eq(26, find_photo(4)['likes']);
});

$data = ['title' => 'Хар нуур', 'place' => 'Ховд', 'date' => '2024-08-01', 'tags' => ['нуур']];
test('create_photo: id = max + 1', function () use ($data) { fresh_store(); eq(10, create_photo($data)['id']); });
test('create_photo: likes = 0, шошго', function () use ($data) {
    fresh_store();
    $p = create_photo($data);
    ok($p['likes'] === 0 && $p['tags'] === ['нуур']);
});
test('create_photo: зураг src эргэлдэнэ', function () use ($data) { fresh_store(); eq('img/photo-4.svg', create_photo($data)['src']); });
test('create_photo: файлд хадгалагдана', function () use ($data) { fresh_store(); create_photo($data); eq(10, count(load_photos())); });
test('create_photo: id-д цоорхой байвал max + 1', function () use ($data) {
    fresh_store([['id' => 1, 'title' => 'a', 'place' => 'b', 'date' => '2024-01-01', 'likes' => 0, 'tags' => []],
                 ['id' => 5, 'title' => 'c', 'place' => 'd', 'date' => '2024-01-01', 'likes' => 0, 'tags' => []]]);
    eq(6, create_photo($data)['id']);
});
test('create_photo: хоосон өгөгдөлд id = 1', function () use ($data) { fresh_store([]); eq(1, create_photo($data)['id']); });
test('create_photo: tags list болно', function () use ($data) {
    fresh_store();
    eq(['уул', 'нуур'], create_photo(['tags' => [3 => 'уул', 7 => 'нуур']] + $data)['tags']);
});
test('validate_submission → create_photo', function () {
    fresh_store();
    $v = validate_submission(['title' => 'Тэрхийн цагаан нуур', 'place' => 'Архангай', 'date' => '2024-07-01', 'tags' => 'Нуур, нуур'], '2025-01-01');
    eq(['нуур'], create_photo($v['data'])['tags']);
});
test('create_photo: файл байхгүй бол үүсгэнэ', function () use ($data) {
    $f = sys_get_temp_dir() . '/lab14_new_' . bin2hex(random_bytes(4)) . '.json';
    putenv('PHOTOS_FILE=' . $f);
    eq(1, create_photo($data)['id']);
    ok(is_file($f));
    unlink($f);
});

// =====================================================================
group('Даалгавар 4. cors_headers, route_api', 21);

test('cors: анхдагч *', fn () => eq('*', cors_headers('http://a.mn')['Access-Control-Allow-Origin'] ?? null));
test('cors: зөвшөөрсөн origin буцаана + Vary', function () {
    $h = cors_headers('http://localhost:5500', ['http://localhost:5500']);
    ok(($h['Access-Control-Allow-Origin'] ?? '') === 'http://localhost:5500' && ($h['Vary'] ?? '') === 'Origin');
});
test('cors: зөвшөөрөөгүй origin бол ACAO байхгүй', fn () => ok(!isset(cors_headers('http://evil.mn', ['http://localhost:5500'])['Access-Control-Allow-Origin'])));
test('cors: Allow-Methods', fn () => eq('GET, POST, OPTIONS', cors_headers(null)['Access-Control-Allow-Methods']));
test('cors: Allow-Headers, Max-Age', function () {
    $h = cors_headers(null);
    ok($h['Access-Control-Allow-Headers'] === 'Content-Type' && $h['Access-Control-Max-Age'] === '600');
});
test('cors: жагсаалтад * байвал *', fn () => eq('*', cors_headers('http://x.mn', ['http://a.mn', '*'])['Access-Control-Allow-Origin']));

test('GET /api/photos → 200', function () {
    fresh_store();
    $r = route_api('GET', '/api/photos');
    ok($r['status'] === 200 && $r['body']['total'] === 9);
});
test('GET query дамжина', function () { fresh_store(); eq(2, route_api('GET', '/api/photos', ['q' => 'нуур'])['body']['total']); });
test('дэд хавтсанд: /web/lab14/api/photos', function () { fresh_store(); eq(200, route_api('GET', '/web/lab14/api/photos?x=1')['status']); });
test('GET /api/photos/3 → 200', function () { fresh_store(); eq('Горхи-Тэрэлж', route_api('GET', '/api/photos/3')['body']['title']); });
test('GET /api/photos/99 → 404', function () { fresh_store(); eq(404, route_api('GET', '/api/photos/99')['status']); });
test('POST like → 200', function () { fresh_store(); eq(['id' => 1, 'likes' => 13], route_api('POST', '/api/photos/1/like')['body']); });
test('POST like байхгүй → 404', function () { fresh_store(); eq(404, route_api('POST', '/api/photos/99/like')['status']); });
test('POST /api/photos зөв → 201 + Location', function () {
    fresh_store();
    $r = route_api('POST', '/api/photos', [], json_encode(['title' => 'Хар нуур', 'place' => 'Ховд', 'date' => '2024-08-01']));
    ok($r['status'] === 201 && $r['headers']['Location'] === 'api/photos/10');
});
test('POST буруу JSON → 400', function () { fresh_store(); eq(400, route_api('POST', '/api/photos', [], '{title:')['status']); });
test('POST буруу өгөгдөл → 422', function () {
    fresh_store();
    $r = route_api('POST', '/api/photos', [], json_encode(['title' => '']));
    ok($r['status'] === 422 && isset($r['body']['errors']['title']));
});
test('OPTIONS /api/photos → 204 preflight', function () {
    $r = route_api('OPTIONS', '/api/photos', [], '', 'http://localhost:5500');
    ok($r['status'] === 204 && $r['body'] === null);
    eq('GET, POST, OPTIONS', $r['headers']['Allow']);
    eq('*', $r['headers']['Access-Control-Allow-Origin']);
});
test('OPTIONS like → Allow: POST, OPTIONS', fn () => eq('POST, OPTIONS', route_api('OPTIONS', '/api/photos/1/like')['headers']['Allow']));
test('DELETE /api/photos → 405 + Allow', function () {
    $r = route_api('DELETE', '/api/photos');
    ok($r['status'] === 405 && $r['headers']['Allow'] === 'GET, POST, OPTIONS');
});
test('GET like → 405 + Allow: POST, OPTIONS', function () {
    $r = route_api('GET', '/api/photos/1/like');
    ok($r['status'] === 405 && $r['headers']['Allow'] === 'POST, OPTIONS');
});
test('байхгүй хаяг → 404, CORS толгойтой', function () {
    $r = route_api('GET', '/api/users');
    ok($r['status'] === 404 && isset($r['headers']['Access-Control-Allow-Origin']));
});

exit(run_all() > 0 ? 1 : 0);
