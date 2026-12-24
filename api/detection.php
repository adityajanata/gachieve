<?php

declare(strict_types=1);

require dirname(__DIR__) . '/includes/bootstrap.php';

Policy::dispatch([
    'list' => [
        'method' => 'GET',
        'role' => Policy::TRAVELER,
        'handler' => static fn (array $user): array => DetectionService::list((int) $user['id']),
    ],
    'save' => [
        'method' => 'POST',
        'role' => Policy::TRAVELER,
        'limit' => 'detection',
        'handler' => static function (array $user): array {
            $body = Request::json();
            DetectionService::save(
                (int) $user['id'],
                Validator::objectList($body, 'detections', DetectionService::MAX_ENTRIES),
                Validator::objectList($body, 'sessions', DetectionService::MAX_ENTRIES),
            );
            return [];
        },
    ],
]);
