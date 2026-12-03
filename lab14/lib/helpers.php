<?php
// Даалгавар 1. Цэвэр функцүүд: e, input_string, input_int, norm_text, mn_compare, filter_photos, paginate
declare(strict_types=1);

// ---------- UTF-8 туслах (mbstring идэвхгүй байсан ч ажиллана) ----------
const MN_UPPER = 'АБВГДЕЁЖЗИЙКЛМНОӨПРСТУҮФХЦЧШЩЪЫЬЭЮЯ';
const MN_LOWER = 'абвгдеёжзийклмноөпрстуүфхцчшщъыьэюя';

function u_chars(string $s): array
{
    $chars = preg_split('//u', $s, -1, PREG_SPLIT_NO_EMPTY);
    return $chars === false ? [] : $chars;
}

function u_len(string $s): int
{
    return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : count(u_chars($s));
}

function u_cut(string $s, int $max): string
{
    if (function_exists('mb_substr')) return mb_substr($s, 0, $max, 'UTF-8');
    return implode('', array_slice(u_chars($s), 0, $max));
}

function u_lower(string $s): string
{
    if (function_exists('mb_strtolower')) return mb_strtolower($s, 'UTF-8');
    static $map = null;
    $map ??= array_combine(u_chars(MN_UPPER), u_chars(MN_LOWER));
    return strtr(strtolower($s), $map);
}

// ---------- 1. e: HTML-д аюулгүй гаргах ----------
function e(mixed $value): string
{
    if ($value === null) return '';
    if (is_bool($value)) return $value ? '1' : '';
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
}

// ---------- 2. input_string: $_GET/$_POST-оос мөр авах ----------
// Байхгүй, массив, буруу UTF-8 бол ''. Удирдах тэмдэгтийг хасаж, trim хийгээд max тэмдэгтээр таслана.
function input_string(array $src, string $key, int $max = 200): string
{
    $v = $src[$key] ?? '';
    if (!is_scalar($v)) return '';
    $v = (string) $v;
    if (!preg_match('//u', $v)) return '';
    $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v) ?? '';
    return u_cut(trim($v), max(0, $max));
}

// ---------- 3. input_int: бүхэл тоо авах ----------
// Бүхэл тоо биш бол $default. Дараа нь [$min, $max] завсарт барина.
function input_int(array $src, string $key, int $default = 0, ?int $min = null, ?int $max = null): int
{
    $v = $src[$key] ?? null;
    $n = is_scalar($v) ? filter_var($v, FILTER_VALIDATE_INT) : false;
    if ($n === false) $n = $default;
    if ($min !== null && $n < $min) $n = $min;
    if ($max !== null && $n > $max) $n = $max;
    return $n;
}

// ---------- 4. norm_text: хайлтад зориулж хэвийн болгох ----------
// NFC, жижиг үсэг, захын зай хасах, дундах олон зайг нэг болгох
function norm_text(string $s): string
{
    if (class_exists('Normalizer')) $s = Normalizer::normalize($s, Normalizer::FORM_C) ?: $s;
    return trim(preg_replace('/\s+/u', ' ', u_lower($s)) ?? '');
}

// ---------- 5. mn_compare: Монгол кирилл цагаан толгойн дараалал ----------
// strcmp нь Ө, Ү-г Я-ийн ард тавьдаг (UTF-8 кодоор). Энд О < Ө < П, У < Ү < Ф.
function mn_rank(string $ch): int
{
    static $letters = null;
    $letters ??= array_flip(u_chars(MN_LOWER));
    if (isset($letters[$ch])) return 300 + $letters[$ch];
    if ($ch === ' ') return 0;
    if ($ch >= '0' && $ch <= '9' && strlen($ch) === 1) return 100 + (int) $ch;
    if ($ch >= 'a' && $ch <= 'z') return 200 + ord($ch) - 97;
    return 1000 + (function_exists('mb_ord') ? (int) mb_ord($ch, 'UTF-8') : ord($ch[0]));
}

function mn_compare(string $a, string $b): int
{
    $x = u_chars(u_lower($a));
    $y = u_chars(u_lower($b));
    $n = min(count($x), count($y));
    for ($i = 0; $i < $n; $i++) {
        $d = mn_rank($x[$i]) <=> mn_rank($y[$i]);
        if ($d !== 0) return $d;
    }
    return (count($x) <=> count($y)) ?: (strcmp($a, $b) <=> 0);
}

// ---------- 6. filter_photos ----------
// $opts: q (нэр, газар, шошгоор хайх), place, sort (date|likes|title), dir (asc|desc)
function filter_photos(array $photos, array $opts = []): array
{
    $q = norm_text((string) ($opts['q'] ?? ''));
    $place = norm_text((string) ($opts['place'] ?? ''));
    $sort = in_array($opts['sort'] ?? '', ['date', 'likes', 'title'], true) ? $opts['sort'] : 'date';
    $dir = ($opts['dir'] ?? ($sort === 'title' ? 'asc' : 'desc')) === 'asc' ? 1 : -1;

    $out = array_filter($photos, function (array $p) use ($q, $place): bool {
        if ($place !== '' && norm_text((string) ($p['place'] ?? '')) !== $place) return false;
        if ($q === '') return true;
        $hay = norm_text(implode(' ', [$p['title'] ?? '', $p['place'] ?? '', ...($p['tags'] ?? [])]));
        return str_contains($hay, $q);
    });

    usort($out, function (array $a, array $b) use ($sort, $dir): int {
        $d = match ($sort) {
            'likes' => ($a['likes'] ?? 0) <=> ($b['likes'] ?? 0),
            'title' => mn_compare((string) $a['title'], (string) $b['title']),
            default => strcmp((string) ($a['date'] ?? ''), (string) ($b['date'] ?? '')) <=> 0,
        };
        return ($dir * $d) ?: (($a['id'] ?? 0) <=> ($b['id'] ?? 0));
    });
    return array_values($out);
}

// ---------- 7. paginate ----------
function paginate(array $items, int $page = 1, int $per = 6): array
{
    $per = max(1, min(50, $per));
    $total = count($items);
    $pages = max(1, (int) ceil($total / $per));
    $page = max(1, min($pages, $page));
    return [
        'items' => array_values(array_slice($items, ($page - 1) * $per, $per)),
        'page' => $page,
        'per' => $per,
        'total' => $total,
        'pages' => $pages,
        'has_prev' => $page > 1,
        'has_next' => $page < $pages,
    ];
}
