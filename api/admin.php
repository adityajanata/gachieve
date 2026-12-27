<?php

declare(strict_types=1);

require dirname(__DIR__) . '/includes/bootstrap.php';

Policy::dispatch([
    'dashboard' => [
        'method' => 'GET',
        'role' => Policy::ADMINISTRATOR,
        'handler' => static fn (): array => [
            'users_by_role' => UserService::countsByRole(),
            'pending_reviews' => ReviewService::pendingCount(),
            'published_tutorials' => TutorialService::publishedCount(),
            'active_locks' => LockService::activeCount(),
        ],
    ],
    'force_unlock' => [
        'method' => 'POST',
        'role' => Policy::ADMINISTRATOR,
        'handler' => static function (array $user): array {
            $tutorialId = Validator::positiveInt(Request::json(), 'tutorial_id');
            Database::transaction(static function () use ($user, $tutorialId): void {
                LockService::forceUnlock($tutorialId);
                AuditService::record($user, 'force_unlock', 'tutorial', $tutorialId);
            });
            return [];
        },
    ],
    'delete_tutorial' => [
        'method' => 'POST',
        'role' => Policy::ADMINISTRATOR,
        'handler' => static function (array $user): array {
            TutorialService::delete(Validator::positiveInt(Request::json(), 'tutorial_id'), $user);
            return [];
        },
    ],
    'analytics' => [
        'method' => 'GET',
        'role' => Policy::ADMINISTRATOR,
        'handler' => static function (): never {
            ['page' => $page, 'per_page' => $perPage] = Request::pagination();
            $days = Request::query('days') ?? '30';
            $from = Request::query('from');
            $to = Request::query('to');
            $report = AnalyticsService::report(
                $from !== null || $to !== null
                    ? AnalyticsService::customRange($from ?? '', $to ?? '')
                    : AnalyticsService::lastDays(ctype_digit($days) ? (int) $days : 0),
                Request::query('q') ?? '',
                Request::query('sort') ?? 'views',
                $page,
                $perPage,
            );
            Response::page($report['data'], $page, $perPage, $report['total']);
        },
    ],
    'audit' => [
        'method' => 'GET',
        'role' => Policy::ADMINISTRATOR,
        'handler' => static function (): never {
            ['page' => $page, 'per_page' => $perPage] = Request::pagination();
            $actor = Request::query('actor_id');
            $actorId = $actor !== null && ctype_digit($actor) ? (int) $actor : null;
            // The audit filter is also named action, so it comes from a dedicated query key.
            $result = AuditService::list(Request::query('filter_action') ?? '', $actorId, $page, $perPage);
            Response::page($result['items'], $page, $perPage, $result['total']);
        },
    ],
    'cleanup_images' => [
        'method' => 'POST',
        'role' => Policy::ADMINISTRATOR,
        'handler' => static function (array $user): array {
            $dryRun = Validator::bool(Request::json(), 'dry_run');
            $result = UploadService::cleanup($dryRun);
            if (!$dryRun) {
                AuditService::record($user, 'image_cleanup', null, null, [
                    'deleted_count' => $result['deleted_count'],
                    'freed_bytes' => $result['freed_bytes'],
                ]);
            }
            return $result;
        },
    ],
    'features' => [
        'method' => 'GET',
        'role' => Policy::ADMINISTRATOR,
        'handler' => static fn (): array => ['features' => FeatureService::list()],
    ],
    'set_feature' => [
        'method' => 'POST',
        'role' => Policy::ADMINISTRATOR,
        'handler' => static function (array $user): array {
            $body = Request::json();
            return ['feature' => FeatureService::set(Validator::text($body, 'feature_key', 64), Validator::bool($body, 'is_enabled'), $user)];
        },
    ],
]);
