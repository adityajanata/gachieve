<?php

declare(strict_types=1);

/** @var list<array{0: string, 1: string}> $crumbs From PublicPage::crumbs(): name, path under app.base_path */
?>
<nav class="trk-pub-crumbs" aria-label="Breadcrumb">
    <?php foreach ($crumbs as $index => [$crumbName, $crumbPath]): ?>
    <?php if ($index > 0): ?><i class="ph ph-caret-right" aria-hidden="true"></i><?php endif; ?>
    <a href="<?= htmlspecialchars($crumbPath === '' ? './' : $crumbPath, ENT_QUOTES, 'UTF-8') ?>"><?= htmlspecialchars($crumbName, ENT_QUOTES, 'UTF-8') ?></a>
    <?php endforeach; ?>
</nav>
