<?php

declare(strict_types=1);

/** Fixed-window counters in rate_limits. Keys are hashes, so raw IPs are never stored. */
final class RateLimitService
{
    private const PURGE_CHANCE_PERCENT = 1;

    public static function hit(string $group, string $actor): void
    {
        [$maxHits, $windowSeconds] = Config::get('rate_limit.' . $group);
        $count = self::count($group, $actor, $windowSeconds);

        if (random_int(1, 100) <= self::PURGE_CHANCE_PERCENT) {
            Database::pdo()->exec('DELETE FROM rate_limits WHERE window_start < UTC_TIMESTAMP() - INTERVAL 1 DAY');
        }

        if ($count['hits'] > $maxHits) {
            throw new ApiError('RATE_LIMITED', ['retry_after_seconds' => max(1, $count['remaining'])]);
        }
    }

    /**
     * True for the first call of a window, false until that window ends. Later calls do not extend it.
     * Call it inside a transaction: the row lock then makes two calls at the same moment count one after the other.
     */
    public static function isFirstInWindow(string $group, string $actor, int $windowSeconds): bool
    {
        return self::count($group, $actor, $windowSeconds)['hits'] === 1;
    }

    /** @return array{hits: int, remaining: int} Hits in the current window, this one included, and the seconds left */
    private static function count(string $group, string $actor, int $windowSeconds): array
    {
        $key = hash('sha256', $group . '|' . $actor);
        $pdo = Database::pdo();

        // MySQL evaluates these assignments left to right, so hits reads the old window_start.
        $pdo->prepare(
            'INSERT INTO rate_limits (rate_key, window_start, hits) VALUES (:key, UTC_TIMESTAMP(), 1)
             ON DUPLICATE KEY UPDATE
                 hits = IF(window_start <= UTC_TIMESTAMP() - INTERVAL :window1 SECOND, 1, hits + 1),
                 window_start = IF(window_start <= UTC_TIMESTAMP() - INTERVAL :window2 SECOND, UTC_TIMESTAMP(), window_start)'
        )->execute(['key' => $key, 'window1' => $windowSeconds, 'window2' => $windowSeconds]);

        $select = $pdo->prepare(
            'SELECT hits, TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), window_start + INTERVAL :window SECOND) AS remaining
             FROM rate_limits WHERE rate_key = :key'
        );
        $select->execute(['window' => $windowSeconds, 'key' => $key]);
        $row = $select->fetch();
        // The purge of another request can take the row in between; it was then a day old, so this hit is its first.
        return $row === false ? ['hits' => 1, 'remaining' => $windowSeconds] : ['hits' => (int) $row['hits'], 'remaining' => (int) $row['remaining']];
    }
}
