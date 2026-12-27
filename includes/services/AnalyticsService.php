<?php

declare(strict_types=1);

/** Tutorial views and the search quality of every live tutorial (PRD Decisions Log 88, API 4.1, 5.3). */
final class AnalyticsService
{
    public const PERIODS = [7, 30, 90];

    private const SOURCES = ['modal', 'page'];

    private const SORTS = ['views', 'views_id', 'views_en', 'seo'];

    /** Crawlers and preview fetchers that run scripts and say so in their user agent. */
    private const BOTS = '/bot|crawl|spider|slurp|headless|lighthouse|pagespeed|facebookexternalhit|preview/i';

    /**
     * Adds one view, at most once per visitor, tutorial and language in analytics.view_window_seconds.
     * The place (modal or page) is not part of that check, so Open Page right after the modal is one view.
     *
     * @param array<string, mixed>|null $user
     * @return bool Whether the view was counted
     */
    public static function recordView(int $achievementId, string $lang, string $source, ?array $user, string $ip, string $userAgent): bool
    {
        if (!in_array($lang, AchievementCatalog::LANGS, true)) {
            throw ApiError::validation(['lang' => 'Unknown language.']);
        }
        if (!in_array($source, self::SOURCES, true)) {
            throw ApiError::validation(['source' => 'Unknown source.']);
        }
        if (!self::isLive($achievementId)) {
            throw new ApiError('NOT_FOUND');
        }
        // The people who write and review tutorials would drown out the readers.
        $isStaff = $user !== null && in_array($user['role'], [Policy::CONTRIBUTOR, Policy::ADMINISTRATOR], true);
        if ($isStaff || $userAgent === '' || preg_match(self::BOTS, $userAgent) === 1) {
            return false;
        }

        return Database::transaction(static function () use ($achievementId, $lang, $source, $ip, $userAgent): bool {
            $visitor = "{$ip}|{$userAgent}|{$achievementId}|{$lang}";
            if (!RateLimitService::isFirstInWindow('tutorial_view', $visitor, (int) Config::get('analytics.view_window_seconds'))) {
                return false;
            }
            Database::pdo()->prepare(
                'INSERT INTO tutorial_views (achievement_id, lang, source, view_date, views)
                 VALUES (:achievement, :lang, :source, UTC_DATE(), 1)
                 ON DUPLICATE KEY UPDATE views = views + 1'
            )->execute(['achievement' => $achievementId, 'lang' => $lang, 'source' => $source]);
            return true;
        });
    }

    private static function isLive(int $achievementId): bool
    {
        $statement = Database::pdo()->prepare(
            'SELECT 1 FROM tutorials WHERE achievement_id = :achievement AND live_version_id IS NOT NULL'
        );
        $statement->execute(['achievement' => $achievementId]);
        return $statement->fetchColumn() !== false;
    }

    /**
     * The Analytics page: totals and days of the period, and one page of live tutorials with their views and
     * search quality. The totals also hold views of tutorials deleted since; the search narrows the list only.
     *
     * @return array{data: array{totals: array<string, int>, daily: list<array{date: string, views: int}>, tutorials: list<array<string, mixed>>}, total: int}
     */
    public static function report(int $days, string $query, string $sort, int $page, int $perPage): array
    {
        if (!in_array($days, self::PERIODS, true)) {
            throw ApiError::validation(['days' => 'Must be 7, 30 or 90.']);
        }
        if (!in_array($sort, self::SORTS, true)) {
            throw ApiError::validation(['sort' => 'Unknown order.']);
        }
        $today = new DateTimeImmutable('today', new DateTimeZone('UTC'));
        $from = $today->modify('-' . ($days - 1) . ' days');

        $views = self::viewsByTutorial($from->format('Y-m-d'));
        $totals = self::emptyViews();
        foreach ($views as $counts) {
            foreach ($counts as $key => $count) {
                $totals[$key] += $count;
            }
        }

        $rows = [];
        foreach (self::liveBodies() as $achievementId => $bodies) {
            if (AchievementCatalog::matches($achievementId, trim($query))) {
                $rows[] = self::reportRow($achievementId, $bodies, $views[$achievementId] ?? self::emptyViews());
            }
        }
        // usort is stable, so ties keep the order of the data.
        usort($rows, static fn (array $a, array $b): int => self::sortKey($b, $sort) <=> self::sortKey($a, $sort));

        return [
            'data' => [
                'totals' => $totals,
                'daily' => self::daily($from, $days),
                'tutorials' => array_slice($rows, ($page - 1) * $perPage, $perPage),
            ],
            'total' => count($rows),
        ];
    }

