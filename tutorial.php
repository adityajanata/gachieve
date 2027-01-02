<?php

declare(strict_types=1);

// One public tutorial, served as /{lang}/tutorial/{achievement id}/{slug} through .htaccess (PRD Decisions Log 68).
require __DIR__ . '/includes/bootstrap.php';

$siteName = (string) Config::get('app.name');
$escape = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES, 'UTF-8');

$lang = $_GET['lang'] ?? null;
$achievementId = PublicPage::idParam($_GET['id'] ?? null);
$item = PublicPage::isLang($lang) && $achievementId !== null ? AchievementCatalog::item($achievementId, $lang) : null;
$tutorial = $item === null ? null : TutorialService::getLive($achievementId);
$lang = PublicPage::isLang($lang) ? $lang : 'id';
$pageLang = $lang;
$pageScript = 'public-page';

if ($tutorial === null) {
    $notFoundKind = 'tutorial';
    require __DIR__ . '/includes/views/public-not-found.php';
}

$canonical = PublicPage::tutorialPath($lang, $achievementId);
PublicPage::redirectToCanonical($_GET['slug'] ?? null, $canonical);

$groupId = (int) $item['achievementGroupId'];
$own = $tutorial['content'][$lang];
$other = $tutorial['content'][PublicPage::otherLang($lang)];
$title = PublicPage::copy($lang, 'title', ['name' => (string) $item['name']]);
$achievementText = PublicPage::achievementDescription($item);
$video = $own['video'] ?? $other['video'] ?? null;
$body = $own['body_html'] ?? '';
$first = $tutorial['first_published'];
$credits = $first === null
    ? [['publishedBy', $tutorial['author'], $tutorial['published_at']]]
    : [['publishedBy', $first['author'], $first['published_at']], ['editedBy', $tutorial['author'], $tutorial['published_at']]];
$crumbs = PublicPage::crumbs($lang, 'hubCrumb', PublicPage::tutorialPath($lang));

$pageTitle = $title . ' | ' . $siteName;
$pageDescription = PublicPage::metaDescription($body, $achievementText);
$pageCanonical = $canonical;
$pageOgType = 'article';
// A language with no text or video of its own only shows the "not available" note, so it stays out of search.
$pageNoindex = $own === null;
$pathFor = static fn (string $l): string => PublicPage::tutorialPath($l, $achievementId);
$pageAlternates = $pageNoindex ? [] : PublicPage::alternates(array_keys(array_filter($tutorial['content'])), $pathFor);
$pageJsonLd = $pageNoindex ? [] : array_values(array_filter([
    PublicPage::articleJsonLd($tutorial, $lang, $title, $pageDescription),
    PublicPage::breadcrumbJsonLd([...$crumbs, [(string) $item['name'], $canonical]]),
]));
$langUrlsJson = PublicPage::langUrlsJson($pathFor);

require __DIR__ . '/includes/views/public-open.php';
?>
        <article class="ui-doc trk-pub" data-tutorial-id="<?= $achievementId ?>">
            <?php require __DIR__ . '/includes/views/public-crumbs.php'; ?>
            <h1><?= $escape($title) ?></h1>
            <p class="trk-pub-meta">
                <a class="ui-meta-chip trk-pub-chip-link" href="<?= $escape(PublicPage::categoryPath($lang, $groupId)) ?>"><?= $escape((string) $item['achievementGroupName']) ?></a>
                <span class="ui-meta-chip">v<?= $escape((string) $item['version']) ?></span>
                <span class="trk-pub-reward">
                    <img class="ui-primogem" src="assets/img/primogem.webp" alt="" width="58" height="58" aria-hidden="true">
                    <?= $escape(PublicPage::formatNumber(PublicPage::rewardTotal($item), $lang)) ?>
                </span>
            </p>
            <p class="trk-pub-desc"><?= $escape($achievementText) ?></p>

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
                        <p class="ui-credit-label"><?= $escape(PublicPage::copy($lang, $labelKey)) ?></p>
                        <p class="ui-credit-name">
                            <span><?= $escape($author['display_name']) ?></span>
                            <?php if ($author['top_badge'] !== null): ?>
                            <?php // Same markup as core/badge.js. ?>
                            <span class="ui-badge ui-badge-small ui-badge-<?= $escape($author['top_badge']['text_tone']) ?>" style="--badge-bg: <?= $escape(BadgeStyle::background($author['top_badge'])) ?>">
                                <i class="ph-badge ph-<?= $escape($author['top_badge']['icon']) ?>" aria-hidden="true"></i>
                                <span><?= $escape($author['top_badge']['title']) ?></span>
                            </span>
                            <?php elseif ($author['top_badge_title'] !== null): ?>
                            <span class="ui-meta-chip"><?= $escape($author['top_badge_title']) ?></span>
                            <?php endif; ?>
                        </p>
                        <p class="ui-credit-date">
                            <?php // public-page.js rewrites the UTC time in the reader's local time (DESIGN 8). ?>
                            <time datetime="<?= $escape($publishedAt) ?>" data-local-time><?= $escape(str_replace('T', ' ', substr($publishedAt, 0, 16)) . ' UTC') ?></time>
                        </p>
                    </div>
                </div>
                <?php endforeach; ?>
            </div>

            <div class="ui-tutorial">
                <?php if (($own['video'] ?? null) === null && ($other['video'] ?? null) !== null): ?>
                <p class="ui-note"><?= $escape(PublicPage::copy($lang, 'videoInOther')) ?></p>
                <?php endif; ?>
                <?php if ($video !== null): ?>
                <?php // Same click-to-load facade as the modal; core/tutorial-view.js wires the click. ?>
                <figure class="ui-video-figure">
                    <div class="ui-video">
                        <button type="button" class="ui-video-play" aria-label="Play video" data-embed-url="<?= $escape($video['embed_url']) ?>">
                            <img src="https://i.ytimg.com/vi/<?= $escape($video['video_id']) ?>/hqdefault.jpg" alt="" loading="lazy" width="480" height="360">
                            <span class="ui-video-icon"><i class="ph-fill ph-play" aria-hidden="true"></i></span>
                        </button>
                    </div>
                    <?php if ($video['channel'] !== null): ?>
                    <figcaption class="ui-video-credit">
                        <span><?= $escape(PublicPage::copy($lang, 'videoBy')) ?></span>
                        <a href="<?= $escape($video['channel']['url']) ?>" target="_blank" rel="noopener noreferrer"><?= $escape($video['channel']['name']) ?></a>
                    </figcaption>
                    <?php endif; ?>
                </figure>
                <?php endif; ?>
                <?php if ($body !== ''): ?>
                <?php // Sanitized on save and again by TutorialService::content() on the way out. ?>
                <div class="ui-prose"><?= $body ?></div>
                <?php else: ?>
                <p class="ui-note"><?= $escape(PublicPage::copy($lang, 'missingLang')) ?></p>
                <?php endif; ?>
            </div>

            <a class="ui-btn ui-btn-secondary trk-pub-tracker" href="<?= $escape(PublicPage::trackerPath($groupId)) ?>">
                <i class="ph ph-list-checks" aria-hidden="true"></i>
                <span>Open Tracker</span>
            </a>
        </article>
<?php require __DIR__ . '/includes/views/public-close.php'; ?>
