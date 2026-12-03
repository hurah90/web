<?php
// Даалгавар 5. Зэрэг like-ийн туршилт: flock-той ба flock-гүй.
// Ажиллуулах: lab14 хавтсанд  php experiments/like-race.php [процесс=8] [like=50] [хүлээлт_мс=2]
// Олон PHP процесс НЭГ зэрэг ижил зурагт like дарна. Хүлээгдэх дүн = процесс × like.
declare(strict_types=1);

if (($argv[1] ?? '') === 'worker') {
    require __DIR__ . '/../lib/store.php';
    $ok = 0;
    $err = 0;
    for ($i = 0, $n = (int) $argv[2]; $i < $n; $i++) {
        try {
            like_photo(1) !== null ? $ok++ : $err++;
        } catch (Throwable) {
            $err++;
        }
    }
    echo json_encode(['ok' => $ok, 'err' => $err]);
    exit;
}

$procs = (int) ($argv[1] ?? 8);
$likes = (int) ($argv[2] ?? 50);
$delay = (int) ($argv[3] ?? 2);

function run_mode(bool $lock, int $procs, int $likes, int $delay): array
{
    $file = tempnam(sys_get_temp_dir(), 'race_');
    $seed = json_decode((string) file_get_contents(__DIR__ . '/../data/photos.seed.json'), true);
    $seed[0]['likes'] = 0;
    file_put_contents($file, json_encode($seed, JSON_UNESCAPED_UNICODE));

    $env = array_merge(getenv(), [
        'PHOTOS_FILE' => $file,
        'NO_FLOCK' => $lock ? '0' : '1',
        'STORE_DELAY_MS' => (string) $delay,
    ]);
    $start = microtime(true);
    $workers = [];
    for ($i = 0; $i < $procs; $i++) {
        $p = proc_open([PHP_BINARY, __FILE__, 'worker', (string) $likes], [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes, null, $env);
        $workers[] = [$p, $pipes];
    }
    $ok = 0;
    $err = 0;
    foreach ($workers as [$p, $pipes]) {
        $out = json_decode((string) stream_get_contents($pipes[1]), true) ?? ['ok' => 0, 'err' => $likes];
        fclose($pipes[1]);
        fclose($pipes[2]);
        proc_close($p);
        $ok += $out['ok'];
        $err += $out['err'];
    }
    $ms = (int) round((microtime(true) - $start) * 1000);

    $data = json_decode((string) file_get_contents($file), true);
    @unlink($file);
    $final = is_array($data) ? (int) $data[0]['likes'] : null;
    $expected = $procs * $likes;
    return [
        'mode' => $lock ? 'flock-той' : 'flock-гүй',
        'expected' => $expected,
        'ok' => $ok,
        'err' => $err,
        'final' => $final === null ? 'файл эвдэрсэн' : (string) $final,
        'lost' => $final === null ? '?' : (string) ($expected - $final),
        'ms' => $ms,
    ];
}

echo "$procs процесс × $likes like (уншсаны дараа $delay мс хүлээнэ)\n\n";
echo "| Горим | Хүлээгдэх | Амжилттай | Алдаа | Эцсийн like | Алдагдсан | мс |\n|---|---|---|---|---|---|---|\n";
foreach ([true, false] as $lock) {
    $r = run_mode($lock, $procs, $likes, $delay);
    echo '| ' . implode(' | ', $r) . " |\n";
}
