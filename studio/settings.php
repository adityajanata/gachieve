<?php

declare(strict_types=1);

require dirname(__DIR__) . '/includes/bootstrap.php';

$adminUser = Policy::requirePage(Policy::ADMINISTRATOR);
$adminPage = 'settings';
$adminScript = 'settings';
$adminTitleKey = 'navSettings';

require dirname(__DIR__) . '/includes/views/studio-page.php';
