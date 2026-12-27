<?php

declare(strict_types=1);

/**
 * The files an ES module imports, directly or through other modules. There is no bundler, so without this list the
 * browser finds them one level at a time; head.php turns it into modulepreload links (PRD Decisions Log 84).
 */
final class ModuleGraph
{
    /** Static imports and re-exports of a relative path, also over several lines. Dynamic import() is left out. */
    private const IMPORT = '/^(?:import|export)\b[^;\'"]*[\'"](\.{1,2}\/[^\'"]+)[\'"]/m';

    /** @return list<string> Paths under the project root, the entry first */
    public static function files(string $entry): array
    {
        $files = [$entry];
        for ($i = 0; $i < count($files); $i++) {
            $source = (string) file_get_contents(dirname(__DIR__, 2) . '/' . $files[$i]);
            preg_match_all(self::IMPORT, $source, $matches);
            foreach ($matches[1] as $import) {
                $file = self::resolve(dirname($files[$i]), $import);
                if (!in_array($file, $files, true)) {
                    $files[] = $file;
                }
            }
        }
        return $files;
    }

    private static function resolve(string $folder, string $import): string
    {
        $parts = explode('/', $folder);
        foreach (explode('/', $import) as $part) {
            if ($part === '..') {
                array_pop($parts);
            } elseif ($part !== '.') {
                $parts[] = $part;
            }
        }
        return implode('/', $parts);
    }
}
