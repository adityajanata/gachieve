// Achievement detection on the tracker (PRD Decisions Log 78, 79, 83): the Auto-Detect button, its guide, a card per detection and the history.
// Nothing is marked until the user presses Confirm.
import { byId, el, icon, primogem, setButtonLoading } from '../core/dom.js';
import { formatDateTime, t } from '../core/i18n.js';
import { openDialog } from '../core/modal.js';
import { createCardStack } from '../core/stack-cards.js';
import { toastError, toastInfo, toastSuccess } from '../core/toast.js';
import { canCapture, startCapture } from './detect-capture.js';
import { createDetectionHistory } from './detect-history.js';
import { createHistoryView, reasonText } from './detect-history-view.js';
import { bannerName } from './detect-match.js';
import { createReader } from './detect-ocr.js';
import { createDetectionQueue, openChoices } from './detect-queue.js';
import { matchName } from './name-match.js';

const HEARTBEAT_MS = 60000;

const stageName = ({ item, stageIndex }) => (item.stages.length > 1 ? `${item.stages[stageIndex].title}, Stage ${stageIndex + 1}` : item.name);

/**
 * getCatalog() is the catalog on screen; loadCatalogs() resolves to every language, since the game's may differ.
 * onConfirm(item, stageIndex) marks the stage the way a click on its checkbox does. onSessionError(error) is told when a
 * save finds the sign-in gone.
 */
