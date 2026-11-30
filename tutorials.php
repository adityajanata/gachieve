<?php

declare(strict_types=1);

// Every published tutorial by category, served as /{lang}/tutorial/ through .htaccess (PRD Decisions Log 68).
// The hub gives search engines and readers a plain link to each tutorial page.
require __DIR__ . '/includes/bootstrap.php';

$escape = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES, 'UTF-8');

$lang = $_GET['lang'] ?? null;
if (!PublicPage::isLang($lang)) {
    header('Location: ' . Config::get('app.base_path') . PublicPage::tutorialPath('id'), true, 301);
    exit;
}

$siteName = (string) Config::get('app.name');
$pageLang = $lang;
$pageScript = 'public-page';

// Achievements with a live tutorial in the tracker's order, each with its category, then one page of them
// (Decisions Log 70). A category that runs over a page break shows its heading again on the next page.
$pages = TutorialService::livePages();
$rows = [];
$groupCounts = [];
foreach (AchievementCatalog::groups($lang) as $groupId => $group) {
    foreach ($group['items'] as $item) {
        if (isset($pages[$item['id'][0]])) {
            $rows[] = ['groupId' => $groupId, 'groupName' => $group['name'], 'item' => $item];
            $groupCounts[$groupId] = ($groupCounts[$groupId] ?? 0) + 1;
        }
    }
}
$pager = PublicPage::paginate(count($rows), $_GET['page'] ?? null, PublicPage::tutorialPath($lang));
if ($pager === null) {
    $notFoundKind = 'tutorial';
    require __DIR__ . '/includes/views/public-not-found.php';
}
$groups = [];
foreach (array_slice($rows, $pager['offset'], $pager['limit']) as $row) {
    $groups[$row['groupId']] ??= ['name' => $row['groupName'], 'items' => []];
    $groups[$row['groupId']]['items'][] = $row['item'];
}

$title = PublicPage::copy($lang, 'hubTitle');
$pageLabel = PublicPage::pageLabel($lang, $pager['page']);
$pathFor = static fn (string $l): string => PublicPage::tutorialPath($l) . PublicPage::pageQuery($pager['page']);
$pageTitle = $title . ($pageLabel !== '' ? " ({$pageLabel})" : '') . ' | ' . $siteName;
$pageDescription = PublicPage::copy($lang, 'hubIntro') . ($pageLabel !== '' ? " {$pageLabel}." : '');
$pageCanonical = $pathFor($lang);
$pageAlternates = PublicPage::alternates(AchievementCatalog::LANGS, $pathFor);
$langUrlsJson = PublicPage::langUrlsJson($pathFor);

require __DIR__ . '/includes/views/public-open.php';
?>
        <article class="ui-doc trk-pub">
            <h1><?= $escape($title) ?></h1>
            <p class="trk-pub-desc"><?= $escape(PublicPage::copy($lang, 'hubIntro')) ?></p>
            <?php if ($groups === []): ?>
            <div class="ui-empty">
                <i class="ph ph-book-open" aria-hidden="true"></i>
                <p><?= $escape(PublicPage::copy($lang, 'hubEmpty')) ?></p>
            </div>
            <?php endif; ?>
            <?php foreach ($groups as $groupId => $group): ?>
            <section class="trk-pub-group">
                <h2>
                    <a href="<?= $escape(PublicPage::categoryPath($lang, $groupId)) ?>"><?= $escape($group['name']) ?></a>
                    <span class="ui-meta-chip"><?= $groupCounts[$groupId] ?></span>
                </h2>
                <ul class="trk-pub-links">
                    <?php foreach ($group['items'] as $item): ?>
                    <li><a href="<?= $escape(PublicPage::tutorialPath($lang, (int) $item['id'][0])) ?>"><?= $escape((string) $item['name']) ?></a></li>
                    <?php endforeach; ?>
                </ul>
            </section>
            <?php endforeach; ?>
            <?php require __DIR__ . '/includes/views/public-pagination.php'; ?>
        </article>
<?php require __DIR__ . '/includes/views/public-close.php'; ?>
