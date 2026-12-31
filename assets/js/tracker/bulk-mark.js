// Bulk Mark drawer (DESIGN 4.2): input, the Inquiry report, Apply, and the backup actions.
import { checkbox } from '../core/checkbox.js';
import { el, icon, setButtonLoading } from '../core/dom.js';
import { formatDate, formatNumber, t } from '../core/i18n.js';
import { openDialog } from '../core/modal.js';
import { toastError, toastSuccess } from '../core/toast.js';
import { MODE_JSON, MODE_NAME, runInquiry, stageIdsToApply, unresolvedInput } from './bulk-inquiry.js';

// Plain Markdown the owner edits by hand, so it is a file of its own instead of a JS string (backticks need no escaping).
const PROMPT_URL = 'assets/js/tracker/bulk-prompt.md';
let promptRequest = null;

/** Example recording for step 1 of the JSON guide: 960px, 30 fps, no audio, about 2 MB. */
const GUIDE_VIDEO_URL = 'assets/img/select-achievements.mp4';

/**
 * Step 1's example clip. It loops muted with no controls, like an animated picture, and only
 * downloads when the drawer opens. With reduced motion preferred it waits for Play instead.
 */
function guideVideo() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const video = el('video', {
        attrs: {
            src: GUIDE_VIDEO_URL,
            autoplay: !reduce,
            loop: true,
            playsinline: true,
            controls: reduce,
            preload: reduce ? 'metadata' : 'auto',
            'aria-hidden': reduce ? null : 'true',
        },
    });
    // Autoplay is allowed only while muted, and the muted attribute set from script does not mute.
    video.muted = true;
    return el('div', { className: 'ui-video trk-bulk-video' }, [video]);
}

/** Loads the AI prompt once per page. A failed load is forgotten, so the next drawer opening tries again. */
function loadPrompt() {
    promptRequest ??= fetch(PROMPT_URL).then((response) => {
        if (!response.ok) throw new Error(`Prompt request failed: ${response.status}`);
        return response.text();
    }).catch((error) => {
        promptRequest = null;
        throw error;
    });
    return promptRequest;
}

const SAMPLE_JSON = `[
  { "name": "Lilin Menyala di Tengah Angin", "stage": 2 },
  { "name": "Petualang Belantara Berkilauan", "stage": 3 }
]`;
const OPEN_FOUND_LIMIT = 20;

// The draft survives closing the drawer, so a stray backdrop click loses nothing.
const draft = { mode: MODE_JSON, text: '' };

function resultLine(primary, secondary) {
    return el('li', { className: 'trk-bulk-item' }, [
        el('span', { text: primary }),
        secondary ? el('span', { className: 'trk-bulk-meta', text: secondary }) : null,
    ]);
}

async function copyLines(lines) {
    try {
        await navigator.clipboard.writeText(lines.join('\n'));
        toastSuccess('Copied.');
    } catch {
        toastError('Could not copy. Select the text and copy it by hand.');
    }
}

function resultGroup({ iconClass, tone, title, count, open, hint, copyText, children }) {
    return el('details', { className: `trk-bulk-group trk-bulk-${tone}`, attrs: { open } }, [
        el('summary', { className: 'trk-bulk-summary' }, [
            icon(`${iconClass} trk-bulk-icon`),
            el('span', { className: 'trk-bulk-title', text: title }),
            el('span', { className: 'trk-bulk-count', text: formatNumber(count) }),
        ]),
        el('div', { className: 'trk-bulk-body' }, [
            hint ? el('p', { className: 'trk-bulk-hint', text: hint }) : null,
            el('ul', { className: 'trk-bulk-list' }, children),
            copyText ? el('button', {
                className: 'ui-btn ui-btn-ghost trk-bulk-copy',
                text: 'Copy',
                attrs: { type: 'button' },
                on: { click: () => copyLines(copyText) },
            }) : null,
        ]),
    ]);
}


