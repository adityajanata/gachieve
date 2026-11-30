<?php

declare(strict_types=1);

/**
 * « ‹ 1 ... 5 6 7 ... n › » as plain links, so search engines follow every page (DESIGN 3.13).
 * Phones show « ‹ 7 / 20 › » instead of the numbers. Renders nothing for a single page. assets/js/studio/ui.js builds the same markup for the Studio.
 *
 * @var array{page: int, last: int, path: string} $pager From PublicPage::paginate()
 */
if ($pager['last'] <= 1) {
    return;
}
$pageHref = static fn (int $page): string => htmlspecialchars($pager['path'] . PublicPage::pageQuery($page), ENT_QUOTES, 'UTF-8');
$step = static function (int $target, string $iconName, string $label, bool $enabled) use ($pageHref): string {
    $inner = '<i class="ph ' . $iconName . '" aria-hidden="true"></i>';
    return $enabled
        ? '<a class="ui-page-btn" href="' . $pageHref($target) . '" aria-label="' . $label . '">' . $inner . '</a>'
        : '<span class="ui-page-btn" aria-hidden="true">' . $inner . '</span>';
};
$isFirst = $pager['page'] === 1;
$isLast = $pager['page'] === $pager['last'];
?>
<nav class="ui-pagination" aria-label="Pagination">
    <?= $step(1, 'ph-caret-double-left', 'First page', !$isFirst) ?>
    <?= $step($pager['page'] - 1, 'ph-caret-left', 'Previous page', !$isFirst) ?>
    <span class="ui-page-status"><?= $pager['page'] ?> / <?= $pager['last'] ?></span>
    <?php foreach (PublicPage::pageNumbers($pager['page'], $pager['last']) as $number): ?>
    <?php if ($number === null): ?>
    <span class="ui-page-gap" aria-hidden="true">...</span>
    <?php else: ?>
    <a class="ui-page-btn ui-page-num" href="<?= $pageHref($number) ?>"<?= $number === $pager['page'] ? ' aria-current="page"' : '' ?>><?= $number ?></a>
    <?php endif; ?>
    <?php endforeach; ?>
    <?= $step($pager['page'] + 1, 'ph-caret-right', 'Next page', !$isLast) ?>
    <?= $step($pager['last'], 'ph-caret-double-right', 'Last page', !$isLast) ?>
</nav>
