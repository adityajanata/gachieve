<?php

declare(strict_types=1);

/**
 * @var string $pageTitle
 * @var string|null $pageDescription Meta and Open Graph description; pages without one are not meant for search
 * @var bool|null $pageNoindex Keeps the page out of search results (Studio)
 * @var string|null $pageLang Language fixed by the URL (tutorial pages); null follows the stored ID | EN choice
 * @var string|null $pageCanonical Path under app.url for the canonical link and og:url; '' is the tracker
 * @var array<string, string>|null $pageAlternates hreflang => path for each language version; the first is x-default
 * @var string|null $pageOgType Open Graph type, website unless set
 * @var list<array<string, mixed>>|null $pageJsonLd Structured data blocks
 * @var string|null $pageModule Entry module whose imports are all fetched up front (modulepreload)
 */
$pageDescription ??= null;
$pageNoindex ??= false;
$pageLang ??= null;
$pageCanonical ??= '';
$pageAlternates ??= [];
$pageOgType ??= 'website';
$pageJsonLd ??= [];
$pageModule ??= null;
$appUrl = (string) Config::get('app.url');
$escape = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
$htmlLang = $pageLang ?? 'id';
$ogLocales = ['id' => 'id_ID', 'en' => 'en_US'];
?>
<!doctype html>
<html lang="<?= $escape($htmlLang) ?>">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <?php // Tells a local tab from the live site at a glance. ?>
    <title><?= Request::isLocalHost() ? '[DEV] ' : '' ?><?= $escape($pageTitle) ?></title>
    <base href="<?= $escape((string) Config::get('app.base_path')) ?>">
    <?php if ($pageNoindex): ?>
    <meta name="robots" content="noindex, nofollow">
    <?php endif; ?>
    <?php if ($pageDescription !== null): ?>
    <meta name="description" content="<?= $escape($pageDescription) ?>">
    <meta property="og:type" content="<?= $escape($pageOgType) ?>">
    <meta property="og:site_name" content="<?= $escape((string) Config::get('app.name')) ?>">
    <meta property="og:title" content="<?= $escape($pageTitle) ?>">
    <meta property="og:description" content="<?= $escape($pageDescription) ?>">
    <meta property="og:locale" content="<?= $ogLocales[$htmlLang] ?>">
    <meta property="og:locale:alternate" content="<?= $ogLocales[$htmlLang === 'id' ? 'en' : 'id'] ?>">
    <meta name="twitter:card" content="summary">
    <?php if ($appUrl !== ''): ?>
    <link rel="canonical" href="<?= $escape($appUrl . $pageCanonical) ?>">
    <meta property="og:url" content="<?= $escape($appUrl . $pageCanonical) ?>">
    <?php foreach ($pageAlternates as $hreflang => $path): ?>
    <link rel="alternate" hreflang="<?= $escape($hreflang) ?>" href="<?= $escape($appUrl . $path) ?>">
    <?php endforeach; ?>
    <?php if ($pageAlternates !== []): ?>
    <link rel="alternate" hreflang="x-default" href="<?= $escape($appUrl . reset($pageAlternates)) ?>">
    <?php endif; ?>
    <?php endif; ?>
    <?php foreach ($pageJsonLd as $block): ?>
    <script type="application/ld+json"><?= json_encode($block, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
    <?php endforeach; ?>
    <?php endif; ?>
    <link rel="icon" href="assets/img/favicon.svg?v=2" type="image/svg+xml">
    <?php // Home screen icon for iOS: the logo on the light --bg, 180 px, opaque (iOS fills transparency with black). ?>
    <link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png?v=2">
    <script src="assets/js/core/theme-init.js"></script>
    <?php if ($pageLang === null): ?>
    <script src="assets/js/core/lang-init.js"></script>
    <?php endif; ?>
    <?php if ($trackerTools ?? true): ?>
    <script src="assets/js/tracker/banner-init.js"></script>
    <?php endif; ?>
    <link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono&family=Poppins:wght@400;500;600;700&display=swap">
    <?php // SRI pins each CDN file to the exact bytes of its pinned version. ?>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@phosphor-icons/web@2.1.1/src/regular/style.css"
          integrity="sha384-6p9AefaqUhEVheRlj1mpAkbngHXy9mbYMrIdcIt4Jlc9lOLIablJq3bBsLOjGwZ7" crossorigin="anonymous">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@phosphor-icons/web@2.1.1/src/bold/style.css"
          integrity="sha384-nblAP2mo2pVPyMQZDw9Xy9Cwgs9lowushAYep4w5+Q9kF4Ibf3n0B/gCMVdR+Vqy" crossorigin="anonymous">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@phosphor-icons/web@2.1.1/src/fill/style.css"
          integrity="sha384-pPVoXE8ft+zxKtxIDDI7SfTK6y95NHm4qa+hKEg/hs8VkjW5IP+9/dGOPCbDpUPl" crossorigin="anonymous">
    <?php // Popups never show before the script runs, so this one does not block rendering: core/page-shell.js turns
          // media to "all". It stays above app.css, which overrides it. ?>
    <link id="ui-swal-styles" rel="stylesheet" media="print" href="https://cdn.jsdelivr.net/npm/sweetalert2@11.14.5/dist/sweetalert2.min.css"
          integrity="sha384-9zhnRArCpusIVIudEVdI3QmXKH9nCjEGc2rNvdcQ1utx3a3zbLtW3rBOeJ2PvupL" crossorigin="anonymous">
    <link rel="stylesheet" href="assets/css/app.css">
    <?php if ($adminStyles ?? false): ?>
    <link rel="stylesheet" href="assets/css/studio.css">
    <?php endif; ?>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js" defer
            integrity="sha384-g4NTh/Iv5PPU4xPyhEWqPcwtNXOvdaDI8LLnyYfyNZOjKJeYQyjzQ9X5275eBjpt" crossorigin="anonymous"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11.14.5/dist/sweetalert2.min.js" defer
            integrity="sha384-ueC9FHE/gdG6Xjlev9kT8QDLO/Yskgm0nfhNXN+N1odFWNO4nxt2I0gz5PsbkJs2" crossorigin="anonymous"></script>
    <?php if ($adminStyles ?? false): ?>
    <?php // Studio tooltips, self-hosted in versioned folders (tippy.js needs Popper loaded first). ?>
    <script src="assets/js/vendor/popper-2.11.8/popper.min.js" defer></script>
    <script src="assets/js/vendor/tippy-6.3.7/tippy.umd.min.js" defer></script>
    <?php endif; ?>
    <?php if ($pageModule !== null): ?>
    <?php foreach (ModuleGraph::files($pageModule) as $moduleFile): ?>
    <link rel="modulepreload" href="<?= $escape($moduleFile) ?>">
    <?php endforeach; ?>
    <?php endif; ?>
    <?php // Visitor statistics on public pages only. Cloudflare publishes the beacon with no version to pin. ?>
    <?php $beaconToken = (string) Config::get('analytics.cf_beacon_token'); ?>
    <?php if ($beaconToken !== '' && !$pageNoindex): ?>
    <script src="https://static.cloudflareinsights.com/beacon.min.js" defer
            data-cf-beacon="<?= $escape(json_encode(['token' => $beaconToken], JSON_THROW_ON_ERROR)) ?>"></script>
    <?php endif; ?>
</head>
