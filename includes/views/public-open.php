<?php

declare(strict_types=1);

/**
 * Opens a public text page (privacy, tutorials, categories): head, header without tracker tools, <main>.
 * public-close.php ends it. Set the head.php variables first.
 *
 * @var string|null $langUrlsJson Where the ID | EN toggle goes on pages whose language comes from the URL
 */
$trackerTools = false;
$langUrlsJson ??= null;

require __DIR__ . '/head.php';
?>
<body<?= $langUrlsJson !== null ? ' data-lang-urls="' . htmlspecialchars($langUrlsJson, ENT_QUOTES, 'UTF-8') . '"' : '' ?>>
<div id="ui-app-root" class="ui-page">
    <?php require __DIR__ . '/header.php'; ?>

    <main class="ui-content">
