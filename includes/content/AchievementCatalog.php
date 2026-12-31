<?php

declare(strict_types=1);

/** The only server code that reads data/*.json. Cached in memory per request. */
final class AchievementCatalog
{
    public const LANGS = ['id', 'en'];

    /** @var array<string, list<array<string, mixed>>> */
    private static array $items = [];

    /** @var array<int, array{ids: list<int>, index: int}>|null */
    private static ?array $stages = null;

    /** @var array<int, array{id: string, en: string}>|null */
    private static ?array $names = null;

    /** @var array<int, string>|null */
    private static ?array $versions = null;

    /** @var array<string, array<int, array<string, mixed>>> */
    private static array $byKey = [];

    /** @var array<string, array<int, array{name: string, items: list<array<string, mixed>>}>> */
    private static array $groups = [];

    /** Wonders of the World and Memories of the Heart come first, as in the game. */
    private const LEADING_GROUP_IDS = [0, 17];

    /** @return list<array<string, mixed>> */
    public static function items(string $lang): array
    {
        if (!in_array($lang, self::LANGS, true)) {
            throw new InvalidArgumentException("Unknown language: {$lang}");
        }
        if (!isset(self::$items[$lang])) {
            $file = dirname(__DIR__, 2) . "/data/achievements.{$lang}.json";
            self::$items[$lang] = json_decode((string) file_get_contents($file), true, 32, JSON_THROW_ON_ERROR);
        }
        return self::$items[$lang];
    }

    /** @return array<int, array{ids: list<int>, index: int}> */
    private static function stages(): array
    {
        if (self::$stages === null) {
            self::$stages = [];
            foreach (self::items('id') as $item) {
                foreach ($item['id'] as $index => $stageId) {
                    self::$stages[$stageId] = ['ids' => $item['id'], 'index' => $index];
                }
            }
        }
        return self::$stages;
    }

    /**
     * Every achievement in data order: its key (first stage id) and its name in both languages.
     *
     * @return array<int, array{id: string, en: string}>
     */
    public static function names(): array
    {
        if (self::$names === null) {
            self::$names = [];
            foreach (self::LANGS as $lang) {
                foreach (self::items($lang) as $item) {
                    self::$names[$item['id'][0]][$lang] = $item['name'];
                }
            }
        }
        return self::$names;
    }

    /**
     * Every achievement's key (first stage id) and the game version that added it, such as "2.3".
     * Both language files carry the same version, so one is enough.
     *
     * @return array<int, string>
     */
    public static function versions(): array
    {
        if (self::$versions === null) {
            self::$versions = [];
            foreach (self::items('en') as $item) {
                self::$versions[$item['id'][0]] = (string) $item['version'];
            }
        }
        return self::$versions;
    }

    /**
     * One achievement in one language, found by its key (first stage id).
     *
     * @return array<string, mixed>|null
     */
    public static function item(int $achievementId, string $lang): ?array
    {
        if (!isset(self::$byKey[$lang])) {
            self::$byKey[$lang] = [];
            foreach (self::items($lang) as $item) {
                self::$byKey[$lang][$item['id'][0]] = $item;
            }
        }
        return self::$byKey[$lang][$achievementId] ?? null;
    }

    /**
     * Categories in display order (orderGroups), keyed by achievementGroupId, each with its achievements in sortOrder,
     * as the tracker shows them.
     *
     * @return array<int, array{name: string, items: list<array<string, mixed>>}>
     */
    public static function groups(string $lang): array
    {
        if (!isset(self::$groups[$lang])) {
            self::$groups[$lang] = [];
            foreach (self::items($lang) as $item) {
                $groupId = (int) $item['achievementGroupId'];
                self::$groups[$lang][$groupId] ??= ['name' => (string) $item['achievementGroupName'], 'items' => []];
                self::$groups[$lang][$groupId]['items'][] = $item;
            }
            foreach (self::$groups[$lang] as &$group) {
                usort($group['items'], static fn (array $a, array $b): int => $a['sortOrder'] <=> $b['sortOrder']);
            }
            unset($group);
            self::$groups[$lang] = self::orderGroups(self::$groups[$lang]);
        }
        return self::$groups[$lang];
    }

    /**
     * Leading categories, then by id with every series kept together at its first part.
     * orderGroups in assets/js/tracker/catalog.js does the same.
     *
     * @param array<int, array{name: string, items: list<array<string, mixed>>}> $groups
     * @return array<int, array{name: string, items: list<array<string, mixed>>}>
     */
    private static function orderGroups(array $groups): array
    {
        $seriesStart = [];
        foreach ($groups as $id => $group) {
            $series = self::seriesOf($group['name']);
            $seriesStart[$series] = min($id, $seriesStart[$series] ?? $id);
        }
        $ranks = [];
        foreach ($groups as $id => $group) {
            $leading = array_search($id, self::LEADING_GROUP_IDS, true);
            $ranks[$id] = $leading === false
                ? $seriesStart[self::seriesOf($group['name'])]
                : $leading - count(self::LEADING_GROUP_IDS);
        }
        uksort($groups, static fn (int $a, int $b): int => [$ranks[$a], $a] <=> [$ranks[$b], $b]);
        return $groups;
    }

    /** The name without its part number: the text before a colon, or without a closing "(II)". */
    private static function seriesOf(string $name): string
    {
        $colon = strpos($name, ':');
        return $colon === false ? (string) preg_replace('/\s*\([IVX]+\)$/', '', $name) : substr($name, 0, $colon);
    }

    /**
     * Whether an achievement answers a Studio search: a stage id of it (any stage, not only the key), or part of
     * its name in either language. An empty search matches everything.
     */
    public static function matches(int $achievementId, string $needle): bool
    {
        if ($needle === '') {
            return true;
        }
        if (ctype_digit($needle) && in_array((int) $needle, self::stages()[$achievementId]['ids'] ?? [], true)) {
            return true;
        }
        $names = self::names()[$achievementId] ?? [];
        foreach ($names as $name) {
            if (mb_stripos($name, $needle) !== false) {
                return true;
            }
        }
        return false;
    }

    public static function hasAchievement(int $achievementId): bool
    {
        return isset(self::names()[$achievementId]);
    }

    public static function hasStage(int $stageId): bool
    {
        return isset(self::stages()[$stageId]);
    }

    /**
     * That stage and every earlier stage of the same achievement.
     *
     * @return list<int>
     */
    public static function stageWithEarlier(int $stageId): array
    {
        $stage = self::stages()[$stageId];
        return array_slice($stage['ids'], 0, $stage['index'] + 1);
    }

    /**
     * That stage and every later stage of the same achievement.
     *
     * @return list<int>
     */
    public static function stageWithLater(int $stageId): array
    {
        $stage = self::stages()[$stageId];
        return array_slice($stage['ids'], $stage['index']);
    }

    /**
     * Every stage of the achievement this stage belongs to, in order.
     *
     * @return list<int>
     */
    public static function allStagesOf(int $stageId): array
    {
        return self::stages()[$stageId]['ids'];
    }

    /**
     * Known ids with their earlier stages added. Unknown ids are left out.
     *
     * @param list<int> $stageIds
     * @return list<int>
     */
    public static function expandCascade(array $stageIds): array
    {
        $expanded = [];
        foreach ($stageIds as $stageId) {
            if (self::hasStage($stageId)) {
                foreach (self::stageWithEarlier($stageId) as $id) {
                    $expanded[$id] = true;
                }
            }
        }
        return array_keys($expanded);
    }
}
