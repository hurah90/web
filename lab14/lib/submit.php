<?php
// Даалгавар 2. submit.php-ийн логик: шалгалт, sticky form, PRG, XSS-ээс хамгаалах
declare(strict_types=1);

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/validate.php';

// Буцаах: ['status' => int, 'headers' => [нэр => утга], 'html' => string]
// $create: амжилттай үед зураг хадгалах функц (тестэд хуурамчаар солино)
function handle_submit(string $method, array $post, array $get, callable $create, ?string $today = null): array
{
    $method = strtoupper($method);

    if ($method === 'POST') {
        $v = validate_submission($post, $today);
        if (!$v['ok']) {
            // Алдаатай: 422, бичсэн утгууд талбартаа үлдэнэ (sticky)
            $values = [
                'title' => input_string($post, 'title', 200),
                'place' => input_string($post, 'place', 200),
                'date' => input_string($post, 'date', 20),
                'tags' => is_array($post['tags'] ?? null) ? implode(', ', $post['tags']) : input_string($post, 'tags', 300),
            ];
            return ['status' => 422, 'headers' => [], 'html' => render_submit_page($values, $v['errors'], null)];
        }
        // PRG: POST-ийн дараа GET руу шилжүүлнэ. F5 дарахад давхар илгээгдэхгүй.
        $photo = $create($v['data']);
        return ['status' => 303, 'headers' => ['Location' => 'submit.php?ok=' . (int) $photo['id']], 'html' => ''];
    }

    if ($method === 'GET' || $method === 'HEAD') {
        $okId = input_int($get, 'ok', 0, 0);
        return ['status' => 200, 'headers' => [], 'html' => render_submit_page([], [], $okId > 0 ? $okId : null)];
    }

    return ['status' => 405, 'headers' => ['Allow' => 'GET, POST'], 'html' => 'Method Not Allowed'];
}

function render_submit_page(array $values, array $errors, ?int $okId): string
{
    $field = function (string $name, string $label, string $type = 'text', string $hint = '') use ($values, $errors): string {
        $err = $errors[$name] ?? '';
        $describedBy = $err !== '' ? ' aria-describedby="' . $name . '-error" aria-invalid="true"' : '';
        $html = '<div class="form__group">'
            . '<label class="form__label" for="' . $name . '">' . e($label) . '</label>'
            . '<input class="form__input" type="' . $type . '" id="' . $name . '" name="' . $name . '" value="' . e($values[$name] ?? '') . '"' . $describedBy . '>';
        if ($hint !== '') $html .= '<p class="form__hint">' . e($hint) . '</p>';
        if ($err !== '') $html .= '<p class="form__error" id="' . $name . '-error">' . e($err) . '</p>';
        return $html . '</div>';
    };

    $notice = '';
    if ($okId !== null) {
        $notice = '<p class="notice" role="status">Зураг нэмэгдлээ (id ' . $okId . '). <a href="./">Цомог руу буцах</a></p>';
    } elseif ($errors !== []) {
        $notice = '<p class="notice notice--error" role="alert">Алдаатай талбаруудыг засна уу.</p>';
    }

    return '<!DOCTYPE html><html lang="mn"><head><meta charset="UTF-8">'
        . '<meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<title>Зураг нэмэх</title><link rel="icon" href="data:,"><link rel="stylesheet" href="style.css"></head><body>'
        . '<main class="wrap narrow"><p><a href="./">Цомог</a></p><h1>Зураг нэмэх</h1>' . $notice
        . '<form method="post" action="submit.php" novalidate>'
        . $field('title', 'Нэр')
        . $field('place', 'Газар')
        . $field('date', 'Огноо', 'date')
        . $field('tags', 'Шошго', 'text', 'Таслалаар тусгаарлана, 5 хүртэл. Жишээ: уул, өвөл')
        . '<button class="btn" type="submit">Нэмэх</button></form></main></body></html>';
}