    /** @return array{total: int, id: int, en: int, modal: int, page: int} */
    private static function emptyViews(): array
    {
        return ['total' => 0, 'id' => 0, 'en' => 0, 'modal' => 0, 'page' => 0];
    }

    /** @return array<int, array{total: int, id: int, en: int, modal: int, page: int}> Keyed by achievement id */
    private static function viewsByTutorial(string $fromDate): array
    {
        $statement = Database::pdo()->prepare(
            'SELECT achievement_id, lang, source, SUM(views) AS views FROM tutorial_views
             WHERE view_date >= :from GROUP BY achievement_id, lang, source'
        );
        $statement->execute(['from' => $fromDate]);
        $result = [];
        foreach ($statement->fetchAll() as $row) {
            $id = (int) $row['achievement_id'];
            $result[$id] ??= self::emptyViews();
            foreach (['total', $row['lang'], $row['source']] as $key) {
                $result[$id][$key] += (int) $row['views'];
            }
        }
        return $result;
    }

    /** @return list<array{date: string, views: int}> Every UTC day of the period, today last, days without views as 0 */
    private static function daily(DateTimeImmutable $from, int $days): array
    {
        $statement = Database::pdo()->prepare(
            'SELECT view_date, SUM(views) AS views FROM tutorial_views WHERE view_date >= :from GROUP BY view_date'
        );
        $statement->execute(['from' => $from->format('Y-m-d')]);
        $byDate = array_column($statement->fetchAll(), 'views', 'view_date');
        $daily = [];
        for ($n = 0; $n < $days; $n++) {
            $date = $from->modify("+{$n} days")->format('Y-m-d');
            $daily[] = ['date' => $date, 'views' => (int) ($byDate[$date] ?? 0)];
        }
        return $daily;
    }

    /** @return array<int, array<string, string>> Live text per achievement and language; a language without content is absent */
    private static function liveBodies(): array
    {
        $rows = Database::pdo()->query(
            'SELECT t.achievement_id, tr.lang, tr.body_html
             FROM tutorials t
             LEFT JOIN tutorial_translations tr ON tr.version_id = t.live_version_id
             WHERE t.live_version_id IS NOT NULL
             ORDER BY t.achievement_id'
        )->fetchAll();
        $bodies = [];
        foreach ($rows as $row) {
            $id = (int) $row['achievement_id'];
            $bodies[$id] ??= [];
            if ($row['lang'] !== null) {
                $bodies[$id][$row['lang']] = (string) $row['body_html'];
            }
        }
        return $bodies;
    }

    /**
     * @param array<string, string> $bodies
     * @param array<string, int> $views
     * @return array<string, mixed>
     */
    private static function reportRow(int $achievementId, array $bodies, array $views): array
    {
        $names = AchievementCatalog::names()[$achievementId] ?? ['id' => '', 'en' => ''];
        $seo = [];
        foreach (AchievementCatalog::LANGS as $lang) {
            $item = AchievementCatalog::item($achievementId, $lang);
            $seo[$lang] = SeoCheck::check($bodies[$lang] ?? null, $item === null ? '' : PublicPage::achievementDescription($item));
        }
        return [
            'achievement_id' => $achievementId,
            'name_id' => $names['id'],
            'name_en' => $names['en'],
            'views' => $views,
            'seo' => $seo,
        ];
    }

    /**
     * Higher comes first. The seo order puts the weakest pages first, and the most read of those on top.
     *
     * @param array<string, mixed> $row
     * @return list<int>
     */
    private static function sortKey(array $row, string $sort): array
    {
        $views = $row['views'];
        if ($sort !== 'seo') {
            return [$views[['views' => 'total', 'views_id' => 'id', 'views_en' => 'en'][$sort]], $views['total']];
        }
        $severity = 0;
        foreach ($row['seo'] as $check) {
            $severity += (int) array_search($check['level'], SeoCheck::LEVELS, true);
        }
        return [$severity, $views['total']];
    }
}
