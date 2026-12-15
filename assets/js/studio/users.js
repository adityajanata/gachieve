// Users (PRD 5.7, 5.9, API 5.1): roles, disable and delete. An Administrator cannot act on their own account.
// A table from 768 px; below it one card per user, whose actions sit in a menu.
import { apiGetPage, apiPost } from '../core/api.js';
import { avatar } from '../core/avatar.js';
import { byId, el, icon } from '../core/dom.js';
import { formatNumber, formatPerson, t } from '../core/i18n.js';
import { confirmDanger, openDialog } from '../core/modal.js';
import { toastSuccess } from '../core/toast.js';
import { bootAdmin, renderOnLang } from './shell.js';
import { actionGroup, button, createLoader, dataTable, dateText, emptyState, pagination, runAction, searchField } from './ui.js';

const ROLES = ['traveler', 'contributor', 'administrator'];
const phone = window.matchMedia('(max-width: 767px)');

const { user: me } = await bootAdmin();
const root = byId('adm-root');
const results = el('div', { className: 'adm-results' });
const load = createLoader(results);
const state = { q: '', role: '', active: '', page: 1 };
const totalChip = el('span', { className: 'ui-meta-chip adm-total', attrs: { hidden: true } });

const roleLabel = (role) => t(`role_${role}`);

function select(id, value, options, onChange, ariaLabel) {
    return el('select', {
        className: 'ui-select adm-select',
        attrs: { id, 'aria-label': ariaLabel },
        on: { change: (event) => onChange(event.target.value, event.target) },
    }, options.map(([optionValue, label]) => el('option', {
        text: label,
        attrs: { value: optionValue, selected: optionValue === value },
    })));
}

async function changeRole(row, role, control) {
    const done = await runAction(null, () => apiPost('users', 'set_role', { user_id: row.id, role }));
    if (done) {
        row.role = role;
        toastSuccess(t('roleChanged', { name: formatPerson(row.display_name, row.email), role: roleLabel(role) }));
    } else {
        control.value = row.role;
    }
}

function confirmDisable(row) {
    return confirmDanger({
        title: t('disableTitle'),
        text: t('disableWarning', { name: formatPerson(row.display_name, row.email) }),
        confirmLabel: 'Disable',
    });
}

async function setActive(row, active) {
    if (!active && !await confirmDisable(row)) return;
    if (await runAction(null, () => apiPost('users', 'set_active', { user_id: row.id, active }))) refresh();
}

async function deleteUser(row) {
    const confirmed = await confirmDanger({
        title: t('deleteUserTitle'),
        text: t('deleteUserWarning', { name: formatPerson(row.display_name, row.email) }),
        confirmLabel: 'Delete',
    });
    if (!confirmed) return;
    if (await runAction(null, () => apiPost('users', 'delete', { user_id: row.id }))) {
        toastSuccess(t('deleteUserDone'));
        refresh();
    }
}

/** Role and status in one form. Only what changed is sent; a retry after a failure sends only what is left. */
function openEdit(row) {
    // The agent's role is fixed (Decisions Log 62).
    const roleSelect = row.is_agent
        ? null
        : select('adm-edit-role', row.role, ROLES.map((role) => [role, roleLabel(role)]), () => {}, t('colRole'));
    const activeSelect = select('adm-edit-active', row.is_active ? '1' : '0', [['1', t('userActive')], ['0', t('userDisabled')]], () => {}, t('colStatus'));
    const saveButton = el('button', { className: 'ui-btn ui-btn-primary', text: 'Save', attrs: { type: 'submit' } });
    const field = (label, control) => el('div', { className: 'ui-field' }, [
        el('label', { className: 'ui-label', text: label, attrs: { for: control.id } }),
        control,
    ]);

    async function save(event) {
        event.preventDefault();
        const role = roleSelect?.value ?? row.role;
        const active = activeSelect.value === '1';
        if (role === row.role && active === row.is_active) {
            close();
            return;
        }
        if (row.is_active && !active && !await confirmDisable(row)) return;
        const done = await runAction(saveButton, async () => {
            if (role !== row.role) {
                await apiPost('users', 'set_role', { user_id: row.id, role });
                row.role = role;
            }
            if (active !== row.is_active) {
                await apiPost('users', 'set_active', { user_id: row.id, active });
                row.is_active = active;
            }
        });
        if (done) {
            await close();
            toastSuccess(t('userSaved', { name: formatPerson(row.display_name, row.email) }));
        }
        refresh();
    }

    const close = openDialog({
        title: t('editUserTitle'),
        subtitle: formatPerson(row.display_name, row.email),
        body: el('form', { className: 'ui-form', on: { submit: save } }, [
            roleSelect ? field(t('colRole'), roleSelect) : null,
            field(t('colStatus'), activeSelect),
            saveButton,
        ]),
    });
}

function openActions(row) {
    const item = (iconName, label, action, danger = false) => el('button', {
        className: `ui-menu-item${danger ? ' adm-menu-danger' : ''}`,
        attrs: { type: 'button' },
        on: {
            click: async () => {
                await close();
                action();
            },
        },
    }, [icon(`ph ${iconName}`), el('span', { text: label })]);
    const close = openDialog({
        title: row.display_name,
        subtitle: row.email,
        body: el('div', { className: 'ui-menu-list' }, [
            item('ph-pencil-simple', 'Edit', () => openEdit(row)),
            row.is_active
                ? item('ph-prohibit', 'Disable', () => setActive(row, false), true)
                : item('ph-check-circle', 'Enable', () => setActive(row, true)),
            // The agent is never deleted; Disable is its off switch.
            row.is_agent ? null : item('ph-trash', 'Delete', () => deleteUser(row), true),
        ]),
    });
}

