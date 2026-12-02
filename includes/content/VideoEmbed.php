<?php

declare(strict_types=1);

/** Only the provider and video id are stored; embed URLs are built here from an allowlist (PRD 8). */
final class VideoEmbed
{
    private const YOUTUBE = 'youtube';

    private const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'www.youtube-nocookie.com'];

    private const YOUTUBE_ID = '/^[A-Za-z0-9_-]{11}$/';

    private const YOUTUBE_PATHS = '~^/(?:embed|shorts|live|v)/([^/]+)~';

    /** @return array{provider: string, video_id: string}|null Null when the link is not a supported video. */
    public static function parse(string $url): ?array
    {
        $parts = parse_url(trim($url));
        if ($parts === false || !in_array(strtolower($parts['scheme'] ?? ''), ['http', 'https'], true)) {
            return null;
        }
        $host = strtolower($parts['host'] ?? '');
        $path = $parts['path'] ?? '';
        $id = null;
        if ($host === 'youtu.be') {
            $id = explode('/', ltrim($path, '/'))[0];
        } elseif (in_array($host, self::YOUTUBE_HOSTS, true)) {
            if ($path === '/watch') {
                parse_str($parts['query'] ?? '', $query);
                $id = is_string($query['v'] ?? null) ? $query['v'] : null;
            } elseif (preg_match(self::YOUTUBE_PATHS, $path, $match) === 1) {
                $id = $match[1];
            }
        }
        return $id !== null && preg_match(self::YOUTUBE_ID, $id) === 1
            ? ['provider' => self::YOUTUBE, 'video_id' => $id]
            : null;
    }

    /**
     * The channel that published a YouTube video, from YouTube's oEmbed (no API key), for the credit
     * under the video (PRD Decisions Log 74). Null when YouTube does not answer in time or the answer
     * is not a plain youtube.com channel link, so a failed lookup never blocks a save.
     *
     * @return array{name: string, url: string}|null
     */
    public static function fetchChannel(string $videoId): ?array
    {
        if (preg_match(self::YOUTUBE_ID, $videoId) !== 1 || !function_exists('curl_init')) {
            return null;
        }
        $watch = "https://www.youtube.com/watch?v={$videoId}";
        $curl = curl_init('https://www.youtube.com/oembed?format=json&url=' . rawurlencode($watch));
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 3,
            CURLOPT_TIMEOUT => 5,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
        ]);
        $response = curl_exec($curl);
        $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        if (!is_string($response) || $status !== 200) {
            return null;
        }
        $data = json_decode($response, true);
        $name = is_array($data) && is_string($data['author_name'] ?? null) ? trim($data['author_name']) : '';
        $url = is_array($data) && is_string($data['author_url'] ?? null) ? $data['author_url'] : '';
        $parts = parse_url($url);
        $isChannel = is_array($parts)
            && ($parts['scheme'] ?? '') === 'https'
            && in_array($parts['host'] ?? '', ['www.youtube.com', 'youtube.com'], true)
            && strlen($url) <= 255;
        return $name !== '' && $isChannel ? ['name' => mb_substr($name, 0, 100), 'url' => $url] : null;
    }

    /** @return array{provider: string, video_id: string, embed_url: string, channel: array{name: string, url: string}|null}|null */
    public static function toApi(?string $provider, ?string $videoId, ?string $channelName = null, ?string $channelUrl = null): ?array
    {
        if ($provider !== self::YOUTUBE || $videoId === null || preg_match(self::YOUTUBE_ID, $videoId) !== 1) {
            return null;
        }
        return [
            'provider' => $provider,
            'video_id' => $videoId,
            'embed_url' => "https://www.youtube-nocookie.com/embed/{$videoId}",
            'channel' => $channelName !== null && $channelUrl !== null ? ['name' => $channelName, 'url' => $channelUrl] : null,
        ];
    }
}
