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

// Categories and achievements in the tracker's order, keeping only those with a live tutorial.
$pages = TutorialService::livePages();
$groups = [];
foreach (AchievementCatalog::groups($lang) as $groupId => $group) {
    $items = array_values(array_filter($group['items'], static fn (array $item): bool => isset($pages[$item['id'][0]])));
    if ($items !== []) {
        $groups[$groupId] = ['name' => $group['name'], 'items' => $items];
    }
}

$title = PublicPage::copy($lang, 'hubTitle');
$pathFor = static fn (string $l): string => PublicPage::tutorialPath($l);
$pageTitle = $title . ' | ' . Config::get('app.name');
$pageDescription = PublicPage::copy($lang, 'hubIntro');
$pageCanonical = PublicPage::tutorialPath($lang);
$pageAlternates = PublicPage::alternates(AchievementCatalog::LANGS, $pathFor);
$pageLang = $lang;
$pageScript = 'public-page';
$langUrlsJson = PublicPage::langUrlsJson($pathFor);

require __DIR__ . '/includes/views/public-open.php';
?>
        <article class="ui-doc trk-pub">
            <h1><?= $escape($title) ?></h1>
            <p class="trk-pub-desc"><?= $escape($pageDescription) ?></p>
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
                    <span class="ui-meta-chip"><?= count($group['items']) ?></span>
                </h2>
                <ul class="trk-pub-links">
                    <?php foreach ($group['items'] as $item): ?>
                    <li><a href="<?= $escape(PublicPage::tutorialPath($lang, (int) $item['id'][0])) ?>"><?= $escape((string) $item['name']) ?></a></li>
                    <?php endforeach; ?>
                </ul>
            </section>
            <?php endforeach; ?>
        </article>
<?php require __DIR__ . '/includes/views/public-close.php'; ?>
