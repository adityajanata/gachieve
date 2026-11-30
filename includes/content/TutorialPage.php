<?php

declare(strict_types=1);

/**
 * URLs, copy and search text of the public tutorial pages (PRD Decisions Log 68).
 * No SQL: the pages get their data from TutorialService and AchievementCatalog.
 */
final class TutorialPage
{
    private const DESCRIPTION_MAX = 155;

    /** Latin letters with marks that appear in achievement names, mapped to plain ASCII for slugs. */
    private const ACCENTS = [
        'à' => 'a', 'á' => 'a', 'â' => 'a', 'ã' => 'a', 'ä' => 'a', 'å' => 'a', 'æ' => 'ae', 'ç' => 'c',
        'è' => 'e', 'é' => 'e', 'ê' => 'e', 'ë' => 'e', 'ì' => 'i', 'í' => 'i', 'î' => 'i', 'ï' => 'i',
        'ñ' => 'n', 'ò' => 'o', 'ó' => 'o', 'ô' => 'o', 'õ' => 'o', 'ö' => 'o', 'ø' => 'o', 'ő' => 'o',
        'ù' => 'u', 'ú' => 'u', 'û' => 'u', 'ü' => 'u', 'ű' => 'u', 'ý' => 'y', 'ÿ' => 'y', 'ß' => 'ss',
    ];

    /** Content text of these pages. Labels the tracker modal shares live in assets/js/i18n as well. */
    private const COPY = [
        'id' => [
            'title' => 'Cara Mendapatkan Achievement {name}',
            'hubTitle' => 'Tutorial Achievement Genshin Impact',
            'hubIntro' => 'Kumpulan tutorial cara mendapatkan achievement Genshin Impact, ditulis dan ditinjau oleh kontributor {site}.',
            'hubEmpty' => 'Belum ada tutorial yang dipublikasikan.',
            'hubCrumb' => 'Tutorial',
            'notFound' => 'Tutorial ini tidak ditemukan. Mungkin sudah dihapus, atau alamatnya salah.',
            'publishedBy' => 'Dipublikasikan oleh',
            'editedBy' => 'Terakhir diedit oleh',
            'missingLang' => 'Tutorial ini belum tersedia dalam bahasa ini.',
            'videoInOther' => 'Video ini tersedia dalam bahasa Inggris.',
        ],
        'en' => [
            'title' => 'How to Get the {name} Achievement',
            'hubTitle' => 'Genshin Impact Achievement Guides',
            'hubIntro' => 'Guides on how to get Genshin Impact achievements, written and reviewed by {site} contributors.',
            'hubEmpty' => 'No tutorials are published yet.',
            'hubCrumb' => 'Tutorials',
            'notFound' => 'This tutorial was not found. It may have been deleted, or the address is wrong.',
            'publishedBy' => 'Published by',
            'editedBy' => 'Last edit by',
            'missingLang' => 'This tutorial is not available in this language yet.',
            'videoInOther' => 'This video is available in Indonesian.',
        ],
    ];

    /** @param array<string, string|int> $vars */
    public static function copy(string $lang, string $key, array $vars = []): string
    {
        $vars += ['site' => (string) Config::get('app.name')];
        return preg_replace_callback(
            '/\{(\w+)\}/',
            static fn (array $match): string => (string) ($vars[$match[1]] ?? $match[0]),
            self::COPY[$lang][$key],
        );
    }

    public static function isLang(mixed $lang): bool
    {
        return in_array($lang, AchievementCatalog::LANGS, true);
    }

    public static function otherLang(string $lang): string
    {
        return $lang === 'id' ? 'en' : 'id';
    }

    /** "Déjà Vu!" becomes "deja-vu". */
    public static function slug(string $name): string
    {
        $ascii = strtr(mb_strtolower($name, 'UTF-8'), self::ACCENTS);
        $slug = trim((string) preg_replace('/[^a-z0-9]+/', '-', $ascii), '-');
        return $slug === '' ? 'achievement' : $slug;
    }

    /** Path under app.base_path: the hub ("id/tutorial/") or one tutorial ("id/tutorial/80069/slug"). */
    public static function path(string $lang, ?int $achievementId = null): string
    {
        $hub = "{$lang}/tutorial/";
        if ($achievementId === null) {
            return $hub;
        }
        $item = AchievementCatalog::item($achievementId, $lang);
        return $hub . $achievementId . '/' . self::slug((string) ($item['name'] ?? ''));
    }

    /**
     * hreflang => path for the language versions that have content, in data order, so Indonesian leads
     * and serves as x-default. A null id gives the hubs.
     *
     * @param list<string> $langs
     * @return array<string, string>
     */
    public static function alternates(?int $achievementId, array $langs): array
    {
        $paths = [];
        foreach (AchievementCatalog::LANGS as $lang) {
            if (in_array($lang, $langs, true)) {
                $paths[$lang] = self::path($lang, $achievementId);
            }
        }
        return $paths;
    }

