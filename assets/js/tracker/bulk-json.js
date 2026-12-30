// Reads the JSON tab of bulk mark. An AI answer can be pasted whole: the arrays are taken out of the text around them.

const CUT_OFF = 'The JSON is cut off. Copy the whole answer and try again.';

const lineAt = (text, position) => text.slice(0, position).split('\n').length;

/** Calls visit(char, position) for every character outside a JSON string. Stops when visit returns true. */
function scanOutsideStrings(text, from, visit) {
    let inString = false;
    let escaped = false;
    for (let position = from; position < text.length; position++) {
        const char = text[position];
        if (inString) {
            if (escaped) escaped = false;
            else if (char === '\\') escaped = true;
            else if (char === '"') inString = false;
            continue;
        }
        if (visit(char, position)) return;
        if (char === '"') inString = true;
    }
}

/** The position after the bracket that closes the array starting at start, or -1 when it never closes. */
function arrayEnd(text, start) {
    let depth = 0;
    let end = -1;
    scanOutsideStrings(text, start, (char, position) => {
        if (char === '[' || char === '{') depth++;
        else if (char === ']' || char === '}') depth--;
        if (depth === 0) end = position + 1;
        return depth === 0;
    });
    return end;
}

/** Blanks every comma that has nothing after it. The length stays the same, so positions still fit the text. */
function withoutTrailingCommas(text) {
    const chars = text.split('');
    let comma = -1;
    scanOutsideStrings(text, 0, (char, position) => {
        if (char === ',') comma = position;
        else if ((char === ']' || char === '}') && comma !== -1) chars[comma] = ' ';
        if (char !== ',' && !/\s/.test(char)) comma = -1;
        return false;
    });
    return chars.join('');
}

/** The line where each top-level array value starts, so a bad item can be pointed at exactly. */
function arrayValueLines(text) {
    const starts = [];
    let depth = 0;
    let expectValue = false;
    scanOutsideStrings(text, 0, (char, position) => {
        if (/\s/.test(char)) return false;
        if (depth === 1 && expectValue) {
            if (char !== ']') starts.push(position);
            expectValue = false;
        }
        if (char === '[' || char === '{') {
            depth++;
            if (depth === 1) expectValue = true;
        } else if (char === ']' || char === '}') {
            depth--;
        } else if (char === ',' && depth === 1) {
            expectValue = true;
        }
        return false;
    });
    let line = 1;
    let passed = 0;
    return starts.map((start) => {
        for (; passed < start; passed++) if (text[passed] === '\n') line++;
        return line;
    });
}

function syntaxErrorLine(error, text) {
    const lineMatch = /line (\d+)/.exec(error.message);
    if (lineMatch) return Number(lineMatch[1]);
    const positionMatch = /position (\d+)/.exec(error.message);
    return positionMatch ? lineAt(text, Number(positionMatch[1])) : null;
}

/** [{ value, line }] of every item in the text, or { line, message } when the text cannot be read as a whole. */
function readItems(text) {
    let parsed;
    let failure;
    try {
        parsed = JSON.parse(text);
    } catch (error) {
        failure = { line: syntaxErrorLine(error, text), message: 'Invalid JSON.' };
    }
    if (Array.isArray(parsed)) {
        const lines = arrayValueLines(text);
        return { items: parsed.map((value, position) => ({ value, line: lines[position] ?? null })) };
    }
    failure ??= { line: 1, message: 'The JSON must be an array of items.' };

    // One unreadable array refuses the whole text, so a partly copied answer never looks complete.
    const items = [];
    const arrayStart = /\[\s*\{/g;
    let match;
    while ((match = arrayStart.exec(text))) {
        const line = lineAt(text, match.index);
        const end = arrayEnd(text, match.index);
        if (end === -1) return { failure: { line, message: CUT_OFF } };
        const source = withoutTrailingCommas(text.slice(match.index, end));
        try {
            const lines = arrayValueLines(source);
            JSON.parse(source).forEach((value, position) => items.push({ value, line: line + lines[position] - 1 }));
        } catch (error) {
            const errorLine = syntaxErrorLine(error, source);
            return { failure: { line: errorLine === null ? line : line + errorLine - 1, message: 'Invalid JSON.' } };
        }
        arrayStart.lastIndex = end;
    }
    return items.length > 0 ? { items } : { failure };
}

/** { entries, invalid }. raw keeps the item as it was given, so what could not be applied can go back to the input. */
export function parseJsonItems(text) {
    const { items, failure } = readItems(text);
    if (failure) return { entries: [], invalid: [failure] };

    const entries = [];
    const invalid = [];
    items.forEach(({ value: item, line }, position) => {
        const label = `Item ${position + 1}`;
        const reject = (reason) => invalid.push({ line, order: position, raw: item, message: `${label}: ${reason}` });
        if (item === null || typeof item !== 'object' || Array.isArray(item)) {
            reject('must be an object with name and stage.');
        } else if (typeof item.name !== 'string' || !item.name.trim()) {
            reject('name must be a non-empty text.');
        } else if (!Number.isInteger(item.stage) || item.stage < 1) {
            reject('stage must be a whole number from 1.');
        } else {
            entries.push({ line, order: position, raw: item, input: item.name.trim(), stage: item.stage, label });
        }
    });
    return { entries, invalid };
}

/** The items as a JSON array with one item per line. */
export function formatJsonItems(items) {
    return `[\n${items.map((item) => `  ${JSON.stringify(item)}`).join(',\n')}\n]`;
}
