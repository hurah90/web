<?php
// Даалгавар 3. Өгөгдөл: data/photos.json. Унших, бичихийг flock-оор түгжинэ.
declare(strict_types=1);

require_once __DIR__ . '/helpers.php';

function photos_file(): string
{
    return getenv('PHOTOS_FILE') ?: __DIR__ . '/../data/photos.json';
}

// Файлыг түгжиж, $fn($photos) дуудна. $fn нь [үр дүн, шинэ массив|null] буцаана.
// Шинэ массив null биш бол файлд бичнэ. Бүх алхам нэг түгжээн дотор явагдана.
// NO_FLOCK=1 бол түгжихгүй (зөвхөн туршилтад). STORE_DELAY_MS уншсаны дараа хүлээлгэнэ (туршилтад).
function store_transaction(callable $fn, bool $write = true): mixed
{
    $fh = @fopen(photos_file(), $write ? 'c+' : 'r');
    if ($fh === false) throw new RuntimeException('Өгөгдлийн файлыг нээж чадсангүй.');
    $lock = getenv('NO_FLOCK') !== '1';
    try {
        if ($lock && !flock($fh, $write ? LOCK_EX : LOCK_SH)) {
            throw new RuntimeException('Файлыг түгжиж чадсангүй.');
        }
        $raw = stream_get_contents($fh);
        $photos = trim((string) $raw) === '' ? [] : json_decode((string) $raw, true, 512, JSON_THROW_ON_ERROR);
        $delay = (int) getenv('STORE_DELAY_MS');
        if ($delay > 0) usleep($delay * 1000);

        [$result, $next] = $fn($photos);

        if ($write && $next !== null) {
            $json = json_encode(array_values($next), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
            ftruncate($fh, 0);
            rewind($fh);
            fwrite($fh, $json . "\n");
            fflush($fh);
        }
        return $result;
    } finally {
        if ($lock) flock($fh, LOCK_UN);
        fclose($fh);
    }
}

function load_photos(): array
{
    return store_transaction(fn (array $p) => [$p, null], false);
}

function find_photo(int $id): ?array
{
    foreach (load_photos() as $p) {
        if ((int) $p['id'] === $id) return $p;
    }
    return null;
}

// $query: q, place, sort, dir, page, per ($_GET шууд дамжуулж болно)
function list_photos(array $query = []): array
{
    $all = load_photos();
    $filtered = filter_photos($all, [
        'q' => input_string($query, 'q', 100),
        'place' => input_string($query, 'place', 40),
        'sort' => input_string($query, 'sort', 10),
        'dir' => input_string($query, 'dir', 4) ?: null,
    ]);
    $page = paginate($filtered, input_int($query, 'page', 1, 1), input_int($query, 'per', 6, 1, 50));
    $places = array_values(array_unique(array_map(fn ($p) => (string) $p['place'], $all)));
    usort($places, 'mn_compare');
    return $page + ['places' => $places];
}

// Like нэмнэ. Олдохгүй бол null.
function like_photo(int $id): ?array
{
    return store_transaction(function (array $photos) use ($id): array {
        foreach ($photos as $i => $p) {
            if ((int) $p['id'] === $id) {
                $photos[$i]['likes'] = (int) $p['likes'] + 1;
                return [['id' => $id, 'likes' => $photos[$i]['likes']], $photos];
            }
        }
        return [null, null];
    });
}

// validate_submission-ийн 'data'-г хүлээн авна. id = хамгийн их id + 1.
function create_photo(array $data): array
{
    return store_transaction(function (array $photos) use ($data): array {
        $id = array_reduce($photos, fn (int $m, array $p) => max($m, (int) $p['id']), 0) + 1;
        $photo = [
            'id' => $id,
            'title' => (string) $data['title'],
            'place' => (string) $data['place'],
            'date' => (string) $data['date'],
            'likes' => 0,
            'tags' => array_values($data['tags'] ?? []),
            'src' => 'img/photo-' . ((($id - 1) % 6) + 1) . '.svg',
        ];
        $photos[] = $photo;
        return [$photo, $photos];
    });
}
