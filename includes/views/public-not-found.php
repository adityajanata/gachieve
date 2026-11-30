<?php

declare(strict_types=1);

/**
 * Answers a public page with 404: the whole page with one empty-state panel that leads back to the
 * tutorial hub or the category index, then stops. Set $pageLang and $pageScript first.
 *
 * @var string $notFoundKind 'tutorial' or 'category'
 */
$isTutorial = $notFoundKind === 'tutorial';
$backPath = static fn (string $lang): string => $isTutorial ? PublicPage::tutorialPath($lang) : PublicPage::categoryPath($lang);

http_response_code(404);
$pageNoindex = true;
$pageTitle = PublicPage::copy($pageLang, $isTutorial ? 'hubCrumb' : 'categoriesCrumb') . ' | ' . Config::get('app.name');
$langUrlsJson = PublicPage::langUrlsJson($backPath);

require __DIR__ . '/public-open.php';
?>
        <div class="ui-doc ui-empty">
            <i class="ph ph-book-open" aria-hidden="true"></i>
            <p><?= htmlspecialchars(PublicPage::copy($pageLang, $isTutorial ? 'notFound' : 'categoryNotFound'), ENT_QUOTES, 'UTF-8') ?></p>
            <a class="ui-btn ui-btn-secondary" href="<?= htmlspecialchars($backPath($pageLang), ENT_QUOTES, 'UTF-8') ?>"><?= $isTutorial ? 'All Tutorials' : 'All Categories' ?></a>
        </div>
<?php
require __DIR__ . '/public-close.php';
exit;
