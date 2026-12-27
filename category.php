<?php

declare(strict_types=1);

// Every achievement of one category, served as /{lang}/category/{group id}/{slug} through .htaccess (PRD Decisions Log 69).
require __DIR__ . '/includes/bootstrap.php';

$siteName = (string) Config::get('app.name');
$escape = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES, 'UTF-8');

$lang = $_GET['lang'] ?? null;
$groupId = PublicPage::idParam($_GET['id'] ?? null);
$group = PublicPage::isLang($lang) && $groupId !== null ? AchievementCatalog::groups($lang)[$groupId] ?? null : null;
$lang = PublicPage::isLang($lang) ? $lang : 'id';
$pageLang = $lang;
$pageScript = 'public-page';

if ($group === null) {
    $notFoundKind = 'category';
    require __DIR__ . '/includes/views/public-not-found.php';
}

$canonical = PublicPage::categoryPath($lang, $groupId);
PublicPage::redirectToCanonical($_GET['slug'] ?? null, $canonical, $_GET['page'] ?? null);
// Wonders of the World holds 980 achievements, so a category shows one page of them (Decisions Log 70).
$pager = PublicPage::paginate(count($group['items']), $_GET['page'] ?? null, $canonical);
if ($pager === null) {
    $notFoundKind = 'category';
    require __DIR__ . '/includes/views/public-not-found.php';
}
$pageLabel = PublicPage::pageLabel($lang, $pager['page']);

$tutorials = TutorialService::livePages();
$title = PublicPage::copy($lang, 'categoryTitle', ['name' => $group['name']]);
$crumbs = PublicPage::crumbs($lang, 'categoriesCrumb', PublicPage::categoryPath($lang));
$pathFor = static fn (string $l): string => PublicPage::categoryPath($l, $groupId) . PublicPage::pageQuery($pager['page']);
$intro = PublicPage::copy($lang, 'categoryIntro', [
    'name' => $group['name'],
    'count' => PublicPage::formatNumber(PublicPage::achievementCount($group['items']), $lang),
    'primo' => PublicPage::formatNumber(PublicPage::rewardSum($group['items']), $lang),
]);

$pageTitle = $title . ($pageLabel !== '' ? " ({$pageLabel})" : '') . ' | ' . $siteName;
$pageDescription = $intro . ($pageLabel !== '' ? " {$pageLabel}." : '');
$pageCanonical = $pathFor($lang);
$pageAlternates = PublicPage::alternates(AchievementCatalog::LANGS, $pathFor);
$pageJsonLd = array_values(array_filter([PublicPage::breadcrumbJsonLd([...$crumbs, [$group['name'], $canonical]])]));
$langUrlsJson = PublicPage::langUrlsJson($pathFor);

require __DIR__ . '/includes/views/public-open.php';
?>
        <article class="ui-doc trk-pub">
            <?php require __DIR__ . '/includes/views/public-crumbs.php'; ?>
            <h1><?= $escape($title) ?></h1>
            <p class="trk-pub-desc"><?= $escape($intro) ?></p>

            <ul class="trk-pub-achievements">
                <?php foreach (array_slice($group['items'], $pager['offset'], $pager['limit']) as $item): ?>
                <?php $achievementId = (int) $item['id'][0]; ?>
                <li class="trk-pub-achievement">
                    <h2><?= $escape((string) $item['name']) ?></h2>
                    <p class="trk-pub-desc"><?= $escape(PublicPage::achievementDescription($item)) ?></p>
                    <p class="trk-pub-meta">
                        <span class="ui-meta-chip">v<?= $escape((string) $item['version']) ?></span>
                        <?php if (($item['isHidden'] ?? false) === true): ?>
                        <span class="ui-meta-chip"><?= $escape(PublicPage::copy($lang, 'hidden')) ?></span>
                        <?php endif; ?>
                        <span class="trk-pub-reward">
                            <img class="ui-primogem" src="assets/img/primogem.webp" alt="" width="58" height="58" aria-hidden="true">
                            <?= $escape(PublicPage::formatNumber(PublicPage::rewardTotal($item), $lang)) ?>
                        </span>
                        <?php if (isset($tutorials[$achievementId])): ?>
                        <a class="trk-pub-tutorial-link" href="<?= $escape(PublicPage::tutorialPath($lang, $achievementId)) ?>">
                            <i class="ph-fill ph-book-open" aria-hidden="true"></i>
                            <span><?= $escape(PublicPage::copy($lang, 'readTutorial')) ?></span>
                        </a>
                        <?php endif; ?>
                    </p>
                </li>
                <?php endforeach; ?>
            </ul>
            <?php require __DIR__ . '/includes/views/public-pagination.php'; ?>

            <a class="ui-btn ui-btn-secondary trk-pub-tracker" href="<?= $escape(PublicPage::trackerPath($groupId)) ?>">
                <i class="ph ph-list-checks" aria-hidden="true"></i>
                <span>Open Tracker</span>
            </a>
        </article>
<?php require __DIR__ . '/includes/views/public-close.php'; ?>
