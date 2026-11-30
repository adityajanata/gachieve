<?php

declare(strict_types=1);

/**
 * Answers a public page with 404: the whole page with one empty-state panel, then stops.
 * Set $pageTitle, $pageLang, $pageScript and $langUrlsJson first.
 *
 * @var string $notFoundText
 * @var string $notFoundHref Path of the hub or index to go back to
 * @var string $notFoundLabel English button label
 */
http_response_code(404);
$pageNoindex = true;

require __DIR__ . '/public-open.php';
?>
        <div class="ui-doc ui-empty">
            <i class="ph ph-book-open" aria-hidden="true"></i>
            <p><?= htmlspecialchars($notFoundText, ENT_QUOTES, 'UTF-8') ?></p>
            <a class="ui-btn ui-btn-secondary" href="<?= htmlspecialchars($notFoundHref, ENT_QUOTES, 'UTF-8') ?>"><?= htmlspecialchars($notFoundLabel, ENT_QUOTES, 'UTF-8') ?></a>
        </div>
<?php
require __DIR__ . '/public-close.php';
exit;
