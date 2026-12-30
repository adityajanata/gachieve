// Reads the achievement name out of a banner's text. Pure logic: no DOM, no OCR.
import { cleanName, likeness } from './name-match.js';

const HEADERS = ['achievement completed', 'achievement tercapai'];
const HEADER_LIKENESS = 0.75;

/** The cleaned name under the header line, or null when the text is not an achievement banner. */
export function bannerName(text) {
    const lines = text.split('\n').map(cleanName).filter(Boolean);
    const header = lines.findIndex((line) => HEADERS.some((known) => likeness(line, known, HEADER_LIKENESS) > 0));
    return header === -1 ? null : lines.slice(header + 1).join(' ') || null;
}
