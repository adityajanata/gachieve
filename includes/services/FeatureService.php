<?php

declare(strict_types=1);

/** Features an Administrator switches on or off in Studio Settings (PRD Decisions Log 78). */
final class FeatureService
{
    public const ACHIEVEMENT_DETECTION = 'achievement_detection';

    /** Every switch Settings shows, in order. A new one is added here and gets its labels in assets/js/i18n. */
    private const KEYS = [self::ACHIEVEMENT_DETECTION];

    /** For page shells: a database problem turns the feature off instead of breaking the page. */
    public static function isEnabled(string $key): bool
    {
        try {
            return self::states()[$key] ?? false;
        } catch (Throwable $error) {
            Logger::error("Feature check failed: {$error->getMessage()}");
            return false;
        }
    }

    /** @return list<array{feature_key: string, is_enabled: bool}> */
    public static function list(): array
    {
        $states = self::states();
        return array_map(
            static fn (string $key): array => ['feature_key' => $key, 'is_enabled' => $states[$key] ?? false],
            self::KEYS
        );
    }

    /**
     * @param array<string, mixed> $actor
     * @return array{feature_key: string, is_enabled: bool}
     */
    public static function set(string $key, bool $enabled, array $actor): array
    {
        if (!in_array($key, self::KEYS, true)) {
            throw ApiError::validation(['feature_key' => 'Unknown feature.']);
        }
        $feature = ['feature_key' => $key, 'is_enabled' => $enabled];
        Database::transaction(static function () use ($feature, $actor): void {
            Database::pdo()->prepare(
                'INSERT INTO feature_flags (feature_key, is_enabled) VALUES (:key, :enabled)
                 ON DUPLICATE KEY UPDATE is_enabled = VALUES(is_enabled)'
            )->execute(['key' => $feature['feature_key'], 'enabled' => (int) $feature['is_enabled']]);
            AuditService::record($actor, 'feature_toggle', 'feature', null, $feature);
        });
        return $feature;
    }

    /** @return array<string, bool> */
    private static function states(): array
    {
        $rows = Database::pdo()->query('SELECT feature_key, is_enabled FROM feature_flags')->fetchAll();
        return array_map(static fn (mixed $enabled): bool => (int) $enabled === 1, array_column($rows, 'is_enabled', 'feature_key'));
    }
}
