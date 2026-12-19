// The last detections, kept in this browser so a card dismissed by mistake can be opened again (PRD Decisions Log 79).
import { readStored, writeStored } from '../core/storage.js';

const KEY = 'detectHistory';
const MAX_ENTRIES = 50;

export function createDetectionHistory() {
    const stored = readStored(KEY, []);
    let entries = Array.isArray(stored) ? stored : [];

    function save(next) {
        entries = next.slice(0, MAX_ENTRIES);
        writeStored(KEY, entries);
    }

    return {
        add: (detection) => save([detection, ...entries]),

        confirm: (id, stageId) => save(entries.map((entry) => (entry.id === id ? { ...entry, stageId } : entry))),

        get: (id) => entries.find((entry) => entry.id === id) ?? null,

        /** Newest first. */
        list: () => entries,
    };
}
