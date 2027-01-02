// Points Settings (PRD 5.8, API 5.2). Rules and badges are data; changes affect future awards only.
import { apiGet, apiPost } from '../core/api.js';
import { badgePill } from '../core/badge.js';
import { byId, el } from '../core/dom.js';
import { formatNumber, t } from '../core/i18n.js';
import { toastSuccess } from '../core/toast.js';
import { newBadge, openBadgeEditor } from './badge-editor.js';
import { bootAdmin, renderOnLang } from './shell.js';
import { actionGroup, button, checkbox, createLoader, dataTable, runAction } from './ui.js';

await bootAdmin();
const root = byId('adm-root');
const load = createLoader(root);

function numberInput(value, label, min) {
    return el('input', {
        className: 'ui-input adm-input-number',
        attrs: { type: 'number', value, min, step: 1, 'aria-label': label, inputmode: 'numeric' },
    });
}

function rulesTable(rules) {
    const rows = rules.map((rule) => ({
        rule,
        points: numberInput(rule.points, t('colPoints'), 0),
        active: checkbox(rule.is_active, t('colActive')),
    }));
    const saveRule = (row, trigger) => runAction(trigger, async () => {
        await apiPost('points', 'save_rule', {
            event_key: row.rule.event_key,
            points: Number(row.points.value),
            is_active: row.active.input.checked,
        });
        toastSuccess(t('settingsSaved'));
    });
    return dataTable([
        { label: t('colEvent'), render: ({ rule }) => t(`event_${rule.event_key}`) },
        { label: t('colPoints'), render: (row) => row.points },
        { label: t('colActive'), render: (row) => row.active.node },
        { label: t('colActions'), render: (row) => actionGroup(button('Save', 'ghost', (event) => saveRule(row, event.currentTarget))) },
    ], rows);
}

function badgesTable(badges, icons) {
    const edit = (badge) => openBadgeEditor(badge, icons, refresh);
    return el('div', { className: 'adm-results' }, [
        dataTable([
            { label: t('colTitle'), render: (badge) => badgePill(badge) },
            { label: t('colBadgeKey'), render: (badge) => badge.badge_key },
            { label: t('colMinPoints'), render: (badge) => formatNumber(badge.min_points) },
            { label: t('colOrder'), render: (badge) => String(badge.sort_order) },
            { label: t('colStatus'), render: (badge) => t(badge.is_active ? 'colActive' : 'badgeInactive') },
            { label: t('colActions'), render: (badge) => actionGroup(button('Edit', 'ghost', () => edit(badge), { attrs: { 'aria-label': `Edit ${badge.title}` } })) },
        ], badges),
        button('Add Badge', 'secondary', () => edit(newBadge(badges.length + 1)), { compact: false, attrs: { 'aria-haspopup': 'dialog' } }),
    ]);
}

function renderSettings({ rules, badges, badge_icons: icons }) {
    return el('div', { className: 'adm-root' }, [
        el('section', { className: 'adm-section' }, [
            el('h2', { className: 'adm-section-title', text: t('pointRules') }),
            el('p', { className: 'ui-field-help', text: t('pointRulesHint') }),
            rulesTable(rules),
        ]),
        el('section', { className: 'adm-section' }, [
            el('h2', { className: 'adm-section-title', text: t('badgesTitle') }),
            el('p', { className: 'ui-field-help', text: t('badgesHint') }),
            badgesTable(badges, icons),
        ]),
    ]);
}

function refresh() {
    load(() => apiGet('points', 'settings'), renderSettings);
}

renderOnLang(refresh);
