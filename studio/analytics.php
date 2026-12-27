<?php

declare(strict_types=1);

require dirname(__DIR__) . '/includes/bootstrap.php';

$adminUser = Policy::requirePage(Policy::ADMINISTRATOR);
$adminPage = 'analytics';
$adminScript = 'analytics';
$adminTitleKey = 'navAnalytics';

require dirname(__DIR__) . '/includes/views/studio-page.php';
