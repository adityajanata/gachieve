// The history dialog of Auto-Detect (DESIGN 3.15): detections in one tab, monitor sessions in the other.
import { byId, el, icon } from '../core/dom.js';
import { formatDate, formatDateTime, formatNumber, formatTime, t } from '../core/i18n.js';
import { openDialog } from '../core/modal.js';
import { segmented } from '../core/segmented.js';

const MINUTE_MS = 60000;

function durationText(ms) {
    const minutes = Math.floor(ms / MINUTE_MS);
    if (minutes < 1) return t('detectUnderMinute');
    if (minutes < 60) return t('detectMinutes', { minutes });
    return t('detectHours', { hours: formatNumber(Math.floor(minutes / 60)), minutes: minutes % 60 });
}

function rangeText(start, end) {
    if (end === null) return formatDateTime(start);
    const sameDay = formatDate(start) === formatDate(end);
    return `${formatDateTime(start)} - ${sameDay ? formatTime(end) : formatDateTime(end)}`;
}

/** Why a session is over, in the reader's language. */
export const reasonText = (reason) => t(`detectReason_${reason}`);

/** renderDetection(detection) builds one row, or null. isRunningHere(id) knows this tab's own session. */
export function createHistoryView({ history, renderDetection, isRunningHere }) {
    const list = el('ul', { className: 'trk-detect-history' });
    const hint = el('p', { className: 'ui-field-help' });
    const notes = el('div', { className: 'trk-detect-notes', attrs: { role: 'status' } });
    let tab = 'detections';
    let loading = false;
    let failed = false;

    function sessionRow(session) {
        const lost = !isRunningHere(session.id) && history.isLost(session);
        const running = !session.endedAt && !lost;
        const end = lost ? session.lastSeenAt : session.endedAt;
        const reason = lost ? 'lost' : session.reason;
        let iconClasses = 'ph ph-warning-circle';
        if (running) iconClasses = 'ph-fill ph-scan';
        else if (reason === 'manual') iconClasses = 'ph ph-stop-circle';
        return el('li', { className: 'trk-detect-session' }, [
            el('span', { className: 'trk-detect-row-text' }, [
                el('span', { className: 'trk-detect-row-name', text: rangeText(session.startedAt, running ? null : end) }),
                el('span', { className: 'ui-field-help', text: durationText((running ? Date.now() : end) - session.startedAt) }),
            ]),
            el('span', { className: `trk-detect-status${running ? ' is-done' : ''}` }, [
                icon(iconClasses),
                el('span', { text: running ? t('detectRunning') : reasonText(reason) }),
            ]),
        ]);
    }

    function emptyRow() {
        if (loading) return el('li', { className: 'ui-skeleton trk-detect-skeleton', attrs: { 'aria-hidden': 'true' } });
        return el('li', { className: 'ui-empty' }, [
            icon('ph ph-clock-counter-clockwise'),
            el('p', { text: t(tab === 'detections' ? 'detectHistoryEmpty' : 'detectSessionsEmpty') }),
        ]);
    }

    const note = (text) => el('div', { className: 'ui-banner ui-banner-warning' }, [icon('ph ph-warning'), el('p', { text })]);

    function render() {
        const focusedId = list.contains(document.activeElement) ? document.activeElement.id : null;
        const rows = (tab === 'detections' ? history.detections().map(renderDetection) : history.sessions().map(sessionRow)).filter(Boolean);
        hint.textContent = t(`${tab === 'detections' ? 'detectHistoryHint' : 'detectSessionsHint'}${history.isCloud() ? 'Account' : ''}`);
        const unsaved = history.unsavedCount();
        const texts = [
            failed ? t('detectHistoryFailed') : null,
            unsaved > 0 ? t('detectUnsaved', { count: formatNumber(unsaved) }) : null,
        ].filter(Boolean);
        notes.replaceChildren(...texts.map(note));
        notes.hidden = texts.length === 0;
        list.replaceChildren(...(rows.length > 0 ? rows : [emptyRow()]));
        if (focusedId) byId(focusedId)?.focus();
    }

    async function load() {
        loading = history.isCloud();
        failed = false;
        render();
        try {
            await history.load();
        } catch (error) {
            console.error(error);
            failed = true;
        }
        loading = false;
        if (list.isConnected) render();
    }

    return {
        open() {
            tab = 'detections';
            openDialog({
                title: t('detectHistory'),
                body: el('div', { className: 'trk-detect-log' }, [
                    segmented({
                        label: t('detectHistory'),
                        options: [['detections', t('detectTabDetections')], ['sessions', t('detectTabSessions')]],
                        value: tab,
                        onPick: (next) => {
                            tab = next;
                            render();
                        },
                    }),
                    hint,
                    notes,
                    list,
                ]),
            });
            load();
        },

        /** After the history, the language or the progress changed. */
        refresh() {
            if (list.isConnected) render();
        },
    };
}
