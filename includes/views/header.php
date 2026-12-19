<?php

declare(strict_types=1);

/**
 * @var bool|null $trackerTools Search, Auto-Detect and Bulk Mark belong to the tracker only.
 * @var bool|null $detectionEnabled Achievement detection, switched in Studio Settings
 */
$trackerTools ??= true;
$detectionEnabled ??= false;
?>
<header id="ui-header" class="ui-header">
    <div class="ui-header-inner">
        <a href="./" class="ui-wordmark">
            <span class="ui-wordmark-logo" aria-hidden="true"></span>
            <span><?= htmlspecialchars((string) Config::get('app.name'), ENT_QUOTES, 'UTF-8') ?></span>
        </a>
        <?php if ($trackerTools): ?>
        <?php // No visible label: owner decision, following DESIGN 3.2. The name comes from aria-label. ?>
        <div id="trk-search-slot" class="trk-search">
            <i class="ph ph-magnifying-glass" aria-hidden="true"></i>
            <input id="trk-search-input" type="search" autocomplete="off" spellcheck="false"
                   data-i18n-placeholder="searchPlaceholder" data-i18n-aria="searchPlaceholder">
            <button id="trk-search-clear" type="button" class="ui-icon-btn trk-search-clear" aria-label="Clear search" hidden>
                <i class="ph ph-x" aria-hidden="true"></i>
            </button>
        </div>
        <?php endif; ?>
        <div class="ui-header-actions">
            <?php if ($trackerTools && $detectionEnabled): ?>
            <?php // Shown by detect-ui.js only where the browser can capture a window. ?>
            <div id="trk-detect-tools" class="trk-detect-tools" role="group" aria-label="Achievement detection" hidden>
                <button id="trk-detect-open" type="button" class="ui-btn trk-header-tool" aria-label="Auto-Detect">
                    <i class="ph ph-scan" aria-hidden="true"></i>
                    <span>Auto-Detect</span>
                </button>
                <button id="trk-detect-history" type="button" class="ui-icon-btn" aria-label="Detection history" title="Detection history">
                    <i class="ph ph-clock-counter-clockwise" aria-hidden="true"></i>
                </button>
            </div>
            <?php endif; ?>
            <?php if ($trackerTools): ?>
            <button id="trk-bulk-open" type="button" class="ui-btn ui-btn-secondary trk-header-tool" aria-label="Bulk Mark" disabled>
                <i class="ph ph-list-checks" aria-hidden="true"></i>
                <span>Bulk Mark</span>
            </button>
            <?php endif; ?>
            <div id="ui-lang-toggle" class="ui-segmented" role="group" aria-label="Language">
                <button type="button" data-lang="id">ID</button>
                <button type="button" data-lang="en">EN</button>
            </div>
            <button id="ui-theme-toggle" type="button" class="ui-icon-btn" aria-label="Toggle theme">
                <i class="ph ph-moon" aria-hidden="true"></i>
            </button>
            <div id="ui-account-slot" class="ui-account"></div>
        </div>
    </div>
</header>
