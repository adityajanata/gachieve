<?php

declare(strict_types=1);

/**
 * The tracker's About section (PRD Decisions Log 72, DESIGN 4.1): text and links rendered on the server,
 * so search engines read more than the app shell. Indonesian is in the page; English waits in a template
 * that assets/js/tracker/about.js swaps in when the reader picks EN.
 */
$aboutTop = 10;

$escape = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES, 'UTF-8');

$aboutBody = static function (string $lang) use ($escape, $aboutTop): string {
    $groups = AchievementCatalog::groups($lang);
    $items = array_merge(...array_column($groups, 'items'));
    $vars = [
        'count' => PublicPage::formatNumber(count($items), $lang),
        'groups' => (string) count($groups),
        'primo' => PublicPage::formatNumber(PublicPage::rewardSum($items), $lang),
    ];
    uasort($groups, static fn (array $a, array $b): int => count($b['items']) <=> count($a['items']));

    $html = '<h2>' . $escape(PublicPage::copy($lang, 'aboutTitle')) . '</h2>';
    foreach (['aboutIntro', 'aboutFeatures', 'aboutTutorials', 'aboutLangs'] as $key) {
        $html .= '<p>' . $escape(PublicPage::copy($lang, $key, $vars)) . '</p>';
    }
    $html .= '<h3>' . $escape(PublicPage::copy($lang, 'aboutTopCategories')) . '</h3><ul class="trk-pub-links">';
    foreach (array_slice($groups, 0, $aboutTop, true) as $groupId => $group) {
        $count = PublicPage::copy($lang, 'achievementCount', ['count' => PublicPage::formatNumber(count($group['items']), $lang)]);
        $html .= '<li><a href="' . $escape(PublicPage::categoryPath($lang, $groupId)) . '">' . $escape((string) $group['name'])
            . '<span class="trk-pub-link-meta">' . $escape($count) . '</span></a></li>';
    }
    $html .= '</ul><div class="trk-about-actions">'
        . '<a class="ui-btn ui-btn-secondary" href="' . $escape(PublicPage::tutorialPath($lang)) . '"><i class="ph ph-book-open" aria-hidden="true"></i>All Tutorials</a>'
        . '<a class="ui-btn ui-btn-secondary" href="' . $escape(PublicPage::categoryPath($lang)) . '"><i class="ph ph-squares-four" aria-hidden="true"></i>All Categories</a>'
        . '</div>';
    return $html;
};
?>
<section id="trk-about" class="ui-doc trk-about" lang="id">
    <div class="trk-about-body"><?= $aboutBody('id') ?></div>
    <template data-lang="en"><?= $aboutBody('en') ?></template>
</section>
