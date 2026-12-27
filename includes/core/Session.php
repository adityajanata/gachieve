<?php

declare(strict_types=1);

final class Session
{
    private const NAME = 'ga_session';

    /** Whether the browser already has a session, without starting one. */
    public static function hasCookie(): bool
    {
        return isset($_COOKIE[self::NAME]);
    }

    public static function start(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        $lifetime = (int) Config::get('session.lifetime_seconds');
        // Session files live in the app's own folder: the server's default folder is cleaned by the
        // distribution's sessionclean job (or by other apps) with php.ini's lifetime, 24 minutes by default.
        // PHP's own garbage collection then removes files idle longer than the lifetime (PRD Decisions Log 71).
        $savePath = dirname(__DIR__, 2) . '/storage/sessions';
        if (!is_dir($savePath)) {
            mkdir($savePath, 0700, true);
        }
        ini_set('session.save_path', $savePath);
        ini_set('session.gc_probability', '1');
        ini_set('session.gc_divisor', '100');
        ini_set('session.gc_maxlifetime', (string) $lifetime);
        ini_set('session.use_strict_mode', '1');
        ini_set('session.use_only_cookies', '1');
        session_name(self::NAME);
        session_set_cookie_params([
            'lifetime' => $lifetime,
            'path' => (string) Config::get('app.base_path'),
            'secure' => Request::isHttps(),
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
    }

    /** Saves and unlocks the session. Values stay readable for the rest of the request. */
    public static function close(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            session_write_close();
        }
    }

    public static function get(string $key): mixed
    {
        return $_SESSION[$key] ?? null;
    }

    public static function set(string $key, mixed $value): void
    {
        $_SESSION[$key] = $value;
    }

    public static function regenerate(): void
    {
        session_regenerate_id(true);
    }

    /** Ends this session and leaves a fresh, empty one, so the same request can still hand out a CSRF token. */
    public static function destroy(): void
    {
        $_SESSION = [];
        session_regenerate_id(true);
    }
}
