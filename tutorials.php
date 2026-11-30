<?php

declare(strict_types=1);

// Every published tutorial by category, served as /{lang}/tutorial/ through .htaccess (PRD Decisions Log 68).
// The hub gives search engines and readers a plain link to each tutorial page.
require __DIR__ . '/includes/bootstrap.php';

$escape = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES, 'UTF-8');

$lang = $_GET['lang'] ?? null;
if (!TutorialPage::isLang($lang)) {
    header('Location: ' . Config::get('app.base_path') . TutorialPage::path('id'), true, 301);
    exit;
}

// Categories and achievements in data order, as in the tracker.
$pages = TutorialService::livePages();
$groups = [];
foreach (AchievementCatalog::items($lang) as $item) {
    $achievementId = (int) $item['id'][0];
    if (isset($pages[$achievementId])) {
        $groups[$item['achievementGroupId']] ??= ['name' => (string) $item['achievementGroupName'], 'items' => []];
        $groups[$item['achievementGroupId']]['items'][] = [
            'name' => (string) $item['name'],
            'path' => TutorialPage::path($lang, $achievementId),
        ];
    }
}

$title = TutorialPage::copy($lang, 'hubTitle');
$pageTitle = $title . ' | ' . Config::get('app.name');
$pageDescription = TutorialPage::copy($lang, 'hubIntro');
$pageCanonical = TutorialPage::path($lang);
$pageAlternates = TutorialPage::alternates(null, AchievementCatalog::LANGS);
$pageLang = $lang;
$trackerTools = false;

require __DIR__ . '/includes/views/head.php';
?>
<body data-lang-urls="<?= $escape(TutorialPage::langUrlsJson(null)) ?>">
<div id="ui-app-root" class="ui-page">
    <?php require __DIR__ . '/includes/views/header.php'; ?>

    <main class="ui-content">
        <article class="ui-doc trk-tut">
            <h1><?= $escape($title) ?></h1>
            <p class="trk-tut-desc"><?= $escape($pageDescription) ?></p>
            <?php if ($groups === []): ?>
            <div class="ui-empty">
                <i class="ph ph-book-open" aria-hidden="true"></i>
                <p><?= $escape(TutorialPage::copy($lang, 'hubEmpty')) ?></p>
            </div>
            <?php endif; ?>
            <?php foreach ($groups as $group): ?>
            <section class="trk-tut-group">
                <h2><?= $escape($group['name']) ?> <span class="ui-meta-chip"><?= count($group['items']) ?></span></h2>
                <ul>
                    <?php foreach ($group['items'] as $link): ?>
                    <li><a href="<?= $escape($link['path']) ?>"><?= $escape($link['name']) ?></a></li>
                    <?php endforeach; ?>
                </ul>
            </section>
            <?php endforeach; ?>
        </article>
    </main>

    <?php require __DIR__ . '/includes/views/footer.php'; ?>
</div>
<script type="module" src="assets/js/tracker/tutorial-page.js"></script>
</body>
</html>
