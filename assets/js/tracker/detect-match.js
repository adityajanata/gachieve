// Turns the text of a banner into achievements. Pure logic: no DOM, no OCR.
import { editDistance, normalize } from './search.js';

const HEADERS = ['achievement completed', 'achievement tercapai'];
const HEADER_LIKENESS = 0.75;
const NAME_LIKENESS = 0.72;
const TIE = 0.05; // Names this close to an uncertain best one are offered too.

const indexes = new WeakMap();

const clean = (text) => normalize(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** 1 is equal; 0 is anything below the floor. */
function likeness(a, b, floor) {
    const length = Math.max(a.length, b.length);
    const edits = editDistance(a, b, Math.floor(length * (1 - floor)));
    return edits === null ? 0 : 1 - edits / length;
}

/** The name under the header line, or null when the text is not an achievement banner. */
export function bannerName(text) {
    const lines = text.split('\n').map(clean).filter(Boolean);
    const header = lines.findIndex((line) => HEADERS.some((known) => likeness(line, known, HEADER_LIKENESS) > 0));
    return header === -1 ? null : lines.slice(header + 1).join(' ') || null;
}

/** Cleaned name to [{ key, stageIndex }]. stageIndex is null for the achievement's own name, which any stage may show. */
function namesOf(catalog) {
    let index = indexes.get(catalog);
    if (!index) {
        index = new Map();
        const add = (name, target) => {
            const cleaned = clean(name);
            if (cleaned) index.set(cleaned, [...(index.get(cleaned) ?? []), target]);
        };
        for (const item of catalog.items) {
            add(item.name, { key: item.key, stageIndex: null });
            item.stages
                .filter((stage) => stage.titleDiffers)
                .forEach((stage) => add(stage.title, { key: item.key, stageIndex: stage.index }));
        }
        indexes.set(catalog, index);
    }
    return index;
}

/** The likeliest achievements in any of the catalogs (one per language), best first: [{ key, stageIndex }]. */
export function matchName(name, catalogs) {
    const scored = [];
    for (const catalog of catalogs) {
        for (const [known, targets] of namesOf(catalog)) {
            const score = likeness(name, known, NAME_LIKENESS);
            if (score > 0) targets.forEach((target) => scored.push({ ...target, score }));
        }
    }
    scored.sort((a, b) => b.score - a.score);
    const floor = scored[0]?.score === 1 ? 1 : scored[0]?.score - TIE;
    const best = new Map();
    for (const { key, stageIndex, score } of scored) {
        if (score >= floor && !best.has(key)) best.set(key, { key, stageIndex });
    }
    return [...best.values()];
}
