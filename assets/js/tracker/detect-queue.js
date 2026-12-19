// Which detections are new, and what they can stand for. Pure logic: no DOM.
// A detection is { id, at, targets: [{ key, stageIndex }], stageId }; stageId is the stage the user confirmed, or null.
const SAME_BANNER_MS = 15000;

export function createDetectionQueue({ now = Date.now } = {}) {
    const waiting = new Map();
    const lastSeen = new Map();

    return {
        /** Returns the new detection, or null when the same banner was just read or already waits for an answer. */
        add(targets) {
            const at = now();
            const banner = targets.map((target) => target.key).sort((a, b) => a - b).join('-');
            const recent = at - (lastSeen.get(banner) ?? -Infinity) < SAME_BANNER_MS;
            lastSeen.set(banner, at);
            if (recent || [...waiting.values()].includes(banner)) return null;
            // The same achievement can come back for its next stage, so the time is part of the id.
            const id = `${banner}-${at}`;
            waiting.set(id, banner);
            return { id, at, targets, stageId: null };
        },

        remove: (id) => waiting.delete(id),

        ids: () => [...waiting.keys()],
    };
}

/**
 * The stages a detection can stand for that are still open: [{ item, stageIndex }]. Empty when everything is done already.
 * The banner does not say which stage it is, so every open one is a choice, the earliest first.
 */
export function openChoices(targets, catalog, progress) {
    return targets.flatMap(({ key, stageIndex }) => {
        const item = catalog.itemByKey.get(key);
        return (item?.stages ?? [])
            .filter((stage) => !progress.isDone(stage.id) && (stageIndex === null || stage.index === stageIndex))
            .map((stage) => ({ item, stageIndex: stage.index }));
    });
}
