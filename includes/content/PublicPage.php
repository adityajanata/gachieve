<?php

declare(strict_types=1);

/**
 * URLs, copy and search text of the public pages that search engines index: tutorials, categories and
 * the tracker's About section (PRD Decisions Log 68, 69, 72). No SQL: the pages get their data from TutorialService and AchievementCatalog.
 */
final class PublicPage
{
    private const DESCRIPTION_MAX = 155;

    /** Page numbers shown on each side of the current one; the first and last always show (DESIGN 3.13). */
    private const PAGE_WINDOW = 2;

    /** Latin letters with marks that appear in achievement and category names, mapped to plain ASCII for slugs. */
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
            'categoryTitle' => 'Daftar Achievement {name} Genshin Impact',
            'categoryIntro' => '{count} achievement di kategori {name} dengan total {primo} Primogem, lengkap dengan deskripsi, versi game, dan tutorial cara mendapatkannya.',
            'categoriesTitle' => 'Kategori Achievement Genshin Impact',
            'categoriesIntro' => 'Semua {count} kategori achievement Genshin Impact, dengan jumlah achievement dan total Primogem di setiap kategori.',
            'categoriesCrumb' => 'Kategori',
            'categoryNotFound' => 'Kategori ini tidak ditemukan. Mungkin alamatnya salah.',
            'achievementCount' => '{count} achievement',
            'hidden' => 'Tersembunyi',
            'readTutorial' => 'Baca tutorial',
            'page' => 'Halaman {page}',
            'aboutTitle' => 'Tentang {site}',
            'aboutIntro' => '{site} adalah achievement tracker Genshin Impact buatan penggemar. Anda dapat melacak {count} achievement Genshin Impact dari {groups} kategori, termasuk achievement tersembunyi, dan melihat berapa dari {primo} Primogem yang masih bisa Anda kumpulkan.',
            'aboutFeatures' => 'Tandai achievement satu per satu atau banyak sekaligus dengan Bulk Mark, lalu saring daftarnya berdasarkan status, versi game, tutorial, dan achievement tersembunyi. Tanpa akun, progres Anda tersimpan di browser ini. Masuk dengan Google untuk menyimpannya ke akun dan membukanya dari perangkat lain.',
            'aboutTutorials' => 'Bingung cara mendapatkan sebuah achievement? Baca tutorial yang ditulis dan ditinjau oleh kontributor {site}, lengkap dengan langkah dan video. Setiap kategori juga punya halaman sendiri berisi daftar achievement, versi game, dan total Primogem.',
            'aboutLangs' => '{site} gratis, tersedia dalam bahasa Indonesia dan Inggris, dengan tema terang dan gelap. Tidak perlu memasang aplikasi: cukup buka {site} di browser ponsel atau komputer Anda.',
            'aboutTopCategories' => 'Kategori dengan achievement terbanyak',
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
            'categoryTitle' => '{name} Achievements in Genshin Impact',
            'categoryIntro' => 'All {count} achievements in the {name} category, worth {primo} Primogems in total, with descriptions, game versions and guides on how to get them.',
            'categoriesTitle' => 'Genshin Impact Achievement Categories',
            'categoriesIntro' => 'All {count} Genshin Impact achievement categories, with the number of achievements and Primogems in each.',
            'categoriesCrumb' => 'Categories',
            'categoryNotFound' => 'This category was not found. The address may be wrong.',
            'achievementCount' => '{count} achievements',
            'hidden' => 'Hidden',
            'readTutorial' => 'Read the tutorial',
            'page' => 'Page {page}',
            'aboutTitle' => 'About {site}',
            'aboutIntro' => '{site} is a fan-made Genshin Impact achievement tracker. Track {count} Genshin Impact achievements across {groups} categories, hidden achievements included, and see how many of the {primo} Primogems you can still collect.',
            'aboutFeatures' => 'Mark achievements one at a time or many at once with Bulk Mark, then filter the list by status, game version, tutorial and hidden achievements. Without an account, your progress is saved in this browser. Sign in with Google to save it to an account and open it on other devices.',
            'aboutTutorials' => 'Not sure how to get an achievement? Read the guides written and reviewed by {site} contributors, with steps and videos. Every category also has its own page listing its achievements, game versions and total Primogems.',
            'aboutLangs' => '{site} is free, available in Indonesian and English, with light and dark themes. There is nothing to install: just open {site} in the browser on your phone or computer.',
            'aboutTopCategories' => 'Categories with the most achievements',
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

