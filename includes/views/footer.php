<?php

declare(strict_types=1);

/**
 * @var string|null $pageLang Set by pages whose language comes from the URL; their toggle opens the other page,
 *                            so the About text needs no second language. Elsewhere English waits in a template
 *                            that core/page-shell.js swaps in on the ID | EN toggle.
 */
$footerLang = isset($pageLang) && PublicPage::isLang($pageLang) ? $pageLang : 'id';
$footerEscape = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
?>
<footer class="ui-footer">
    <div class="ui-footer-scene" aria-hidden="true"></div>
    <?php // Decoration comes before the content so the positioned content paints above it with no z-index. ?>
    <div class="ui-footer-sparkles" aria-hidden="true">
        <i class="ph-fill ph-sparkle"></i><i class="ph-fill ph-sparkle"></i><i class="ph-fill ph-sparkle"></i><i class="ph-fill ph-sparkle"></i><i class="ph-fill ph-sparkle"></i>
    </div>
    <div class="ui-footer-inner">
        <div class="ui-footer-main">
            <a href="./" class="ui-footer-brand">
                <span class="ui-footer-logo" aria-hidden="true"></span>
                <span class="ui-footer-name"><?= htmlspecialchars((string) Config::get('app.name'), ENT_QUOTES, 'UTF-8') ?></span>
            </a>
            <nav class="ui-footer-links" aria-label="Footer">
                <a href="privacy.php">
                    <i class="ph ph-shield-check" aria-hidden="true"></i>
                    <span data-i18n="privacyLink">Kebijakan Privasi</span>
                </a>
                <a href="id/tutorial/" data-lang-href="{lang}/tutorial/">
                    <i class="ph ph-book-open" aria-hidden="true"></i>
                    <span data-i18n="tutorialsLink">Tutorial</span>
                </a>
                <a href="id/category/" data-lang-href="{lang}/category/">
                    <i class="ph ph-squares-four" aria-hidden="true"></i>
                    <span data-i18n="categoriesLink">Kategori</span>
                </a>
            </nav>
        </div>
        <div class="ui-footer-about" data-lang-swap lang="<?= $footerLang ?>">
            <p data-lang-body><?= $footerEscape(PublicPage::copy($footerLang, 'about')) ?></p>
            <?php if (!isset($pageLang)): ?>
            <template data-lang="en"><?= $footerEscape(PublicPage::copy('en', 'about')) ?></template>
            <?php endif; ?>
        </div>
        <div class="ui-footer-rule" aria-hidden="true"><i class="ph-fill ph-sparkle"></i></div>
        <p class="ui-footer-note">
            <i class="ph ph-info" aria-hidden="true"></i>
            <span>Fan-made project. Not affiliated with HoYoverse.</span>
        </p>
    </div>
</footer>
