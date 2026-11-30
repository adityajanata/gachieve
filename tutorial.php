<?php

declare(strict_types=1);

// One public tutorial, served as /{lang}/tutorial/{achievement id}/{slug} through .htaccess (PRD Decisions Log 68).
require __DIR__ . '/includes/bootstrap.php';

$siteName = (string) Config::get('app.name');
$basePath = (string) Config::get('app.base_path');
$escape = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES, 'UTF-8');

$lang = $_GET['lang'] ?? null;
$idParam = $_GET['id'] ?? '';
$achievementId = is_string($idParam) && ctype_digit($idParam) ? (int) $idParam : 0;
$item = TutorialPage::isLang($lang) ? AchievementCatalog::item($achievementId, $lang) : null;
$tutorial = $item === null ? null : TutorialService::getLive($achievementId);
$lang = TutorialPage::isLang($lang) ? $lang : 'id';

if ($tutorial === null) {
    http_response_code(404);
    $pageTitle = TutorialPage::copy($lang, 'hubCrumb') . ' | ' . $siteName;
    $pageNoindex = true;
    $langUrlsJson = TutorialPage::langUrlsJson(null);
} else {
    // A missing or old slug (the achievement was renamed in the data) moves to the current address.
    $canonical = TutorialPage::path($lang, $achievementId);
    if (($_GET['slug'] ?? '') !== basename($canonical)) {
        header('Location: ' . $basePath . $canonical, true, 301);
        exit;
    }

    $own = $tutorial['content'][$lang];
    $other = $tutorial['content'][TutorialPage::otherLang($lang)];
    $title = TutorialPage::copy($lang, 'title', ['name' => (string) $item['name']]);
    $achievementText = TutorialPage::achievementDescription($item);
    $video = $own['video'] ?? $other['video'] ?? null;
    $body = $own['body_html'] ?? '';
    $first = $tutorial['first_published'];
    $credits = $first === null
        ? [['publishedBy', $tutorial['author'], $tutorial['published_at']]]
        : [['publishedBy', $first['author'], $first['published_at']], ['editedBy', $tutorial['author'], $tutorial['published_at']]];

    $pageTitle = $title . ' | ' . $siteName;
    $pageDescription = TutorialPage::metaDescription($body, $achievementText);
    $pageCanonical = $canonical;
    $pageOgType = 'article';
    // A language with no text or video of its own only shows the "not available" note, so it stays out of search.
    $pageNoindex = $own === null;
    $langsWithContent = array_keys(array_filter($tutorial['content']));
    $pageAlternates = $pageNoindex ? [] : TutorialPage::alternates($achievementId, $langsWithContent);
    $pageJsonLd = $pageNoindex ? [] : TutorialPage::jsonLd($tutorial, $item, $lang, $title, $pageDescription);
    $langUrlsJson = TutorialPage::langUrlsJson($achievementId);
}

$pageLang = $lang;
$trackerTools = false;