export function createDetection({ getCatalog, loadCatalogs, progress, onConfirm, onSessionError }) {
    const button = byId('trk-detect-open');
    const historyButton = byId('trk-detect-history');
    const queue = createDetectionQueue();
    const history = createDetectionHistory({ onChange: () => historyView.refresh(), onSessionError });
    const historyView = createHistoryView({
        history,
        renderDetection: historyRow,
        isRunningHere: (id) => monitor?.sessionId === id,
    });
    const stack = createCardStack({
        render: renderCard,
        labelOf: (id) => t(doneChoice(history.get(id)) ? 'detectDone' : 'detectMaybe'),
        countLabel: (count) => t('detectWaiting', { count }),
        onEscape: dismiss,
    });
    let monitor = null; // { capture, sessionId, heartbeat } while this tab watches the game.

    const choicesOf = ({ targets }) => openChoices(targets, getCatalog(), progress);

    /**
     * What a finished detection stands for, or null while it can still be confirmed. It follows the progress itself,
     * so unmarking the stage later makes the detection open again.
     */
    function doneChoice(detection) {
        const { targets, stageId } = detection;
        const items = targets.map((target) => ({ ...target, item: getCatalog().itemByKey.get(target.key) })).filter(({ item }) => item);
        for (const { item } of items) {
            const stage = item.stages.find(({ id }) => id === stageId);
            if (stage && progress.isDone(stageId)) return { item, stageIndex: stage.index };
        }
        if (items.length === 0 || choicesOf(detection).length > 0) return null;
        const [{ item, stageIndex }] = items;
        return { item, stageIndex: stageIndex ?? item.stages.length - 1 };
    }

    function close(id) {
        const isNew = queue.ids().includes(id);
        queue.remove(id);
        stack.remove(id);
        return isNew;
    }

    function dismiss(id) {
        if (close(id)) toastInfo(t('detectDismissed'));
    }

    function choiceList(id, choices, onPick) {
        return el('fieldset', { className: 'trk-bulk-fieldset' }, [
            el('legend', { className: 'ui-field-help', text: t('detectChoose') }),
            ...choices.map((choice, position) => el('label', { className: 'trk-bulk-radio' }, [
                el('input', {
                    attrs: { type: 'radio', name: `trk-detect-${id}`, checked: position === 0 },
                    on: { change: () => onPick(choice) },
                }),
                el('span', { text: stageName(choice) }),
                el('span', { className: 'trk-bulk-meta', text: choice.item.groupName }),
            ])),
        ]);
    }

    function singleChoice(choice) {
        const { item, stageIndex } = choice;
        const stage = item.stages[stageIndex];
        return el('div', { className: 'trk-detect-single' }, [
            el('h2', { className: 'trk-detect-name', text: stageName(choice) }),
            el('p', { className: 'ui-field-help', text: stage.description }),
            el('p', { className: 'trk-detect-meta' }, [
                el('span', { text: item.groupName }),
                primogem(),
                el('span', { text: String(stage.reward) }),
            ]),
        ]);
    }

    /** A card opened from the history can also be closed without an answer; one that is done can only be closed. */
    function renderCard(id) {
        const detection = history.get(id);
        const done = doneChoice(detection);
        const choices = done ? [done] : choicesOf(detection);
        let [chosen] = choices;
        return el('div', { className: 'trk-detect-card' }, [
            el('div', { className: 'trk-detect-head' }, [
                el('p', { className: 'trk-detect-label' }, [
                    icon(done ? 'ph-fill ph-seal-check' : 'ph-fill ph-seal-question'),
                    el('span', { text: t(done ? 'detectDone' : 'detectMaybe') }),
                ]),
                queue.ids().includes(id) ? null : el('button', {
                    className: 'ui-icon-btn',
                    attrs: { type: 'button', 'aria-label': 'Close' },
                    on: { click: () => close(id) },
                }, [icon('ph ph-x')]),
            ]),
            choices.length > 1
                ? choiceList(id, choices, (choice) => {
                    chosen = choice;
                })
                : singleChoice(chosen),
            el('div', { className: 'trk-detect-actions' }, [
                el('button', {
                    className: 'ui-btn ui-btn-ghost',
                    text: 'Dismiss',
                    attrs: { type: 'button', disabled: Boolean(done) },
                    on: { click: () => dismiss(id) },
                }),
                el('button', {
                    className: 'ui-btn ui-btn-primary',
                    text: 'Confirm',
                    attrs: { type: 'button', disabled: Boolean(done) },
                    on: {
                        click: () => {
                            const { item, stageIndex } = chosen;
                            close(id);
                            history.confirm(id, item.stages[stageIndex].id);
                            onConfirm(item, stageIndex);
                        },
                    },
                }),
            ]),
        ]);
    }

    function historyRow(detection) {
        const done = doneChoice(detection);
        const choices = done ? [done] : choicesOf(detection);
        // An achievement that left the data files has nothing to show.
        if (choices.length === 0) return null;
        const names = choices.length === 1 ? [stageName(choices[0])] : [...new Set(choices.map(({ item }) => item.name))];
        return el('li', {}, [
            el('button', {
                className: 'trk-detect-row',
                attrs: { type: 'button', id: `trk-detect-row-${detection.id}` },
                on: { click: () => stack.has(detection.id) || stack.add(detection.id) },
            }, [
                el('span', { className: 'trk-detect-row-text' }, [
                    el('span', { className: 'trk-detect-row-name', text: names.join(' / ') }),
                    el('span', { className: 'ui-field-help', text: formatDateTime(detection.at) }),
                ]),
                el('span', { className: `trk-detect-status${done ? ' is-done' : ''}` }, [
                    icon(done ? 'ph-fill ph-seal-check' : 'ph ph-seal-question'),
                    el('span', { text: t(done ? 'detectDone' : 'detectOpen') }),
                ]),
            ]),
        ]);
    }

    function handleText(text, catalogs) {
        const name = bannerName(text);
        const targets = name ? matchName(name, catalogs) : [];
        if (choicesOf({ targets }).length === 0) return;
        const detection = queue.add(targets);
        if (detection === null) return;
        history.add(detection);
        stack.add(detection.id);
    }

    function paintButton() {
        button.replaceChildren(icon(monitor ? 'ph-fill ph-stop-circle' : 'ph ph-scan'), el('span', { text: monitor ? 'Stop' : 'Auto-Detect' }));
        button.setAttribute('aria-label', monitor ? 'Stop detecting' : 'Auto-Detect');
    }

    /** Ends this tab's monitor and records why. Resolves once the reason is saved, or is kept for later. */
    function finish(reason, { silent = false } = {}) {
        if (!monitor) return Promise.resolve();
        const { capture, sessionId, heartbeat } = monitor;
        monitor = null;
        clearInterval(heartbeat);
        capture.stop();
        paintButton();
        if (reason === 'load_failed') toastError('Could not load text recognition. Please try again.');
        else if (!silent) toastInfo(t('detectStopped', { reason: reasonText(reason) }));
        return history.endSession(sessionId, reason);
    }

    async function start() {
        // The model loads beside the browser's picker, so it is usually ready by the time a window is chosen.
        const preparing = Promise.all([createReader(), loadCatalogs()]);
        const closeReader = () => preparing.then(([reader]) => reader.close()).catch(() => {});
        let current = null;
        let endReason = null;

        try {
            const capture = await startCapture({
                onBanner: async (canvas) => {
                    const [reader, catalogs] = await preparing;
                    const text = await reader.read(canvas);
                    // A banner still being read when the monitor stops is left out, so it cannot land in another account.
                    if (monitor === current) handleText(text, catalogs);
                },
                onEnd: (reason) => {
                    endReason = reason;
                    closeReader();
                    if (current !== null && monitor === current) finish(reason);
                },
            });
            const sessionId = history.startSession();
            current = { capture, sessionId, heartbeat: setInterval(() => history.touchSession(sessionId), HEARTBEAT_MS) };
        } catch (error) {
            closeReader();
            // Closing the browser's picker is a choice, not an error.
            if (error.name !== 'NotAllowedError') toastError('Could not capture the screen.');
            return;
        }
        monitor = current;
        if (endReason) {
            finish(endReason);
            return;
        }

        setButtonLoading(button, true);
        let ready = true;
        try {
            await preparing;
        } catch (error) {
            console.error(error);
            ready = false;
        }
        setButtonLoading(button, false);
        paintButton();
        if (monitor !== current) return;
        if (ready) toastSuccess(t('detectStarted'));
        else finish('load_failed');
    }

    function openGuide() {
        const startButton = el('button', {
            className: 'ui-btn ui-btn-primary',
            text: 'Start Monitor',
            attrs: { type: 'button' },
            on: {
                click: () => {
                    closeGuide();
                    start();
                },
            },
        });
        const closeGuide = openDialog({
            title: t('detectTitle'),
            body: el('div', { className: 'trk-detect-guide' }, [
                el('p', { className: 'trk-bulk-hint', text: t('detectIntro') }),
                el('figure', { className: 'trk-detect-example' }, [
                    el('img', { attrs: { src: 'assets/img/detect-example.webp', alt: t('detectExampleAlt'), width: 1344, height: 756, decoding: 'async' } }),
                    el('figcaption', { className: 'ui-field-help', text: t('detectExample') }),
                ]),
                el('ol', { className: 'trk-bulk-steps' }, ['detectStep1', 'detectStep2', 'detectStep3', 'detectStep4'].map((key) => el('li', { text: t(key) }))),
                el('div', { className: 'ui-banner ui-banner-info', attrs: { role: 'note' } }, [icon('ph-fill ph-info'), el('p', { text: t('detectPrivacy') })]),
            ]),
            footer: el('div', { className: 'trk-detect-actions' }, [startButton]),
        });
    }

    if (canCapture()) {
        byId('trk-detect-tools').hidden = false;
        button.addEventListener('click', () => {
            if (monitor) finish('manual');
            else if (getCatalog()) openGuide();
        });
        historyButton.addEventListener('click', () => {
            if (getCatalog()) historyView.open();
        });
        // The tab closes, reloads or goes to another page. A crash never gets here; its session counts as lost instead.
        window.addEventListener('pagehide', () => finish('page_closed', { silent: true }));
    }

    return {
        /** After the language, the account or the progress changed: drop new cards that are done already and redraw the rest. */
        refresh() {
            queue.ids().filter((id) => doneChoice(history.get(id))).forEach(close);
            stack.refresh();
            historyView.refresh();
        },

        useCloud: history.useCloud,

        /** Before the server ends the session, so the reason still reaches the account. */
        beforeSignOut: () => finish('signed_out'),

        /** The account is gone from this page: its monitor, cards and history leave with it. */
        useGuest(options) {
            finish('signed_out', { silent: true });
            stack.ids().forEach(close);
            history.useGuest(options);
        },
    };
}
