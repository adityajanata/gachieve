<?php

declare(strict_types=1);

// Fills the channel credit of tutorial videos stored without it (PRD Decisions Log 74): videos saved
// before migration 0002, or a save whose YouTube lookup failed. Safe to run again; it only asks
// YouTube about videos that still have no channel.
// Usage: php includes/cli/fill-video-channels.php
// Prints one line per video and a summary. Exit code 0 when every video got its channel, 1 otherwise.

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require dirname(__DIR__) . '/bootstrap.php';

$videos = TutorialService::videosWithoutChannel();
$filled = 0;
foreach ($videos as $index => $videoId) {
    if ($index > 0) {
        usleep(250_000); // Gentle on YouTube.
    }
    $channel = VideoEmbed::fetchChannel($videoId);
    if ($channel === null) {
        echo "{$videoId}  not found (private, removed, or YouTube did not answer)\n";
        continue;
    }
    $rows = TutorialService::setVideoChannel($videoId, $channel['name'], $channel['url']);
    $filled++;
    echo "{$videoId}  {$channel['name']}  {$channel['url']}  ({$rows} rows)\n";
}

$missing = count($videos) - $filled;
echo "Done: {$filled} filled, {$missing} without a channel.\n";
exit($missing === 0 ? 0 : 1);