require __DIR__ . '/includes/views/head.php';
?>
<body data-lang-urls="<?= $escape($langUrlsJson) ?>">
<div id="ui-app-root" class="ui-page">
    <?php require __DIR__ . '/includes/views/header.php'; ?>

    <main class="ui-content">
        <?php if ($tutorial === null): ?>
        <div class="ui-doc ui-empty">
            <i class="ph ph-book-open" aria-hidden="true"></i>
            <p><?= $escape(TutorialPage::copy($lang, 'notFound')) ?></p>
            <a class="ui-btn ui-btn-secondary" href="<?= $escape(TutorialPage::path($lang)) ?>">All Tutorials</a>
        </div>
        <?php else: ?>
        <article class="ui-doc trk-tut">
            <nav class="trk-tut-crumbs" aria-label="Breadcrumb">
                <a href="./"><?= $escape($siteName) ?></a>
                <i class="ph ph-caret-right" aria-hidden="true"></i>
                <a href="<?= $escape(TutorialPage::path($lang)) ?>"><?= $escape(TutorialPage::copy($lang, 'hubCrumb')) ?></a>
            </nav>
            <h1><?= $escape($title) ?></h1>
            <p class="trk-tut-meta">
                <span class="ui-meta-chip"><?= $escape((string) $item['achievementGroupName']) ?></span>
                <span class="ui-meta-chip">v<?= $escape((string) $item['version']) ?></span>
                <span class="trk-tut-reward">
                    <img class="ui-primogem" src="assets/img/primogem.png" alt="" width="58" height="58" aria-hidden="true">
                    <?= $escape(TutorialPage::formatNumber(TutorialPage::rewardTotal($item), $lang)) ?>
                </span>
            </p>
            <p class="trk-tut-desc"><?= $escape($achievementText) ?></p>

            <div class="ui-credit">
                <?php foreach ($credits as [$labelKey, $author, $publishedAt]): ?>
                <div class="ui-credit-person">
                    <span class="ui-avatar ui-avatar-40">
                        <span class="ui-avatar-letter" aria-hidden="true"><?= $escape(mb_strtoupper(mb_substr($author['display_name'], 0, 1))) ?></span>
                        <?php if ($author['avatar_url'] !== null): ?>
                        <img src="<?= $escape($author['avatar_url']) ?>" alt="" width="40" height="40" referrerpolicy="no-referrer">
                        <?php endif; ?>
                    </span>
                    <div class="ui-credit-text">
                        <p class="ui-credit-label"><?= $escape(TutorialPage::copy($lang, $labelKey)) ?></p>
                        <p class="ui-credit-name">
                            <span><?= $escape($author['display_name']) ?></span>
                            <?php if ($author['top_badge_title'] !== null): ?>
                            <span class="ui-meta-chip"><?= $escape($author['top_badge_title']) ?></span>
                            <?php endif; ?>
                        </p>
                        <p class="ui-credit-date">
                            <?php // tutorial-page.js rewrites the UTC time in the reader's local time (DESIGN 8). ?>
                            <time datetime="<?= $escape($publishedAt) ?>" data-local-time><?= $escape(str_replace('T', ' ', substr($publishedAt, 0, 16)) . ' UTC') ?></time>
                        </p>
                    </div>
                </div>
                <?php endforeach; ?>
            </div>

            <div class="ui-tutorial">
                <?php if (($own['video'] ?? null) === null && ($other['video'] ?? null) !== null): ?>
                <p class="ui-note"><?= $escape(TutorialPage::copy($lang, 'videoInOther')) ?></p>
                <?php endif; ?>
                <?php if ($video !== null): ?>
                <?php // Same click-to-load facade as the modal; core/tutorial-view.js wires the click. ?>
                <div class="ui-video">
                    <button type="button" class="ui-video-play" aria-label="Play video" data-embed-url="<?= $escape($video['embed_url']) ?>">
                        <img src="https://i.ytimg.com/vi/<?= $escape($video['video_id']) ?>/hqdefault.jpg" alt="" loading="lazy" width="480" height="360">
                        <span class="ui-video-icon"><i class="ph-fill ph-play" aria-hidden="true"></i></span>
                    </button>
                </div>
                <?php endif; ?>
                <?php if ($body !== ''): ?>
                <?php // Sanitized on save and again by TutorialService::content() on the way out. ?>
                <div class="ui-prose"><?= $body ?></div>
                <?php else: ?>
                <p class="ui-note"><?= $escape(TutorialPage::copy($lang, 'missingLang')) ?></p>
                <?php endif; ?>
            </div>

            <a class="ui-btn ui-btn-secondary trk-tut-tracker" href="./">
                <i class="ph ph-list-checks" aria-hidden="true"></i>
                <span>Open Tracker</span>
            </a>
        </article>
        <?php endif; ?>
    </main>

    <?php require __DIR__ . '/includes/views/footer.php'; ?>
</div>
<script type="module" src="assets/js/tracker/tutorial-page.js"></script>
</body>
</html>
