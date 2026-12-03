<?php
// Жижиг тестийн хэрэгсэл
declare(strict_types=1);

final class TestFail extends Exception {}

$GLOBALS['__T'] = ['groups' => [], 'cur' => -1];

function group(string $name, ?int $expected = null): void
{
    $GLOBALS['__T']['groups'][] = ['name' => $name, 'expected' => $expected, 'tests' => []];
    $GLOBALS['__T']['cur']++;
}

function test(string $name, callable $fn): void
{
    $GLOBALS['__T']['groups'][$GLOBALS['__T']['cur']]['tests'][] = [$name, $fn];
}

function show(mixed $v): string
{
    return json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PARTIAL_OUTPUT_ON_ERROR) ?: var_export($v, true);
}

function eq(mixed $expected, mixed $actual, string $msg = ''): void
{
    if ($expected !== $actual) {
        throw new TestFail(($msg !== '' ? "$msg: " : '') . 'хүлээсэн ' . show($expected) . ', ирсэн ' . show($actual));
    }
}

function ok(bool $cond, string $msg = 'нөхцөл биелээгүй'): void
{
    if (!$cond) throw new TestFail($msg);
}

function throws(callable $fn, string $class = Throwable::class): void
{
    try {
        $fn();
    } catch (TestFail $e) {
        throw $e;
    } catch (Throwable $e) {
        if ($e instanceof $class) return;
        throw new TestFail('өөр алдаа: ' . get_class($e) . ' ' . $e->getMessage());
    }
    throw new TestFail('алдаа шидээгүй');
}

function run_all(): int
{
    $passed = 0;
    $failed = 0;
    foreach ($GLOBALS['__T']['groups'] as $g) {
        echo "\n{$g['name']}\n";
        $gp = 0;
        foreach ($g['tests'] as [$name, $fn]) {
            try {
                $fn();
                $passed++;
                $gp++;
                echo "  ✓ $name\n";
            } catch (Throwable $e) {
                $failed++;
                echo "  ✗ $name\n      " . get_class($e) . ': ' . strtok($e->getMessage(), "\n") . "\n";
            }
        }
        $n = count($g['tests']);
        $note = $g['expected'] !== null && $g['expected'] !== $n ? "  (даалгаварт {$g['expected']} тест)" : '';
        echo "  $gp / $n$note\n";
    }
    echo "\n$passed давсан, $failed унасан, нийт " . ($passed + $failed) . "\n";
    return $failed;
}

// ---------- Өгөгдлийн туслах ----------
function seed_photos(): array
{
    return json_decode((string) file_get_contents(__DIR__ . '/../data/photos.seed.json'), true);
}

// Тест бүрт шинэ түр файл (жинхэнэ data/photos.json-д хүрэхгүй)
function fresh_store(?array $photos = null): string
{
    $file = tempnam(sys_get_temp_dir(), 'lab14_');
    file_put_contents($file, json_encode($photos ?? seed_photos(), JSON_UNESCAPED_UNICODE));
    putenv('PHOTOS_FILE=' . $file);
    return $file;
}
