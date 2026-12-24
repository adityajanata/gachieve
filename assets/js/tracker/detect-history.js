// The last detections and monitor sessions (PRD Decisions Log 79, 83). Guest: localStorage. Signed in: the account, through the API.
// A detection is { id, at, targets: [{ key, stageIndex }], stageId }; a session is { id, startedAt, lastSeenAt, endedAt, reason }.
// Every change is written to this browser first and leaves it only once the server has it, so nothing is lost offline.
import { apiGet, apiPost } from '../core/api.js';
import { readStored, writeStored } from '../core/storage.js';

const GUEST_KEY = 'detectHistory';
const pendingKey = (userId) => `detectPending.${userId}`;
const MAX_ENTRIES = 50;
const MAX_TARGETS = 20;
const LOST_AFTER_MS = 180000; // Three missed signs of life: the browser is gone.
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

const emptyLog = () => ({ detections: [], sessions: [] });
const countOf = (log) => log.detections.length + log.sessions.length;

/** Reads what localStorage held. Entries that make no sense are dropped, so they can never block a save. */
function parseLog(stored) {
    // Until Decisions Log 83 this key held the detections alone, with ids that were no UUID.
    const { detections, sessions } = Array.isArray(stored) ? { detections: stored } : stored ?? {};
    const isTime = Number.isFinite;
    return {
        detections: (Array.isArray(detections) ? detections : [])
            .filter((entry) => isTime(entry?.at) && Array.isArray(entry.targets) && entry.targets.length > 0
                && entry.targets.every((target) => Number.isInteger(target?.key)))
            .map((entry) => ({ ...entry, id: UUID.test(entry.id) ? entry.id : crypto.randomUUID() })),
        sessions: (Array.isArray(sessions) ? sessions : [])
            .filter((entry) => UUID.test(entry?.id) && isTime(entry.startedAt) && isTime(entry.lastSeenAt)),
    };
}

function mergeList(entries, changes, combine, timeOf) {
    const byId = new Map(entries.map((entry) => [entry.id, entry]));
    changes.forEach((change) => byId.set(change.id, byId.has(change.id) ? combine(byId.get(change.id), change) : change));
    return [...byId.values()].sort((a, b) => timeOf(b) - timeOf(a)).slice(0, MAX_ENTRIES);
}

/** The same rules as DetectionService::save, so the order in which changes arrive does not matter. */
function mergeLogs(log, { detections = [], sessions = [] }) {
    return {
        detections: mergeList(log.detections, detections, (old, next) => ({ ...old, stageId: next.stageId ?? old.stageId }), (entry) => entry.at),
        sessions: mergeList(log.sessions, sessions, (old, next) => {
            const { endedAt, reason } = old.endedAt ? old : next;
            return { ...old, lastSeenAt: Math.max(old.lastSeenAt, next.lastSeenAt), endedAt, reason };
        }, (entry) => entry.startedAt),
    };
}

/** The entries of log that are not in sent, or that changed since. */
function without(log, sent) {
    const left = (name) => {
        const known = new Map(sent[name].map((entry) => [entry.id, JSON.stringify(entry)]));
        return log[name].filter((entry) => known.get(entry.id) !== JSON.stringify(entry));
    };
    return { detections: left('detections'), sessions: left('sessions') };
}

/** One log in localStorage. Read again before every change, because another tab can write it too. */
function createBox(key) {
    let unsaved = null; // Only when this browser refuses to store anything.
    const read = () => unsaved ?? parseLog(readStored(key));
    function write(log) {
        unsaved = writeStored(key, countOf(log) > 0 ? log : null) ? null : log;
    }
    return {
        read,
        add: (change) => write(mergeLogs(read(), change)),
        remove: (sent) => write(without(read(), sent)),
        clear: () => write(emptyLog()),
    };
}

const toIso = (time) => (time ? `${new Date(time).toISOString().slice(0, 19)}Z` : null);
const fromIso = (iso) => (iso ? Date.parse(iso) : null);

const toApi = ({ detections, sessions }) => ({
    detections: detections.map(({ id, at, targets, stageId }) => ({
        id,
        detected_at: toIso(at),
        targets: targets.slice(0, MAX_TARGETS).map(({ key, stageIndex }) => ({ achievement_id: key, stage_index: stageIndex ?? null })),
        stage_id: stageId ?? null,
    })),
    sessions: sessions.map(({ id, startedAt, lastSeenAt, endedAt, reason }) => ({
        id,
        started_at: toIso(startedAt),
        last_seen_at: toIso(lastSeenAt),
        ended_at: toIso(endedAt),
        stop_reason: reason ?? null,
    })),
});

