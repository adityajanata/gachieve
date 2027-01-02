<?php

declare(strict_types=1);

/** How a badge looks: a Phosphor icon on one color or a gradient (PRD Decisions Log 95). The values are data, set in Points Settings. */
final class BadgeStyle
{
    /** Also read by includes/cli/build-icons.py, which puts these icons in the badge font. */
    private const ICONS_FILE = __DIR__ . '/badge-icons.json';

    /** WCAG AA for the 12 px title. */
    private const MIN_CONTRAST = 4.5;

    /** --badge-ink and --badge-paper of app.css, which draw the two tones. */
    private const TONES = ['dark' => '#0E2233', 'light' => '#FCFEFF'];

    /** A gradient can be darker between its two colors than at either end, so it is checked along the way. */
    private const GRADIENT_STEPS = 16;

    /** @return list<string> Icon names without the "ph-" prefix, in the order of the picker */
    public static function icons(): array
    {
        static $icons = null;
        return $icons ??= json_decode((string) file_get_contents(self::ICONS_FILE), true, 8, JSON_THROW_ON_ERROR);
    }

    /**
     * Checks the style fields of a save and returns them as database values.
     *
     * @param array<string, mixed> $body
     * @return array{icon: string, color_from: string, color_to: ?string, gradient_angle: int}
     */
    public static function fromInput(array $body): array
    {
        $icon = Validator::text($body, 'icon', 64);
        if (!in_array($icon, self::icons(), true)) {
            throw ApiError::validation(['icon' => 'Choose an icon from the list.']);
        }
        $from = Validator::hexColor($body, 'color_from');
        $to = Validator::nullable($body, 'color_to', static fn (): string => Validator::hexColor($body, 'color_to'));
        $angle = Validator::intRange($body, 'gradient_angle', 0, 360);
        if (max(self::contrasts($from, $to)) < self::MIN_CONTRAST) {
            throw ApiError::validation(['color_from' => 'The title would be hard to read on this color. Choose a lighter or darker one.']);
        }
        return ['icon' => $icon, 'color_from' => $from, 'color_to' => $to, 'gradient_angle' => $angle];
    }

    /**
     * The style part of a badge in the API.
     *
     * @param array<string, mixed> $row
     * @return array{icon: string, color_from: string, color_to: ?string, gradient_angle: int, text_tone: string}
     */
    public static function toApi(array $row): array
    {
        $contrasts = self::contrasts($row['color_from'], $row['color_to']);
        return [
            'icon' => $row['icon'],
            'color_from' => $row['color_from'],
            'color_to' => $row['color_to'],
            'gradient_angle' => (int) $row['gradient_angle'],
            'text_tone' => $contrasts['dark'] >= $contrasts['light'] ? 'dark' : 'light',
        ];
    }

    /**
     * The CSS background, for pages the server renders. core/badge.js does the same in the browser.
     *
     * @param array<string, mixed> $badge From toApi()
     */
    public static function background(array $badge): string
    {
        return $badge['color_to'] === null
            ? $badge['color_from']
            : "linear-gradient({$badge['gradient_angle']}deg, {$badge['color_from']}, {$badge['color_to']})";
    }

    /**
     * The lowest contrast of each text tone anywhere on the background. studio/badge-editor.js does the same for its preview.
     *
     * @return array{dark: float, light: float}
     */
    private static function contrasts(string $from, ?string $to): array
    {
        $start = self::channels($from);
        $end = self::channels($to ?? $from);
        $lowest = ['dark' => INF, 'light' => INF];
        for ($step = 0; $step <= self::GRADIENT_STEPS; $step++) {
            $share = $step / self::GRADIENT_STEPS;
            $point = self::luminance(array_map(static fn (int $a, int $b): float => $a + ($b - $a) * $share, $start, $end));
            foreach (self::TONES as $tone => $color) {
                $text = self::luminance(self::channels($color));
                $lowest[$tone] = min($lowest[$tone], (max($point, $text) + 0.05) / (min($point, $text) + 0.05));
            }
        }
        return $lowest;
    }

    /** @return list<int> Red, green and blue, 0 to 255 */
    private static function channels(string $hex): array
    {
        return array_map('hexdec', str_split(substr($hex, 1), 2));
    }

    /** @param list<int|float> $channels */
    private static function luminance(array $channels): float
    {
        [$red, $green, $blue] = array_map(static function (int|float $value): float {
            $share = $value / 255;
            return $share <= 0.04045 ? $share / 12.92 : (($share + 0.055) / 1.055) ** 2.4;
        }, $channels);
        return 0.2126 * $red + 0.7152 * $green + 0.0722 * $blue;
    }
}