    /** A whole number from a query value (0 included: Wonders of the World is category 0), or null. */
    public static function idParam(mixed $value): ?int
    {
        return is_string($value) && ctype_digit($value) ? (int) $value : null;
    }

    /** "Déjà Vu!" becomes "deja-vu". */
    public static function slug(string $name): string
    {
        $ascii = strtr(mb_strtolower($name, 'UTF-8'), self::ACCENTS);
        $slug = trim((string) preg_replace('/[^a-z0-9]+/', '-', $ascii), '-');
        return $slug === '' ? 'achievement' : $slug;
    }

    /** Path under app.base_path: the hub ("id/tutorial/") or one tutorial ("id/tutorial/80069/slug"). */
    public static function tutorialPath(string $lang, ?int $achievementId = null): string
    {
        $hub = "{$lang}/tutorial/";
        if ($achievementId === null) {
            return $hub;
        }
        $item = AchievementCatalog::item($achievementId, $lang);
        return $hub . $achievementId . '/' . self::slug((string) ($item['name'] ?? ''));
    }

    /** Path under app.base_path: the index ("id/category/") or one category ("id/category/0/wonders-of-the-world"). */
    public static function categoryPath(string $lang, ?int $groupId = null): string
    {
        $index = "{$lang}/category/";
        if ($groupId === null) {
            return $index;
        }
        $group = AchievementCatalog::groups($lang)[$groupId] ?? null;
        return $index . $groupId . '/' . self::slug((string) ($group['name'] ?? ''));
    }

    /** The tracker opened on one category (DESIGN 4.1). */
    public static function trackerPath(int $groupId): string
    {
        return '?category=' . $groupId;
    }

    /**
     * Sends a missing or old slug (the name changed in the data) to the current address, keeping the page.
     * The rewrite passes the slug as ?slug=.
     */
    public static function redirectToCanonical(mixed $slug, string $canonicalPath, mixed $pageParam = null): void
    {
        if ($slug !== basename($canonicalPath)) {
            self::redirect($canonicalPath . self::pageQuery(self::idParam($pageParam) ?? 1));
        }
    }

    private static function redirect(string $path): never
    {
        header('Location: ' . Config::get('app.base_path') . $path, true, 301);
        exit;
    }

    /** "?page=3" for later pages; page 1 has no parameter, so it has one address. */
    public static function pageQuery(int $page): string
    {
        return $page > 1 ? "?page={$page}" : '';
    }

    /**
     * The page of a list split by public.per_page (Decisions Log 70). "?page=1" moves to the address without it;
     * null means a page that does not exist, which the caller answers with 404.
     *
     * @return array{page: int, last: int, offset: int, limit: int, path: string}|null
     */
    public static function paginate(int $total, mixed $pageParam, string $path): ?array
    {
        $limit = max(1, (int) Config::get('public.per_page'));
        $last = max(1, (int) ceil($total / $limit));
        $page = $pageParam === null ? 1 : self::idParam($pageParam);
        if ($pageParam !== null && $page === 1) {
            self::redirect($path);
        }
        if ($page === null || $page < 1 || $page > $last) {
            return null;
        }
        return ['page' => $page, 'last' => $last, 'offset' => ($page - 1) * $limit, 'limit' => $limit, 'path' => $path];
    }

