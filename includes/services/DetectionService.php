<?php

declare(strict_types=1);

/** Auto-Detect history and monitor sessions of an account (Decisions Log 83). Pictures never reach the server. */
final class DetectionService
{
    /** Newest entries kept per user and table. detect-history.js keeps the same number in the browser. */
    public const MAX_ENTRIES = 50;

    private const MAX_TARGETS = 20;
    private const MAX_STAGES = 100;
    private const STOP_REASONS = ['manual', 'share_ended', 'capture_error', 'load_failed', 'page_closed', 'signed_out'];

    /** @return array{detections: list<array<string, mixed>>, sessions: list<array<string, mixed>>} Newest first. */
    public static function list(int $userId): array
    {
        $pdo = Database::pdo();
        $detections = $pdo->prepare(
            'SELECT client_id, detected_at, targets, stage_id FROM detection_history
             WHERE user_id = :user ORDER BY detected_at DESC, id DESC'
        );
        $detections->execute(['user' => $userId]);
        $sessions = $pdo->prepare(
            'SELECT client_id, started_at, last_seen_at, ended_at, stop_reason FROM detection_sessions
             WHERE user_id = :user ORDER BY started_at DESC, id DESC'
        );
        $sessions->execute(['user' => $userId]);

        return [
            'detections' => array_map(static fn (array $row): array => [
                'id' => $row['client_id'],
                'detected_at' => Time::iso($row['detected_at']),
                'targets' => json_decode((string) $row['targets'], true, 4, JSON_THROW_ON_ERROR),
                'stage_id' => $row['stage_id'] === null ? null : (int) $row['stage_id'],
            ], $detections->fetchAll()),
            'sessions' => array_map(static fn (array $row): array => [
                'id' => $row['client_id'],
                'started_at' => Time::iso($row['started_at']),
                'last_seen_at' => Time::iso($row['last_seen_at']),
                'ended_at' => Time::iso($row['ended_at']),
                'stop_reason' => $row['stop_reason'],
            ], $sessions->fetchAll()),
        ];
    }

    /**
     * Adds or updates entries by their client id. Safe to repeat and to run out of order: a confirmed stage is never
     * cleared, a session only moves forward, and its first end stays.
     *
     * @param list<array<string, mixed>> $detections
     * @param list<array<string, mixed>> $sessions
     */
    public static function save(int $userId, array $detections, array $sessions): void
    {
        $detectionRows = array_values(array_filter(array_map(self::detectionRow(...), $detections)));
        $sessionRows = array_map(self::sessionRow(...), $sessions);

        Database::transaction(static function () use ($userId, $detectionRows, $sessionRows): void {
            $pdo = Database::pdo();
            // One save at a time per user, so two tabs cannot deadlock on these rows.
            $pdo->prepare('SELECT id FROM users WHERE id = :user FOR UPDATE')->execute(['user' => $userId]);

            $detection = $pdo->prepare(
                'INSERT INTO detection_history (user_id, client_id, detected_at, targets, stage_id)
                 VALUES (:user, :client, :detected, :targets, :stage)
                 ON DUPLICATE KEY UPDATE stage_id = COALESCE(VALUES(stage_id), stage_id)'
            );
            foreach ($detectionRows as $row) {
                $detection->execute(['user' => $userId] + $row);
            }

            // Assignments run left to right, so stop_reason still reads the old ended_at.
            $session = $pdo->prepare(
                'INSERT INTO detection_sessions (user_id, client_id, started_at, last_seen_at, ended_at, stop_reason)
                 VALUES (:user, :client, :started, :seen, :ended, :reason)
                 ON DUPLICATE KEY UPDATE
                     last_seen_at = GREATEST(last_seen_at, VALUES(last_seen_at)),
                     stop_reason = IF(ended_at IS NULL, VALUES(stop_reason), stop_reason),
                     ended_at = COALESCE(ended_at, VALUES(ended_at))'
            );
            foreach ($sessionRows as $row) {
                $session->execute(['user' => $userId] + $row);
            }

            self::trim('detection_history', 'detected_at', $userId);
            self::trim('detection_sessions', 'started_at', $userId);
        });
    }

    /** Both names come from the two calls above, never from input. */
    private static function trim(string $table, string $timeColumn, int $userId): void
    {
        $statement = Database::pdo()->prepare(
            "DELETE FROM {$table} WHERE user_id = :user AND id NOT IN (
                 SELECT id FROM (
                     SELECT id FROM {$table} WHERE user_id = :owner ORDER BY {$timeColumn} DESC, id DESC LIMIT :keep
                 ) newest
             )"
        );
        $statement->bindValue('user', $userId, PDO::PARAM_INT);
        $statement->bindValue('owner', $userId, PDO::PARAM_INT);
        $statement->bindValue('keep', self::MAX_ENTRIES, PDO::PARAM_INT);
        $statement->execute();
    }

    /**
     * Null when none of its achievements exist here: like progress.import, unknown ids are skipped.
     *
     * @param array<string, mixed> $entry
     * @return array<string, mixed>|null
     */
    private static function detectionRow(array $entry): ?array
    {
        $row = [
            'client' => Validator::uuid($entry, 'id'),
            'detected' => Validator::pastTime($entry, 'detected_at'),
        ];
        $targets = [];
        foreach (Validator::objectList($entry, 'targets', self::MAX_TARGETS) as $target) {
            $achievementId = Validator::positiveInt($target, 'achievement_id');
            $stageIndex = Validator::nullable($target, 'stage_index', static fn (): int => Validator::intRange($target, 'stage_index', 0, self::MAX_STAGES));
            if (AchievementCatalog::hasAchievement($achievementId)) {
                $targets[] = ['achievement_id' => $achievementId, 'stage_index' => $stageIndex];
            }
        }
        $stageId = Validator::nullable($entry, 'stage_id', static fn (): int => Validator::positiveInt($entry, 'stage_id'));
        if ($targets === []) {
            return null;
        }
        return $row + [
            'targets' => json_encode($targets, JSON_THROW_ON_ERROR),
            'stage' => $stageId !== null && AchievementCatalog::hasStage($stageId) ? $stageId : null,
        ];
    }

    /**
     * @param array<string, mixed> $entry
     * @return array<string, mixed>
     */
    private static function sessionRow(array $entry): array
    {
        $started = Validator::pastTime($entry, 'started_at');
        $ended = Validator::nullable($entry, 'ended_at', static fn (): string => Validator::pastTime($entry, 'ended_at'));
        $reason = Validator::nullable($entry, 'stop_reason', static fn (): string => Validator::text($entry, 'stop_reason', 20));
        if (($ended === null) !== ($reason === null) || ($reason !== null && !in_array($reason, self::STOP_REASONS, true))) {
            throw ApiError::validation(['stop_reason' => 'Must be a known reason, set together with ended_at.']);
        }
        return [
            'client' => Validator::uuid($entry, 'id'),
            'started' => $started,
            // Times are 'Y-m-d H:i:s', so text order is time order. A clock that was set back never ends before it began.
            'seen' => max($started, Validator::pastTime($entry, 'last_seen_at')),
            'ended' => $ended === null ? null : max($started, $ended),
            'reason' => $reason,
        ];
    }
}