/** Numbered steps for the JSON tab: record, ask an AI with the prompt (step 2 holds it, with Copy), paste, Check, Apply. */
function jsonGuide() {
    const prompt = el('textarea', {
        className: 'ui-textarea trk-bulk-prompt',
        attrs: { id: 'trk-bulk-prompt', rows: 6, readonly: true, spellcheck: 'false' },
    });
    const copyButton = el('button', {
        className: 'ui-btn ui-btn-secondary',
        text: 'Copy prompt',
        attrs: { type: 'button', disabled: true },
        on: { click: () => copyLines([prompt.value]) },
    });
    const loadError = el('p', { className: 'ui-field-error', attrs: { hidden: true } }, [
        icon('ph ph-warning-circle'),
        el('span', { text: 'Could not load the prompt. Close and open Bulk Mark to try again.' }),
    ]);
    setButtonLoading(copyButton, true);
    loadPrompt().then((text) => {
        prompt.value = text;
        setButtonLoading(copyButton, false);
    }, () => {
        setButtonLoading(copyButton, false);
        copyButton.disabled = true;
        loadError.hidden = false;
    });
    const promptField = el('div', { className: 'ui-field' }, [
        el('label', { className: 'ui-label', text: t('bulkPromptLabel'), attrs: { for: 'trk-bulk-prompt' } }),
        prompt,
        loadError,
        el('div', { className: 'trk-bulk-actions' }, [copyButton]),
    ]);
    const step = (key, extra = null) => el('li', {}, [el('span', { text: t(key) }), extra]);
    return el('section', { className: 'trk-bulk-guide' }, [
        el('h3', { className: 'trk-bulk-heading', text: t('bulkGuideTitle') }),
        el('ol', { className: 'trk-bulk-steps' }, [
            step('bulkGuideStep1', guideVideo()),
            step('bulkGuideStep2', promptField),
            step('bulkGuideStep3'),
            step('bulkGuideStep4'),
        ]),
    ]);
}

