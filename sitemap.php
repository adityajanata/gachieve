<?php

declare(strict_types=1);

// Served as /sitemap.xml through .htaccess. Public pages: the tracker, the privacy policy,
// the tutorial hubs, every tutorial page in each language it has content in (PRD Decisions Log 68),
// and the category index and pages in both languages (PRD Decisions Log 69).
require __DIR__ . '/includes/bootstrap.php';

$appUrl = (string) Config::get('app.url');
if ($appUrl === '') {
    http_response_code(404);
    exit;
}

$xml = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES | ENT_XML1, 'UTF-8');
$day = static fn (string $iso): string => substr($iso, 0, 10);

// The tracker changes when the achievement data is refreshed.
$dataModified = gmdate('Y-m-d', max(
    (int) filemtime(__DIR__ . '/data/achievements.id.json'),
    (int) filemtime(__DIR__ . '/data/achievements.en.json'),
));

/** @var list<array{path: string, lastmod: string, alternates: array<string, string>}> $urls */
$urls = [
    ['path' => '', 'lastmod' => $dataModified, 'alternates' => []],
    ['path' => 'privacy.php', 'lastmod' => gmdate('Y-m-d', (int) filemtime(__DIR__ . '/privacy.php')), 'alternates' => []],
];

/** One entry per language version, each naming all the versions as alternates. */
$addVersions = static function (array $langs, callable $pathFor, string $lastmod) use (&$urls): void {
    $alternates = PublicPage::alternates($langs, $pathFor);
    foreach ($alternates as $path) {
        $urls[] = ['path' => $path, 'lastmod' => $lastmod, 'alternates' => $alternates];
    }
};

$pages = TutorialService::livePages();
$hubModified = $pages === [] ? $dataModified : $day(max(array_column($pages, 'published_at')));
$addVersions(AchievementCatalog::LANGS, static fn (string $l): string => PublicPage::tutorialPath($l), $hubModified);
foreach ($pages as $achievementId => $page) {
    $addVersions($page['langs'], static fn (string $l): string => PublicPage::tutorialPath($l, $achievementId), $day($page['published_at']));
}

// Category pages show the data and which achievements have a tutorial.
$categoryModified = max($dataModified, $hubModified);
$addVersions(AchievementCatalog::LANGS, static fn (string $l): string => PublicPage::categoryPath($l), $categoryModified);
foreach (array_keys(AchievementCatalog::groups('id')) as $groupId) {
    $addVersions(AchievementCatalog::LANGS, static fn (string $l): string => PublicPage::categoryPath($l, $groupId), $categoryModified);
}

header('Content-Type: application/xml; charset=utf-8');

echo '<?xml version="1.0" encoding="UTF-8"?>', "\n";
?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
<?php foreach ($urls as $url): ?>
    <url>
        <loc><?= $xml($appUrl . $url['path']) ?></loc>
        <lastmod><?= $url['lastmod'] ?></lastmod>
<?php foreach ($url['alternates'] as $hreflang => $path): ?>
        <xhtml:link rel="alternate" hreflang="<?= $hreflang ?>" href="<?= $xml($appUrl . $path) ?>"/>
<?php endforeach; ?>
<?php if ($url['alternates'] !== []): ?>
        <xhtml:link rel="alternate" hreflang="x-default" href="<?= $xml($appUrl . reset($url['alternates'])) ?>"/>
<?php endif; ?>
    </url>
<?php endforeach; ?>
</urlset>