    /**
     * Where the ID | EN toggle goes: the same page in each language, as a JSON attribute for tutorial-page.js.
     */
    public static function langUrlsJson(?int $achievementId): string
    {
        $basePath = (string) Config::get('app.base_path');
        $urls = [];
        foreach (AchievementCatalog::LANGS as $lang) {
            $urls[$lang] = $basePath . self::path($lang, $achievementId);
        }
        return json_encode($urls, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
    }

    /** Absolute URL for canonical links, hreflang, JSON-LD and the sitemap; empty while app.url is not set. */
    public static function absolute(string $path): string
    {
        $appUrl = (string) Config::get('app.url');
        return $appUrl === '' ? '' : $appUrl . $path;
    }

    /**
     * The achievement's description with {param0} filled. Stages that share one text show every target,
     * for example "30 / 150 / 300"; otherwise the first stage's text stands for the achievement.
     *
     * @param array<string, mixed> $item
     */
    public static function achievementDescription(array $item): string
    {
        $stages = array_map(static fn (int $n): array => $item["stage{$n}"], range(1, (int) $item['stages']));
        $sameText = count(array_unique(array_column($stages, 'description'))) === 1;
        $targets = $sameText
            ? implode(' / ', array_column($stages, 'progress'))
            : (string) $stages[0]['progress'];
        return str_replace('{param0}', $targets, (string) $stages[0]['description']);
    }

    /** @param array<string, mixed> $item */
    public static function rewardTotal(array $item): int
    {
        $total = 0;
        for ($n = 1; $n <= (int) $item['stages']; $n++) {
            $total += (int) ($item["stage{$n}"]['reward']['count'] ?? 0);
        }
        return $total;
    }

    /** 1.558 in Indonesian, 1,558 in English (DESIGN 8). */
    public static function formatNumber(int $value, string $lang): string
    {
        return $lang === 'id' ? number_format($value, 0, ',', '.') : number_format($value);
    }

    /** The first words of the tutorial text, or the achievement description when the text is empty. */
    public static function metaDescription(string $bodyHtml, string $fallback): string
    {
        $text = html_entity_decode(strip_tags(str_replace('<', ' <', $bodyHtml)), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $text = trim((string) preg_replace('/\s+/u', ' ', str_replace("\u{00A0}", ' ', $text)));
        if ($text === '') {
            return $fallback;
        }
        if (mb_strlen($text) <= self::DESCRIPTION_MAX) {
            return $text;
        }
        $cut = mb_substr($text, 0, self::DESCRIPTION_MAX - 3);
        $space = mb_strrpos($cut, ' ');
        return rtrim($space === false ? $cut : mb_substr($cut, 0, $space), ' ,.;:') . '...';
    }

    /**
     * Article and BreadcrumbList structured data for one tutorial. Empty while app.url is not set,
     * because both need absolute URLs.
     *
     * @param array<string, mixed> $tutorial TutorialService::getLive()
     * @param array<string, mixed> $item AchievementCatalog::item()
     * @return list<array<string, mixed>>
     */
    public static function jsonLd(array $tutorial, array $item, string $lang, string $title, string $description): array
    {
        $url = self::absolute(self::path($lang, (int) $tutorial['achievement_id']));
        if ($url === '') {
            return [];
        }
        $site = (string) Config::get('app.name');
        $first = $tutorial['first_published'];
        $video = $tutorial['content'][$lang]['video'] ?? null;
        $article = [
            '@context' => 'https://schema.org',
            '@type' => 'Article',
            'headline' => $title,
            'description' => $description,
            'inLanguage' => $lang,
            'mainEntityOfPage' => $url,
            'datePublished' => $first['published_at'] ?? $tutorial['published_at'],
            'dateModified' => $tutorial['published_at'],
            'author' => ['@type' => 'Person', 'name' => ($first['author'] ?? $tutorial['author'])['display_name']],
            'publisher' => ['@type' => 'Organization', 'name' => $site, 'url' => self::absolute('')],
        ];
        if ($video !== null) {
            $article['image'] = "https://i.ytimg.com/vi/{$video['video_id']}/hqdefault.jpg";
        }
        $crumbs = [
            [$site, self::absolute('')],
            [self::copy($lang, 'hubCrumb'), self::absolute(self::path($lang))],
            [(string) $item['name'], $url],
        ];
        $breadcrumb = [
            '@context' => 'https://schema.org',
            '@type' => 'BreadcrumbList',
            'itemListElement' => array_map(
                static fn (array $crumb, int $index): array => [
                    '@type' => 'ListItem',
                    'position' => $index + 1,
                    'name' => $crumb[0],
                    'item' => $crumb[1],
                ],
                $crumbs,
                array_keys($crumbs),
            ),
        ];
        return [$article, $breadcrumb];
    }
}
