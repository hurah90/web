<?php
// Даалгавар 2. Илгээсэн зургийн мэдээллийг шалгах
declare(strict_types=1);

require_once __DIR__ . '/helpers.php';

// Буцаах: ['ok' => bool, 'data' => [title, place, date, tags], 'errors' => [талбар => мессеж]]
// $today: 'YYYY-MM-DD' (тестэд тогтмол огноо өгөхөд)
function validate_submission(array $input, ?string $today = null): array
{
    $today ??= date('Y-m-d');
    $errors = [];

    $title = input_string($input, 'title', 200);
    $place = input_string($input, 'place', 200);
    $date = input_string($input, 'date', 20);
    $rawTags = $input['tags'] ?? '';

    // Нэр
    if ($title === '') {
        $errors['title'] = 'Нэрээ оруулна уу.';
    } elseif (u_len($title) < 2 || u_len($title) > 60) {
        $errors['title'] = 'Нэр 2–60 тэмдэгт байна.';
    }

    // Газар
    if ($place === '') {
        $errors['place'] = 'Газраа оруулна уу.';
    } elseif (u_len($place) < 2 || u_len($place) > 40) {
        $errors['place'] = 'Газар 2–40 тэмдэгт байна.';
    } elseif (!preg_match('/^[\p{L}][\p{L}\s\-]*$/u', $place)) {
        $errors['place'] = 'Газрын нэрэнд зөвхөн үсэг, зай, зураас байна.';
    }

    // Огноо
    if ($date === '') {
        $errors['date'] = 'Огноогоо оруулна уу.';
    } elseif (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $date, $m)) {
        $errors['date'] = 'Огноо ОООО-СС-ӨӨ хэлбэртэй байна.';
    } elseif (!checkdate((int) $m[2], (int) $m[3], (int) $m[1])) {
        $errors['date'] = 'Ийм огноо байхгүй.';
    } elseif ($date > $today) {
        $errors['date'] = 'Ирээдүйн огноо байж болохгүй.';
    } elseif ($date < '1900-01-01') {
        $errors['date'] = 'Огноо 1900 оноос хойш байна.';
    }

    // Шошго: "уул, нуур" мөр эсвэл массив. Хоосныг хасаж, давхардлыг арилгана.
    $list = is_array($rawTags) ? $rawTags : explode(',', is_scalar($rawTags) ? (string) $rawTags : '');
    $tags = [];
    foreach ($list as $t) {
        $t = is_scalar($t) ? norm_text(input_string(['t' => $t], 't', 100)) : '';
        if ($t !== '' && !in_array($t, $tags, true)) $tags[] = $t;
    }
    if (count($tags) > 5) {
        $errors['tags'] = 'Шошго 5-аас ихгүй байна.';
    } else {
        foreach ($tags as $t) {
            if (u_len($t) > 20) {
                $errors['tags'] = 'Шошго бүр 20 тэмдэгтээс ихгүй.';
                break;
            }
        }
    }

    return [
        'ok' => $errors === [],
        'data' => ['title' => $title, 'place' => $place, 'date' => $date, 'tags' => $tags],
        'errors' => $errors,
    ];
}
