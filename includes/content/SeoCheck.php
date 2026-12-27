<?php

declare(strict_types=1);

/**
 * On-page search quality of one tutorial in one language (PRD Decisions Log 88). It judges the page itself,
 * never its position in a search engine. Title length is left out on purpose: long titles are accepted (Decisions Log 82).
 */
final class SeoCheck
{
    public const LEVELS = ['good', 'fair', 'poor'];

    private const WORDS_POOR = 50;
    private const WORDS_GOOD = 100;
    private const DESCRIPTION_MIN = 70;

    /**
     * @param string|null $bodyHtml Sanitized tutorial text; null when the language has no text and no video
     * @param string $fallbackDescription The achievement description, which the page uses when there is no text
     * @return array{level: string, words: int, issues: list<string>}
     */
    public static function check(?string $bodyHtml, string $fallbackDescription): array
    {
        if ($bodyHtml === null) {
            return ['level' => 'poor', 'words' => 0, 'issues' => ['missing']];
        }
        $words = self::wordCount($bodyHtml);
        $issues = [];
        if ($words < self::WORDS_POOR) {
            $issues[] = 'words_very_few';
        } elseif ($words < self::WORDS_GOOD) {
            $issues[] = 'words_few';
        }
        if (mb_strlen(PublicPage::metaDescription($bodyHtml, $fallbackDescription)) < self::DESCRIPTION_MIN) {
            $issues[] = 'description_short';
        }
        if (preg_match('/<h[2-4]\b/i', $bodyHtml) !== 1) {
            $issues[] = 'no_heading';
        }
        if (self::hasImageWithoutAlt($bodyHtml)) {
            $issues[] = 'image_alt';
        }
        $level = $issues === [] ? 'good' : ($words < self::WORDS_POOR ? 'poor' : 'fair');
        return ['level' => $level, 'words' => $words, 'issues' => $issues];
    }

    private static function wordCount(string $html): int
    {
        $text = html_entity_decode(strip_tags(str_replace('<', ' <', $html)), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        // A word holds at least one letter or digit, so lone punctuation does not count.
        return (int) preg_match_all('/[^\s\x{00A0}]*[\p{L}\p{N}][^\s\x{00A0}]*/u', $text);
    }

    private static function hasImageWithoutAlt(string $html): bool
    {
        preg_match_all('/<img\b[^>]*>/i', $html, $images);
        foreach ($images[0] as $image) {
            if (preg_match('/\balt="[^"]*[^"\s][^"]*"/i', $image) !== 1) {
                return true;
            }
        }
        return false;
    }
}
