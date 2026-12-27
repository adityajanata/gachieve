<?php

declare(strict_types=1);

// Every achievement category, served as /{lang}/category/ through .htaccess (PRD Decisions Log 69).
// Linked from the footer of every page, so search engines reach each category page from the tracker.
require __DIR__ . '/includes/bootstrap.php';

$escape = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES, 'UTF-8');

$lang = $_GET['lang'] ?? null;
if (!PublicPage::isLang($lang)) {
    header('Location: ' . Config::get('app.base_path') . PublicPage::categoryPath('id'), true, 301);
    exit;
}

$groups = AchievementCatalog::groups($lang);
$title = PublicPage::copy($lang, 'categoriesTitle');
$pathFor = static fn (string $l): string => PublicPage::categoryPath($l);
$pageTitle = $title . ' | ' . Config::get('app.name');
$pageDescription = PublicPage::copy($lang, 'categoriesIntro', ['count' => count($groups)]);
$pageCanonical = PublicPage::categoryPath($lang);
$pageAlternates = PublicPage::alternates(AchievementCatalog::LANGS, $pathFor);
$pageLang = $lang;
$pageScript = 'public-page';
$langUrlsJson = PublicPage::langUrlsJson($pathFor);

require __DIR__ . '/includes/views/public-open.php';
?>
        <article class="ui-doc trk-pub">
            <h1><?= $escape($title) ?></h1>
            <p class="trk-pub-desc"><?= $escape($pageDescription) ?></p>
            <ul class="trk-pub-links">
                <?php foreach ($groups as $groupId => $group): ?>
                <li>
                    <a href="<?= $escape(PublicPage::categoryPath($lang, $groupId)) ?>">
                        <span><?= $escape($group['name']) ?></span>
                        <span class="trk-pub-link-meta">
                            <?= $escape(PublicPage::copy($lang, 'achievementCount', ['count' => PublicPage::formatNumber(PublicPage::achievementCount($group['items']), $lang)])) ?>
                            <img class="ui-primogem" src="assets/img/primogem.webp" alt="" width="58" height="58" aria-hidden="true">
                            <?= $escape(PublicPage::formatNumber(PublicPage::rewardSum($group['items']), $lang)) ?>
                        </span>
                    </a>
                </li>
                <?php endforeach; ?>
            </ul>
        </article>
<?php require __DIR__ . '/includes/views/public-close.php'; ?>
