// The badge form of Points Settings (DESIGN 4.5): every field of one badge, with a live preview of its look.
import { apiPost } from '../core/api.js';
import { badgePill } from '../core/badge.js';
import { checkbox } from '../core/checkbox.js';
import { el, icon } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { openDialog } from '../core/modal.js';
import { toastSuccess } from '../core/toast.js';
import { runAction, searchField } from './ui.js';

const HEX = /^#[0-9a-f]{6}$/i;
const MIN_CONTRAST = 4.5;
const GRADIENT_STEPS = 16;

function token(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function channels(hex) {
    return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}

function luminance(rgb) {
    const [red, green, blue] = rgb.map((value) => {
        const share = value / 255;
        return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** The better text tone and its lowest contrast anywhere on the background. BadgeStyle::contrasts decides the same on the server. */
function bestTone(from, to) {
    const start = channels(from);
    const end = channels(to ?? from);
    const points = Array.from({ length: GRADIENT_STEPS + 1 }, (_, step) => luminance(
        start.map((value, i) => value + (end[i] - value) * (step / GRADIENT_STEPS)),
    ));
    const lowest = (color) => {
        const text = luminance(channels(color));
        return Math.min(...points.map((point) => (Math.max(point, text) + 0.05) / (Math.min(point, text) + 0.05)));
    };
    const dark = lowest(token('--badge-ink'));
    const light = lowest(token('--badge-paper'));
    return dark >= light ? { tone: 'dark', contrast: dark } : { tone: 'light', contrast: light };
}

function field(label, control, help = null) {
    return el('div', { className: 'ui-field' }, [
        el('label', { className: 'ui-label', text: label, attrs: { for: control.id } }),
        control,
        help ? el('p', { className: 'ui-field-help', text: help }) : null,
    ]);
}

function input(id, attrs, className = 'ui-input') {
    return el('input', { className, attrs: { id, ...attrs } });
}

/** A color picker and its hex code, kept equal. value() is null while the code is not a color. */
function colorField(id, label, start, onChange) {
    const picker = input(`${id}-picker`, { type: 'color', value: start, 'aria-label': label }, 'adm-color-picker');
    const code = input(id, { type: 'text', value: start, maxlength: 7, spellcheck: 'false', autocomplete: 'off' });
    picker.addEventListener('input', () => {
        code.value = picker.value.toUpperCase();
        onChange();
    });
    code.addEventListener('input', () => {
        if (HEX.test(code.value.trim())) picker.value = code.value.trim();
        onChange();
    });
    return {
        node: el('div', { className: 'ui-field' }, [
            el('label', { className: 'ui-label', text: label, attrs: { for: id } }),
            el('div', { className: 'adm-color' }, [picker, code]),
        ]),
        value: () => (HEX.test(code.value.trim()) ? code.value.trim().toUpperCase() : null),
    };
}

/** Radio buttons, so the whole grid is one Tab stop and the arrow keys move inside it. */
function iconPicker(icons, selected, onPick) {
    const options = icons.map((name) => {
        const radio = el('input', {
            attrs: { type: 'radio', name: 'adm-badge-icon', value: name, checked: name === selected, 'aria-label': name.replaceAll('-', ' ') },
            on: { change: () => onPick(name) },
        });
        return { name, node: el('label', { className: 'adm-icon-option', attrs: { title: name } }, [radio, icon(`ph-badge ph-${name}`)]) };
    });
    const empty = el('p', { className: 'ui-field-help', text: t('badgeIconEmpty') });
    empty.hidden = true;
    const search = searchField('', t('badgeIconSearch'), (text) => {
        const words = text.toLowerCase().split(/[\s-]+/).filter(Boolean);
        for (const option of options) option.node.hidden = !words.every((word) => option.name.includes(word));
        empty.hidden = options.some((option) => !option.node.hidden);
    });
    // Enter in the search would submit the whole form.
    search.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') event.preventDefault();
    });
    return el('fieldset', { className: 'adm-fieldset' }, [
        el('legend', { className: 'ui-label', text: t('badgeIcon') }),
        search,
        el('div', { className: 'adm-icon-grid' }, options.map((option) => option.node)),
        empty,
    ]);
}

/** A badge without an id is a new one. onSaved runs after the save. */
export function openBadgeEditor(badge, icons, onSaved) {
    let iconName = badge.icon;
    let gradient = badge.color_to !== null;

    const title = input('adm-badge-title', { type: 'text', value: badge.title, maxlength: 100, required: true });
    const key = input('adm-badge-key', { type: 'text', value: badge.badge_key, maxlength: 64, required: true, spellcheck: 'false', autocomplete: 'off' });
    const minPoints = input('adm-badge-points', { type: 'number', value: badge.min_points, min: 0, step: 1, required: true, inputmode: 'numeric' });
    const sortOrder = input('adm-badge-order', { type: 'number', value: badge.sort_order, min: -1000, max: 1000, step: 1, required: true });
    let isActive = badge.is_active;

    const colorFrom = colorField('adm-badge-from', t('badgeColor'), badge.color_from, paint);
    const colorTo = colorField('adm-badge-to', t('badgeColorTo'), badge.color_to ?? badge.color_from, paint);
    const angle = input('adm-badge-angle', { type: 'range', min: 0, max: 360, step: 1, value: badge.gradient_angle }, 'adm-range');
    const angleNumber = input('adm-badge-angle-number', {
        type: 'number', min: 0, max: 360, step: 1, value: badge.gradient_angle, required: true, 'aria-label': t('badgeAngle'),
    }, 'ui-input adm-input-number');
    angle.addEventListener('input', () => {
        angleNumber.value = angle.value;
        paint();
    });
    angleNumber.addEventListener('input', () => {
        angle.value = angleNumber.value;
        paint();
    });
    const gradientFields = el('div', { className: 'adm-badge-fields' }, [
        colorTo.node,
        el('div', { className: 'ui-field' }, [
            el('label', { className: 'ui-label', text: t('badgeAngle'), attrs: { for: angle.id } }),
            el('div', { className: 'adm-angle' }, [angle, angleNumber]),
        ]),
    ]);

    const preview = el('div', { className: 'adm-badge-preview' });
    const errorText = el('span');
    const errorLine = el('p', { className: 'ui-field-error', attrs: { role: 'alert' } }, [icon('ph ph-warning-circle'), errorText]);
    const saveButton = el('button', { className: 'ui-btn ui-btn-primary', text: 'Save', attrs: { type: 'submit' } });

    function showError(message) {
        errorText.textContent = message ?? '';
        errorLine.hidden = !message;
    }

    /** Draws the preview and blocks Save while the look cannot be used. */
    function paint() {
        gradientFields.hidden = !gradient;
        // A hidden field must not stop the form from submitting.
        angleNumber.disabled = !gradient;
        const from = colorFrom.value();
        const to = gradient ? colorTo.value() : null;
        if (from === null || (gradient && to === null)) {
            showError('Enter colors as #RRGGBB, for example #0369A1.');
            saveButton.disabled = true;
            return;
        }
        const { tone, contrast } = bestTone(from, to);
        const look = { title: title.value.trim() || t('badgeNewRow'), icon: iconName, color_from: from, color_to: to, gradient_angle: angle.value, text_tone: tone };
        preview.replaceChildren(badgePill(look), badgePill(look, { small: true }));
        const readable = contrast >= MIN_CONTRAST;
        showError(readable ? null : 'The title would be hard to read on this color. Choose a lighter or darker one.');
        saveButton.disabled = !readable;
    }

    async function save(event) {
        event.preventDefault();
        showError(null);
        const done = await runAction(saveButton, async () => {
            await apiPost('points', 'save_badge', {
                id: badge.id ?? null,
                badge_key: key.value.trim(),
                title: title.value,
                icon: iconName,
                color_from: colorFrom.value(),
                color_to: gradient ? colorTo.value() : null,
                gradient_angle: gradient ? Number(angleNumber.value) : badge.gradient_angle,
                min_points: Number(minPoints.value),
                sort_order: Number(sortOrder.value),
                is_active: isActive,
            });
        }, (error) => {
            const [reason] = Object.values(error.details?.fields ?? {});
            if (reason) showError(reason);
            return Boolean(reason);
        });
        if (!done) return;
        await close();
        toastSuccess(t('settingsSaved'));
        onSaved();
    }

    title.addEventListener('input', paint);
    paint();
    const close = openDialog({
        title: badge.id ? t('badgeEditTitle') : t('badgeNewRow'),
        body: el('form', { className: 'ui-form adm-badge-form', on: { submit: save } }, [
            preview,
            el('div', { className: 'adm-badge-fields' }, [
                field(t('colTitle'), title),
                field(t('colBadgeKey'), key, t('badgeKeyHelp')),
                field(t('colMinPoints'), minPoints),
                field(t('colOrder'), sortOrder),
            ]),
            iconPicker(icons, iconName, (name) => {
                iconName = name;
                paint();
            }),
            colorFrom.node,
            checkbox(t('badgeGradient'), gradient, (checked) => {
                gradient = checked;
                paint();
            }),
            gradientFields,
            checkbox(t('colActive'), isActive, (checked) => {
                isActive = checked;
            }),
            el('div', { className: 'adm-badge-save' }, [errorLine, saveButton]),
        ]),
    });
}

/** What Add Badge starts from: the plain look of a badge nobody has styled yet. */
export function newBadge(sortOrder) {
    return {
        badge_key: '', title: '', icon: 'medal', color_from: token('--badge-default'), color_to: null, gradient_angle: 90,
        min_points: 0, sort_order: sortOrder, is_active: true,
    };
}