function userCard(row) {
    const meta = (label, value) => el('div', {}, [el('dt', { className: 'adm-muted', text: label }), el('dd', { text: value })]);
    return el('article', { className: 'adm-user-card' }, [
        el('div', { className: 'adm-user-card-head' }, [
            avatar({ name: row.display_name, url: row.avatar_url, size: 40 }),
            el('div', { className: 'adm-stack adm-user-card-id' }, [
                el('span', { className: 'adm-strong', text: row.display_name }),
                el('span', { className: 'adm-muted adm-user-card-email', text: row.email }),
                row.top_badge_title ? el('span', { className: 'ui-meta-chip', text: row.top_badge_title }) : null,
            ]),
            el('span', {
                className: `adm-status adm-status-${row.is_active ? 'active' : 'disabled'}`,
                text: t(row.is_active ? 'userActive' : 'userDisabled'),
            }),
            row.id === me.id ? null : el('button', {
                className: 'ui-icon-btn adm-user-card-menu',
                attrs: { type: 'button', 'aria-haspopup': 'dialog', 'aria-label': `Actions for ${row.display_name}` },
                on: { click: () => openActions(row) },
            }, [icon('ph-bold ph-dots-three-vertical')]),
        ]),
        el('dl', { className: 'adm-user-card-meta' }, [
            meta(t('colRole'), roleLabel(row.role)),
            meta(t('colPoints'), formatNumber(row.points)),
            meta(t('colJoined'), dateText(row.created_at)),
            meta(t('colLastLogin'), dateText(row.last_login_at)),
        ]),
    ]);
}

function renderResults({ items, meta }) {
    totalChip.textContent = t('usersTotal', { count: formatNumber(meta.total) });
    totalChip.hidden = false;
    if (items.length === 0) return emptyState('ph-users', t('usersEmpty'));
    return el('div', { className: 'adm-results' }, [
        phone.matches ? el('div', { className: 'adm-user-cards' }, items.map(userCard)) : dataTable([
            {
                label: t('colUser'),
                render: (row) => el('div', { className: 'adm-user' }, [
                    avatar({ name: row.display_name, url: row.avatar_url, size: 32 }),
                    el('div', { className: 'adm-stack' }, [
                        el('span', { className: 'adm-user-name' }, [
                            el('span', { className: 'adm-strong', text: row.display_name }),
                            row.top_badge_title ? el('span', { className: 'ui-meta-chip', text: row.top_badge_title }) : null,
                        ]),
                        el('span', { className: 'adm-muted', text: row.email }),
                    ]),
                ]),
            },
            {
                label: t('colRole'),
                // Your own role and the agent's role are fixed (Decisions Log 62).
                render: (row) => (row.id === me.id || row.is_agent
                    ? roleLabel(row.role)
                    : select(`adm-role-${row.id}`, row.role, ROLES.map((role) => [role, roleLabel(role)]), (role, control) => changeRole(row, role, control), t('colRole'))),
            },
            { label: t('colPoints'), render: (row) => formatNumber(row.points) },
            {
                label: t('colStatus'),
                render: (row) => el('div', { className: 'adm-stack' }, [
                    el('span', { text: t(row.is_active ? 'userActive' : 'userDisabled') }),
                    el('span', { className: 'adm-muted', text: t('userJoined', { date: dateText(row.created_at) }) }),
                    el('span', { className: 'adm-muted', text: t('userLastLogin', { date: dateText(row.last_login_at) }) }),
                ]),
            },
            {
                label: t('colActions'),
                render: (row) => (row.id === me.id ? null : actionGroup(
                    button(row.is_active ? 'Disable' : 'Enable', row.is_active ? 'danger' : 'ghost', () => setActive(row, !row.is_active)),
                    // The agent is never deleted; Disable is its off switch.
                    row.is_agent ? null : button('Delete', 'danger', () => deleteUser(row)),
                )),
            },
        ], items),
        pagination(meta, (page) => {
            state.page = page;
            refresh();
        }),
    ]);
}

function refresh() {
    load(() => apiGetPage('users', 'list', state), renderResults);
}

function renderPage() {
    const filterChanged = (key) => (value) => {
        state[key] = value;
        state.page = 1;
        refresh();
    };
    root.replaceChildren(
        el('div', { className: 'adm-toolbar' }, [
            searchField(state.q, t('usersSearch'), filterChanged('q')),
            select('adm-filter-role', state.role, [['', t('allRoles')], ...ROLES.map((role) => [role, roleLabel(role)])], filterChanged('role'), t('colRole')),
            select('adm-filter-active', state.active, [['', t('allStatus')], ['1', t('userActive')], ['0', t('userDisabled')]], filterChanged('active'), t('colStatus')),
        ]),
        results,
    );
    refresh();
}

byId('adm-page-title').after(totalChip);
phone.addEventListener('change', refresh);
renderOnLang(renderPage);
