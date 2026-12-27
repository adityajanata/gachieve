// Shared admin pieces, built once (DESIGN 4.5): table, pagination, status chip, button, loading and error panels.
import { el, icon, setButtonLoading } from '../core/dom.js';
import { formatDate, formatNumber, t } from '../core/i18n.js';
import { toastError } from '../core/toast.js';
import { hideTooltips } from '../core/tooltip.js';

const STATUS_LABELS = {
    draft: 'statusDraft',
    pending_review: 'statusPending',
    published: 'statusPublished',
    rejected: 'statusRejected',
    replaced: 'statusReplaced',
};

export function statusChip(status) {
    const node = el('span', { className: `adm-status adm-status-${status}`, text: t(STATUS_LABELS[status] ?? status) });
    node.dataset.i18n = STATUS_LABELS[status] ?? '';
    return node;
}

export function dateText(iso) {
    return iso ? formatDate(new Date(iso)) : '-';
}

export function button(label, variant, onClick, { compact = true, attrs = {} } = {}) {
    return el('button', {
        className: `ui-btn ui-btn-${variant}${compact ? ' adm-btn-compact' : ''}`,
        text: label,
        attrs: { type: 'button', ...attrs },
        on: { click: onClick },
    });
}

/** A ui-check checkbox with an aria label. Returns the input (to read and listen to) and the node to place. */
export function checkbox(checked, label) {
    const input = el('input', { attrs: { type: 'checkbox', 'aria-label': label } });
    input.checked = checked;
    return {
        input,
        node: el('label', { className: 'ui-check' }, [input, el('span', { className: 'ui-check-box' }, [icon('ph-bold ph-check')])]),
    };
}

/**
 * Runs an action with the button in its loading state. Errors become a toast, unless onError(error) returns true
 * because it showed its own. Resolves to true on success.
 */
export async function runAction(trigger, action, onError = null) {
    if (trigger) setButtonLoading(trigger, true);
    try {
        await action();
        return true;
    } catch (error) {
        if (!onError?.(error)) toastError(error.message);
        return false;
    } finally {
        if (trigger?.isConnected) setButtonLoading(trigger, false);
    }
}

/** columns: [{ label, render(row) => node or text, className (cells), headClassName }]. On mobile each row becomes label and value pairs. */
export function dataTable(columns, rows) {
    const cell = (column, row) => {
        const value = column.render(row);
        const td = el('td', { className: column.className, attrs: { 'data-label': column.label } });
        td.append(value ?? '');
        return td;
    };
    return el('div', { className: 'adm-table-wrap' }, [
        el('table', { className: 'adm-table' }, [
            el('thead', {}, [el('tr', {}, columns.map((column) => el('th', { className: column.headClassName, text: column.label, attrs: { scope: 'col' } })))]),
            el('tbody', {}, rows.map((row) => el('tr', {}, columns.map((column) => cell(column, row))))),
        ]),
    ]);
}

/** One number of an adm-stats panel (Dashboard, Analytics). */
export function stat(value, label, detail) {
    return el('div', { className: 'adm-stat' }, [
        el('span', { className: 'ui-text-display', text: formatNumber(value) }),
        el('span', { className: 'adm-stat-label', text: label }),
        detail ? el('span', { className: 'adm-muted', text: detail }) : null,
    ]);
}

export function actionGroup(...buttons) {
    return el('div', { className: 'adm-actions' }, buttons);
}

const PAGE_WINDOW = 2;

/** The first, the last, and PAGE_WINDOW on each side of the current page; null marks a gap. PublicPage::pageNumbers does the same on the server. */
function pageNumbers(page, last) {
    const numbers = [];
    for (let n = 1; n <= last; n++) {
        if (n === 1 || n === last || Math.abs(n - page) <= PAGE_WINDOW) {
            if (numbers.length > 0 && n - numbers[numbers.length - 1] > 1) numbers.push(null);
            numbers.push(n);
        }
    }
    return numbers;
}

/** « ‹ 1 ... 5 6 7 ... n › » (DESIGN 3.13), the same markup as includes/views/public-pagination.php but with buttons. Nothing for a single page. */
export function pagination(meta, onPage) {
    const lastPage = Math.max(1, Math.ceil(meta.total / meta.per_page));
    if (lastPage === 1) return null;
    const step = (target, iconName, label, enabled) => el('button', {
        className: 'ui-page-btn',
        attrs: { type: 'button', 'aria-label': label, disabled: !enabled },
        on: { click: () => onPage(target) },
    }, [icon(`ph ${iconName}`)]);
    const numbers = pageNumbers(meta.page, lastPage).map((page) => (page === null
        ? el('span', { className: 'ui-page-gap', text: '...', attrs: { 'aria-hidden': 'true' } })
        : el('button', {
            className: 'ui-page-btn ui-page-num',
            text: String(page),
            attrs: { type: 'button', 'aria-current': page === meta.page ? 'page' : null },
            on: { click: () => onPage(page) },
        })));
    return el('nav', { className: 'ui-pagination', attrs: { 'aria-label': 'Pagination' } }, [
        step(1, 'ph-caret-double-left', 'First page', meta.page > 1),
        step(meta.page - 1, 'ph-caret-left', 'Previous page', meta.page > 1),
        el('span', { className: 'ui-page-status', text: `${meta.page} / ${lastPage}` }),
        ...numbers,
        step(meta.page + 1, 'ph-caret-right', 'Next page', meta.page < lastPage),
        step(lastPage, 'ph-caret-double-right', 'Last page', meta.page < lastPage),
    ]);
}

const SEARCH_DEBOUNCE_MS = 250;

/** The Studio search box (DESIGN 4.5): calls onSearch with the text once typing pauses. */
export function searchField(value, label, onSearch) {
    let timer = null;
    return el('div', { className: 'trk-search adm-search' }, [
        icon('ph ph-magnifying-glass'),
        el('input', {
            attrs: { type: 'search', value, placeholder: label, 'aria-label': label, autocomplete: 'off' },
            on: {
                input: (event) => {
                    clearTimeout(timer);
                    timer = setTimeout(() => onSearch(event.target.value), SEARCH_DEBOUNCE_MS);
                },
            },
        }),
    ]);
}

export function emptyState(iconName, text) {
    return el('div', { className: 'ui-empty' }, [icon(`ph ${iconName}`), el('p', { text })]);
}

function skeleton() {
    return el('div', { className: 'adm-skeleton', attrs: { 'aria-busy': 'true' } }, Array.from({ length: 5 }, () => el('div', { className: 'ui-skeleton adm-skeleton-row' })));
}

/** Shows a skeleton, then what render returns. A failure shows the reason and a Retry. Stale answers are dropped. */
export function createLoader(container) {
    let token = 0;
    return async function load(fetchData, render, { keepContent = false } = {}) {
        const current = ++token;
        hideTooltips();
        if (!keepContent) container.replaceChildren(skeleton());
        try {
            const data = await fetchData();
            if (current !== token) return;
            hideTooltips();
            container.replaceChildren(render(data));
        } catch (error) {
            if (current !== token) return;
            container.replaceChildren(el('div', { className: 'ui-empty' }, [
                icon('ph ph-warning-circle'),
                el('p', { text: error.message }),
                button('Retry', 'secondary', () => load(fetchData, render), { compact: false }),
            ]));
        }
    };
}