    /**
     * The numbers to show: the first, the last, and PAGE_WINDOW on each side of the current page.
     * null marks a gap ("...").
     *
     * @return list<int|null>
     */
    public static function pageNumbers(int $page, int $last): array
    {
        $numbers = [];
        for ($n = 1; $n <= $last; $n++) {
            if ($n === 1 || $n === $last || abs($n - $page) <= self::PAGE_WINDOW) {
                if ($numbers !== [] && $n - (int) end($numbers) > 1) {
                    $numbers[] = null;
                }
                $numbers[] = $n;
            }
        }
        return $numbers;
    }

    /** "Halaman 2" after the title and description of later pages, so each page reads as its own. */
    public static function pageLabel(string $lang, int $page): string
    {
        return $page > 1 ? self::copy($lang, 'page', ['page' => $page]) : '';
    }

    /**
     * hreflang => path for the given languages, in data order, so Indonesian leads and serves as x-default.
     *
     * @param list<string> $langs
     * @param callable(string): string $pathFor
     * @return array<string, string>
     */
    public static function alternates(array $langs, callable $pathFor): array
    {
        $paths = [];
        foreach (AchievementCatalog::LANGS as $lang) {
            if (in_array($lang, $langs, true)) {
                $paths[$lang] = $pathFor($lang);
            }
        }
        return $paths;
    }

    /**
     * Where the ID | EN toggle goes: the same page in each language, as a JSON attribute for public-page.js.
     *
     * @param callable(string): string $pathFor
     */
    public static function langUrlsJson(callable $pathFor): string
    {
        $basePath = (string) Config::get('app.base_path');
        $urls = [];
        foreach (AchievementCatalog::LANGS as $lang) {
            $urls[$lang] = $basePath . $pathFor($lang);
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

    /** @param list<array<string, mixed>> $items */
    public static function rewardSum(array $items): int
    {
        return array_sum(array_map(self::rewardTotal(...), $items));
    }

    /** 1.558 in Indonesian, 1,558 in English (DESIGN 8). */
    public static function formatNumber(int $value, string $lang): string
    {
        return $lang === 'id' ? number_format($value, 0, ',', '.') : number_format($value);
    }

    /** The first words of the tutorial text, or the fallback when the text is empty. */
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
     * The visible trail above a page's h1: the site, then the page's hub or index (DESIGN 4.7).
     *
     * @return list<array{0: string, 1: string}> name, path under app.base_path
     */
    public static function crumbs(string $lang, string $hubCrumbKey, string $hubPath): array
    {
        return [[(string) Config::get('app.name'), ''], [self::copy($lang, $hubCrumbKey), $hubPath]];
    }

    /**
     * BreadcrumbList structured data for the trail plus the page itself. Null while app.url is not set,
     * because it needs absolute URLs.
     *
     * @param list<array{0: string, 1: string}> $crumbs Every step, the page itself last
     * @return array<string, mixed>|null
     */
    public static function breadcrumbJsonLd(array $crumbs): ?array
    {
        if (self::absolute('') === '') {
            return null;
        }
        $items = [];
        foreach ($crumbs as $index => [$name, $path]) {
            $items[] = ['@type' => 'ListItem', 'position' => $index + 1, 'name' => $name, 'item' => self::absolute($path)];
        }
        return ['@context' => 'https://schema.org', '@type' => 'BreadcrumbList', 'itemListElement' => $items];
    }

    /**
     * Article structured data for one tutorial. Null while app.url is not set.
     *
     * @param array<string, mixed> $tutorial TutorialService::getLive()
     * @return array<string, mixed>|null
     */
    public static function articleJsonLd(array $tutorial, string $lang, string $title, string $description): ?array
    {
        $url = self::absolute(self::tutorialPath($lang, (int) $tutorial['achievement_id']));
        if ($url === '') {
            return null;
        }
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
            'publisher' => ['@type' => 'Organization', 'name' => (string) Config::get('app.name'), 'url' => self::absolute('')],
        ];
        if ($video !== null) {
            $article['image'] = "https://i.ytimg.com/vi/{$video['video_id']}/hqdefault.jpg";
        }
        return $article;
    }
}
