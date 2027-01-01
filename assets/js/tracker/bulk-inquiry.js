// Bulk mark Inquiry (PRD 5.6): reads the input and reports what would change. It never writes progress and has no DOM.
import { formatJsonItems, parseJsonItems } from './bulk-json.js';
import { cleanName, keysNamed, matchName } from './name-match.js';
import { normalize } from './search.js';

export const MODE_NAME = 'name';
export const MODE_JSON = 'json';

const MAX_SUGGESTIONS = 3;
/** Looking for similar names takes milliseconds per name, so a long list hands the page back to the browser this often. */
const WORK_SLICE_MS = 40;

const nameIndexes = new WeakMap();

const matchKey = (text) => normalize(text).trim().replace(/\s+/g, ' ');

function nameIndex(catalog) {
    let index = nameIndexes.get(catalog);
    if (!index) {
        index = new Map();
        for (const item of catalog.items) {
            const key = matchKey(item.name);
            index.set(key, [...(index.get(key) ?? []), item]);
        }
        nameIndexes.set(catalog, index);
    }
    return index;
}

function parseNameLines(text) {
    const entries = [];
    text.split(/\r?\n/).forEach((line, position) => {
        const input = line.trim();
        if (input) entries.push({ line: position + 1, order: position, raw: input, input, stage: null });
    });
    return { entries, invalid: [] };
}

/** Achievements with this name: written exactly first, then with other punctuation, each in the active language first. */
function itemsNamed(input, catalogs) {
    const lookups = [
        (catalog) => (nameIndex(catalog).get(matchKey(input)) ?? []).map((item) => item.key),
        (catalog) => keysNamed(cleanName(input), catalog),
    ];
    for (const lookup of lookups) {
        for (const catalog of catalogs) {
            const keys = lookup(catalog);
            if (keys.length > 0) return keys.map((key) => catalogs[0].itemByKey.get(key));
        }
    }
    return [];
}

/**
 * The stage an entry marks up to for one achievement. No stage, or the highest stage in the data, means completed,
 * because an AI cannot tell a badge with 1 star from one with 3 (bulk-prompt.md).
 */
const stageFor = (entry, item, highestStage) => (entry.stage === null || entry.stage === highestStage ? item.stages.length : entry.stage);

/** Similar names, as choices the user has to confirm. A stage title stands for the achievement up to that stage. */
function suggestionsFor(entry, catalogs, highestStage) {
    const cleaned = cleanName(entry.input);
    if (!cleaned) return [];
    return matchName(cleaned, catalogs)
        .map(({ key, stageIndex }) => {
            const item = catalogs[0].itemByKey.get(key);
            const fromTitle = entry.stage === null && stageIndex !== null;
            return { item, stage: fromTitle ? stageIndex + 1 : stageFor(entry, item, highestStage) };
        })
        .filter(({ item, stage }) => stage <= item.stages.length)
        .slice(0, MAX_SUGGESTIONS);
}

const nextTask = () => new Promise((resolve) => { setTimeout(resolve); });

/**
 * Matching uses the active language first, then the other language.
 * loadOther() runs only when a name was not found, and a failure there only narrows the search.
 */
export async function runInquiry({ mode, text, catalog, loadOther, progress, maxItems }) {
    const { entries, invalid } = mode === MODE_JSON ? parseJsonItems(text) : parseNameLines(text);
    const report = {
        mode, found: [], alreadyDone: [], ambiguous: [], suggested: [], notFound: [], invalid, fallbackFailed: false, tooMany: false,
    };

    if (entries.length + invalid.length > maxItems) {
        report.tooMany = true;
        report.invalid = [];
        return report;
    }

    const catalogs = [catalog];
    if (entries.some((entry) => itemsNamed(entry.input, catalogs).length === 0)) {
        try {
            catalogs.push(await loadOther());
        } catch {
            report.fallbackFailed = true;
        }
    }

    // One line per achievement: listed twice, it counts with its highest stage, so a correction has one place to go.
    const matched = new Map();
    const highestStage = Math.max(...catalog.items.map((item) => item.stages.length));
    let sliceStart = performance.now();
    for (const entry of entries) {
        const candidates = itemsNamed(entry.input, catalogs);

        if (candidates.length === 0) {
            if (performance.now() - sliceStart > WORK_SLICE_MS) {
                await nextTask();
                sliceStart = performance.now();
            }
            const suggestions = suggestionsFor(entry, catalogs, highestStage);
            if (suggestions.length > 0) report.suggested.push({ ...entry, candidates: suggestions, choice: null });
            else report.notFound.push(entry);
            continue;
        }

        const fitting = candidates.filter((item) => stageFor(entry, item, highestStage) <= item.stages.length);
        if (fitting.length === 0) {
            const most = Math.max(...candidates.map((item) => item.stages.length));
            report.invalid.push({ ...entry, message: `${entry.label}: stage must be from 1 to ${most} for "${entry.input}".` });
        } else if (fitting.length > 1) {
            report.ambiguous.push({ ...entry, candidates: fitting.map((item) => ({ item, stage: stageFor(entry, item, highestStage) })), choice: null });
        } else {
            const item = fitting[0];
            const stage = Math.max(stageFor(entry, item, highestStage), matched.get(item.key)?.stage ?? 0);
            matched.set(item.key, { item, stage, included: true });
        }
    }

    for (const match of matched.values()) {
        const pending = progress.missingStages(match.item, match.stage);
        (pending.length > 0 ? report.found : report.alreadyDone).push(match);
    }

    report.invalid.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
    return report;
}

/**
 * Stage ids that Apply would add, with the user's corrections: stage and included of a match, and the choice of an entry.
 * Not found and invalid entries are never part of it.
 */
export function stageIdsToApply(report, progress) {
    const ids = new Set();
    const add = ({ item, stage }) => progress.missingStages(item, stage).forEach((id) => ids.add(id));
    [...report.found, ...report.alreadyDone].filter((match) => match.included).forEach(add);
    [...report.ambiguous, ...report.suggested].forEach((entry) => {
        if (entry.choice) add(entry.choice);
    });
    return [...ids];
}

/** What Apply leaves behind, without the items the user unchecked, in the order and format it was entered: { count, text }. */
export function unresolvedInput(report) {
    const open = [...report.ambiguous, ...report.suggested].filter((entry) => !entry.choice);
    const raws = [...open, ...report.notFound, ...report.invalid].sort((a, b) => a.order - b.order).map((entry) => entry.raw);
    if (raws.length === 0) return { count: 0, text: '' };
    return { count: raws.length, text: report.mode === MODE_JSON ? formatJsonItems(raws) : raws.join('\n') };
}
