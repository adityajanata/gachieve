<?php

declare(strict_types=1);

require dirname(__DIR__) . '/includes/bootstrap.php';

Policy::dispatch([
    'index' => [
        'method' => 'GET',
        'session' => false,
        'role' => Policy::GUEST,
        'handler' => static fn (): never => Response::cachedList(TutorialService::index(), 300),
    ],
    'get' => [
        'method' => 'GET',
        'session' => false,
        'role' => Policy::GUEST,
        'handler' => static fn (): ?array => TutorialService::getLive(Request::queryId('achievement_id')),
    ],
    'view' => [
        'method' => 'POST',
        // Only a browser that already has a session opens it, to leave out Contributors and Administrators.
        'session' => Session::hasCookie(),
        'csrf' => false,
        'role' => Policy::GUEST,
        'limit' => 'view',
        'handler' => static function (?array $user): array {
            $body = Request::json();
            return ['counted' => AnalyticsService::recordView(
                Validator::positiveInt($body, 'achievement_id'),
                Validator::text($body, 'lang', 2),
                Validator::text($body, 'source', 10),
                $user,
                Request::ip(),
                Request::header('User-Agent') ?? '',
            )];
        },
    ],
]);