const fromApi = ({ detections, sessions }) => ({
    detections: detections.map((entry) => ({
        id: entry.id,
        at: fromIso(entry.detected_at),
        targets: entry.targets.map((target) => ({ key: target.achievement_id, stageIndex: target.stage_index })),
        stageId: entry.stage_id,
    })),
    sessions: sessions.map((entry) => ({
        id: entry.id,
        startedAt: fromIso(entry.started_at),
        lastSeenAt: fromIso(entry.last_seen_at),
        endedAt: fromIso(entry.ended_at),
        reason: entry.stop_reason,
    })),
});

/** onChange() runs after the lists or the unsaved count changed. onSessionError(error) is told when the sign-in is gone. */
export function createDetectionHistory({ onChange, onSessionError }) {
    const guestBox = createBox(GUEST_KEY);
    // Written back once, so entries from before the UUIDs keep the id they got here.
    if (Array.isArray(readStored(GUEST_KEY))) guestBox.add({});
    let userId = null;
    let box = guestBox;
    let log = guestBox.read();

    /** Sends everything that waits. Resolves to false when it could not be saved; it then stays for the next try. */
    async function flush() {
        const sentFor = userId;
        const sentBox = box;
        const waiting = sentBox.read();
        if (sentFor === null || countOf(waiting) === 0) return true;
        try {
            // keepalive lets the last save outlive a page that is closing.
            await apiPost('detection', 'save', toApi(waiting), { keepalive: true });
        } catch (error) {
            console.error(error);
            if (userId === sentFor) {
                onSessionError(error);
                onChange();
            }
            return false;
        }
        sentBox.remove(waiting);
        if (userId === sentFor) onChange();
        return true;
    }

    function record(change) {
        log = mergeLogs(log, change);
        box.add(change);
        onChange();
        return flush();
    }

    function updateSession(id, changes) {
        const session = log.sessions.find((entry) => entry.id === id);
        return session ? record({ sessions: [{ ...session, ...changes }] }) : Promise.resolve(true);
    }

    window.addEventListener('online', flush);

    return {
        add: (detection) => record({ detections: [detection] }),

        confirm(id, stageId) {
            const detection = log.detections.find((entry) => entry.id === id);
            if (detection) record({ detections: [{ ...detection, stageId }] });
        },

        get: (id) => log.detections.find((entry) => entry.id === id) ?? null,

        /** Newest first. */
        detections: () => log.detections,
        sessions: () => log.sessions,

        startSession() {
            const now = Date.now();
            const id = crypto.randomUUID();
            record({ sessions: [{ id, startedAt: now, lastSeenAt: now, endedAt: null, reason: null }] });
            return id;
        },

        /** A sign of life, so a session that never got to report its end can still be told apart. */
        touchSession: (id) => updateSession(id, { lastSeenAt: Date.now() }),

        /** Resolves once the end is saved, or is kept for later. */
        endSession: (id, reason) => updateSession(id, { lastSeenAt: Date.now(), endedAt: Date.now(), reason }),

        /** No end was reported and the signs of life stopped. */
        isLost: (session) => !session.endedAt && Date.now() - session.lastSeenAt > LOST_AFTER_MS,

        isCloud: () => userId !== null,

        /** Entries that still wait to reach the account. */
        unsavedCount: () => (userId === null ? 0 : countOf(box.read())),

        /** What this browser kept as a Guest moves to the account, like Guest progress (PRD Decisions Log 39). */
        useCloud(nextUserId) {
            if (userId === nextUserId) return;
            userId = nextUserId;
            box = createBox(pendingKey(userId));
            box.add(guestBox.read());
            guestBox.clear();
            log = box.read();
            onChange();
            flush();
        },

        /** forget also drops what still waited for the account, after the account was deleted. */
        useGuest({ forget = false } = {}) {
            if (forget && userId !== null) box.clear();
            userId = null;
            box = guestBox;
            log = guestBox.read();
            onChange();
        },

        /** Takes in what other devices saved. Throws when the account cannot be reached. */
        async load() {
            const loadedFor = userId;
            if (loadedFor === null) {
                log = mergeLogs(log, guestBox.read());
                return;
            }
            flush();
            const server = fromApi(await apiGet('detection', 'list'));
            if (userId === loadedFor) log = mergeLogs(log, server);
        },
    };
}