/** onApply(stageIds, leftCount) saves and resolves to whether it worked. leftCount is how many items stay in the input. */
export function openBulkMark({ catalog, loadOther, progress, maxItems, onApply, onUndo, onImport, onExport }) {
    let report = null;
    let close = () => {};

    const hint = el('p', { className: 'trk-bulk-hint', text: t('bulkHintName') });
    const guide = jsonGuide();
    const textarea = el('textarea', {
        className: 'ui-textarea',
        attrs: { id: 'trk-bulk-input', rows: 8, spellcheck: 'false', 'aria-describedby': 'trk-bulk-format' },
    });
    const textareaLabel = el('label', { className: 'ui-label', attrs: { for: 'trk-bulk-input' } });
    const example = el('pre', { className: 'trk-bulk-example', attrs: { id: 'trk-bulk-format' } });
    const inputError = el('p', { className: 'ui-field-error', attrs: { hidden: true } });
    const reportNode = el('div', { className: 'trk-bulk-report', attrs: { 'aria-live': 'polite' } });
    const footSummary = el('p', { className: 'trk-bulk-foot-summary' });

    const applyButton = el('button', {
        className: 'ui-btn ui-btn-primary',
        text: 'Apply',
        attrs: { type: 'button', disabled: true },
        on: {
            click: apply,
        },
    });

    function refreshFooter() {
        const count = report ? stageIdsToApply(report, progress).length : 0;
        applyButton.disabled = count === 0;
        footSummary.textContent = report ? t('bulkWillMark', { count: formatNumber(count) }) : '';
    }

    /** The input must not change while it is saved, since what is left of it replaces the draft. */
    function setSaving(saving) {
        setButtonLoading(applyButton, saving);
        textarea.readOnly = saving;
        [checkButton, sampleButton, ...modeButtons].forEach((button) => {
            button.disabled = saving;
        });
    }

    async function apply() {
        const ids = report ? stageIdsToApply(report, progress) : [];
        if (ids.length === 0) return;
        const left = unresolvedInput(report);
        setSaving(true);
        const saved = await onApply(ids, left.count);
        setSaving(false);
        if (!saved) {
            refreshFooter();
            applyButton.focus();
            return;
        }
        draft.text = left.text;
        close();
    }

    function clearReport() {
        report = null;
        reportNode.replaceChildren();
        inputError.hidden = true;
        refreshFooter();
    }

    function showInputError(message) {
        inputError.replaceChildren(icon('ph ph-warning-circle'), el('span', { text: message }));
        inputError.hidden = false;
    }

    /** Picks the stage to mark up to. target is a match or a candidate; onPick() runs once its stage has changed. */
    function stageSelect(target, onPick = () => {}) {
        const { item } = target;
        if (item.stages.length === 1) return null;
        return el('select', {
            className: 'ui-select trk-bulk-stage',
            attrs: { 'aria-label': `${item.name}, Stage` },
            on: {
                change: (event) => {
                    target.stage = Number(event.target.value);
                    onPick();
                    refreshFooter();
                },
            },
        }, item.stages.map((stage, index) => el('option', {
            text: progress.isDone(stage.id) ? t('bulkStageDone', { stage: index + 1 }) : `Stage ${index + 1}`,
            attrs: { value: index + 1, selected: index + 1 === target.stage },
        })));
    }

    /** A found achievement: unchecking leaves it out, and the stage can be corrected. */
    function matchEntry(match) {
        const select = stageSelect(match);
        return el('li', { className: 'trk-bulk-pick' }, [
            checkbox(match.item.name, match.included, (checked) => {
                match.included = checked;
                if (select) select.disabled = !checked;
                refreshFooter();
            }),
            select,
        ]);
    }

    /** An achievement already done up to its stage. A higher stage can still be picked while one is open. */
    function doneEntry(match) {
        if (progress.isItemDone(match.item)) return resultLine(match.item.name);
        return el('li', { className: 'trk-bulk-pick' }, [el('span', { text: match.item.name }), stageSelect(match)]);
    }

    /** One name with its candidates as radio options. noneLabel adds an option that leaves the name unresolved. */
    function choiceEntry(entry, { group, noneLabel }) {
        const name = `trk-bulk-${group}-${entry.order}`;
        const option = (choice, label, meta) => {
            const radio = el('input', {
                attrs: { type: 'radio', name },
                on: {
                    change: () => {
                        entry.choice = choice;
                        refreshFooter();
                    },
                },
            });
            // Correcting the stage of a candidate picks it too.
            const select = choice && stageSelect(choice, () => {
                radio.checked = true;
                entry.choice = choice;
            });
            return el('div', { className: 'trk-bulk-pick' }, [
                el('label', { className: 'trk-bulk-radio' }, [
                    radio,
                    el('span', { className: 'trk-bulk-option' }, [
                        el('span', { text: label }),
                        meta ? el('span', { className: 'trk-bulk-meta', text: meta }) : null,
                    ]),
                ]),
                select,
            ]);
        };
        // The alias only tells equal names apart.
        const isShared = ({ item }) => entry.candidates.some((other) => other.item !== item && other.item.name === item.name);
        const options = entry.candidates.map((candidate) => option(
            candidate,
            (isShared(candidate) ? candidate.item.alias : null) ?? candidate.item.name,
            candidate.item.groupName,
        ));
        if (noneLabel) options.push(option(null, noneLabel));
        return el('li', {}, [
            el('fieldset', { className: 'trk-bulk-fieldset' }, [
                el('legend', { className: 'trk-bulk-legend', text: entry.input }),
                ...options,
            ]),
        ]);
    }

    function renderReport() {
        const groups = [];
        if (report.found.length > 0) {
            groups.push(resultGroup({
                iconClass: 'ph-fill ph-check-circle',
                tone: 'accent',
                title: t('bulkFound'),
                count: report.found.length,
                open: report.found.length <= OPEN_FOUND_LIMIT,
                hint: t('bulkFoundHint'),
                children: report.found.map(matchEntry),
            }));
        }
        if (report.ambiguous.length > 0) {
            groups.push(resultGroup({
                iconClass: 'ph-fill ph-warning',
                tone: 'warning',
                title: t('bulkAmbiguous'),
                count: report.ambiguous.length,
                open: true,
                children: report.ambiguous.map((entry) => choiceEntry(entry, { group: 'ambiguous' })),
            }));
        }
        if (report.suggested.length > 0) {
            groups.push(resultGroup({
                iconClass: 'ph-fill ph-seal-question',
                tone: 'warning',
                title: t('bulkSuggested'),
                count: report.suggested.length,
                open: true,
                children: report.suggested.map((entry) => choiceEntry(entry, { group: 'suggested', noneLabel: t('bulkNoneOfThese') })),
            }));
        }
        if (report.notFound.length > 0) {
            groups.push(resultGroup({
                iconClass: 'ph-fill ph-warning-circle',
                tone: 'danger',
                title: t('bulkNotFound'),
                count: report.notFound.length,
                open: true,
                copyText: report.notFound.map((entry) => entry.input),
                children: report.notFound.map((entry) => resultLine(entry.input, `Line ${entry.line}`)),
            }));
        }
        if (report.invalid.length > 0) {
            groups.push(resultGroup({
                iconClass: 'ph-fill ph-warning-circle',
                tone: 'danger',
                title: t('bulkInvalid'),
                count: report.invalid.length,
                open: true,
                copyText: report.invalid.map((entry) => (entry.line ? `Line ${entry.line}: ${entry.message}` : entry.message)),
                children: report.invalid.map((entry) => resultLine(entry.message, entry.line ? `Line ${entry.line}` : null)),
            }));
        }
        if (report.alreadyDone.length > 0) {
            groups.push(resultGroup({
                iconClass: 'ph ph-seal-check',
                tone: 'muted',
                title: t('bulkAlreadyDone'),
                count: report.alreadyDone.length,
                open: false,
                children: report.alreadyDone.map(doneEntry),
            }));
        }
        reportNode.replaceChildren(...groups);
        if (report.fallbackFailed) reportNode.prepend(el('p', { className: 'trk-bulk-hint', text: t('bulkFallbackFailed') }));
        refreshFooter();
    }

    async function check() {
        clearReport();
        if (!textarea.value.trim()) {
            showInputError('Enter at least one item.');
            return;
        }
        setButtonLoading(checkButton, true);
        const mode = draft.mode;
        const text = textarea.value;
        const result = await runInquiry({ mode, text, catalog, loadOther, progress, maxItems });
        setButtonLoading(checkButton, false);
        // Edited while it was checked: the report would describe the old input.
        if (draft.mode !== mode || textarea.value !== text) return;
        if (result.tooMany) {
            showInputError(`Too many items. The maximum is ${formatNumber(maxItems)}. Nothing was processed.`);
            return;
        }
        report = result;
        renderReport();
    }

    const checkButton = el('button', {
        className: 'ui-btn ui-btn-secondary',
        text: 'Check',
        attrs: { type: 'button' },
        on: { click: check },
    });

    const sampleButton = el('button', {
        className: 'ui-btn ui-btn-ghost',
        text: 'Use sample',
        attrs: { type: 'button' },
        on: {
            click: () => {
                textarea.value = SAMPLE_JSON;
                draft.text = SAMPLE_JSON;
                clearReport();
                refreshSample();
                textarea.focus();
            },
        },
    });

    /** The sample would replace what is in the box, so it is only offered while the box is empty. */
    function refreshSample() {
        sampleButton.hidden = draft.mode !== MODE_JSON || textarea.value.trim() !== '';
    }

    textarea.addEventListener('input', () => {
        draft.text = textarea.value;
        clearReport();
        refreshSample();
    });

    const modeButtons = [
        [MODE_JSON, 'By name + stage (JSON)'],
        [MODE_NAME, 'By name'],
    ].map(([mode, label]) => el('button', {
        text: label,
        attrs: { type: 'button', 'data-mode': mode },
        on: {
            click: () => {
                draft.mode = mode;
                applyMode();
                clearReport();
            },
        },
    }));

    function applyMode() {
        const json = draft.mode === MODE_JSON;
        modeButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.mode === draft.mode)));
        hint.hidden = json;
        guide.hidden = !json;
        textareaLabel.textContent = t(json ? 'bulkInputJson' : 'bulkInputName');
        example.textContent = json ? SAMPLE_JSON : t('bulkExampleName');
        textarea.classList.toggle('ui-textarea-mono', json);
        refreshSample();
    }

    function lastActionSection() {
        const last = progress.lastBulk();
        if (!last) return null;
        return el('section', { className: 'trk-bulk-section' }, [
            el('h3', { className: 'trk-bulk-heading', text: t('bulkLastAction') }),
            el('p', {
                className: 'trk-bulk-hint',
                text: t('bulkLastActionDetail', { count: formatNumber(last.count), date: formatDate(last.createdAt) }),
            }),
            el('button', {
                className: 'ui-btn ui-btn-secondary',
                text: 'Undo',
                attrs: { type: 'button' },
                on: {
                    click: () => {
                        close();
                        onUndo();
                    },
                },
            }),
        ]);
    }

    function backupSection() {
        const fileInput = el('input', {
            attrs: { type: 'file', accept: '.json,application/json', hidden: true, 'aria-label': 'Import file' },
            on: {
                change: async (event) => {
                    const [file] = event.target.files;
                    event.target.value = '';
                    if (file && await onImport(file)) close();
                },
            },
        });
        return el('section', { className: 'trk-bulk-section' }, [
            el('h3', { className: 'trk-bulk-heading', text: t('bulkBackup') }),
            el('p', { className: 'trk-bulk-hint', text: t('bulkBackupHint') }),
            el('div', { className: 'trk-bulk-actions' }, [
                el('button', { className: 'ui-btn ui-btn-secondary', text: 'Export', attrs: { type: 'button' }, on: { click: onExport } }),
                el('button', {
                    className: 'ui-btn ui-btn-secondary',
                    text: 'Import',
                    attrs: { type: 'button' },
                    on: { click: () => fileInput.click() },
                }),
                fileInput,
            ]),
        ]);
    }

    textarea.value = draft.text;
    applyMode();

    const body = el('div', { className: 'trk-bulk' }, [
        el('div', { className: 'ui-segmented', attrs: { role: 'group', 'aria-label': t('bulkMode') } }, modeButtons),
        hint,
        guide,
        el('div', { className: 'ui-field' }, [textareaLabel, textarea, inputError, example]),
        el('div', { className: 'trk-bulk-actions' }, [checkButton, sampleButton]),
        reportNode,
        lastActionSection(),
        backupSection(),
    ]);

    close = openDialog({
        title: 'Bulk Mark',
        kind: 'drawer',
        body,
        footer: el('div', { className: 'trk-bulk-foot' }, [footSummary, applyButton]),
    });
}
