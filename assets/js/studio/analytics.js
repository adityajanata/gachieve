// Analytics (PRD Decisions Log 88, API 5.3): tutorial views per language and the on-page search quality of each tutorial.
import { apiGetPage } from '../core/api.js';
import { byId, el, icon } from '../core/dom.js';
import { formatDate, formatNumber, t } from '../core/i18n.js';
import { segmented } from '../core/segmented.js';
import { bootAdmin, renderOnLang } from './shell.js';
import { createLoader, dataTable, emptyState, pagination, searchField, stat } from './ui.js';

const PERIODS = [7, 30, 90];
const CUSTOM = 'custom';
/** Same limit as AnalyticsService on the server. */
const MAX_DAYS = 366;
/** A longer period shows one bar per week, because daily bars would be thinner than a pixel on a phone. */
const DAILY_BARS_MAX = 92;
const DAY_MS = 86400000;
const SORTS = [
    ['views', 'analyticsSortViews'],
    ['views_id', 'analyticsSortViewsId'],
    ['views_en', 'analyticsSortViewsEn'],
    ['seo', 'analyticsSortSeo'],
];
const SEO_ICONS = { good: 'ph-check-circle', fair: 'ph-warning', poor: 'ph-warning-circle' };

await bootAdmin();
const root = byId('adm-root');
const overview = el('div', { className: 'adm-results' });
const results = el('div', { className: 'adm-results' });
const load = createLoader(results);
// days, or from and to for a custom period; apiGetPage leaves out the null ones.
const state = { days: 30, from: null, to: null, q: '', sort: 'views', page: 1 };
/** What the period controls show. Custom opens the date fields; the numbers change on Apply. */
const picker = { mode: 30, from: '', to: '' };

/** A UTC day from the server. Noon keeps the same date in the reader's own time zone. */
function dayText(date) {
    return formatDate(new Date(`${date}T12:00:00Z`));
}

/** "1 Des 2026 - 7 Des 2026", or one date when both ends are the same day. */
function rangeText(from, to) {
    return from === to ? dayText(from) : `${dayText(from)} - ${dayText(to)}`;
}

/** Today as the server counts days, moved by offset days. */
function utcDay(offset = 0) {
    return new Date(Date.now() + offset * DAY_MS).toISOString().slice(0, 10);
}

/** The bars of the chart: one per day, or one per 7 days from the first day of a long period. */
function chartBars(daily) {
    const size = daily.length > DAILY_BARS_MAX ? 7 : 1;
    const bars = [];
    for (let start = 0; start < daily.length; start += size) {
        const days = daily.slice(start, start + size);
        bars.push({
            label: rangeText(days[0].date, days[days.length - 1].date),
            views: days.reduce((sum, day) => sum + day.views, 0),
        });
    }
    return bars;
}

function viewsText(count) {
    return t('analyticsViewsCount', { count: formatNumber(count) });
}

/** Pointing at a bar names it above the chart; the table below it holds the same numbers. */
function viewsChart(daily, title) {
    const bars = chartBars(daily);
    const max = Math.max(...bars.map((bar) => bar.views));
    if (max === 0) return emptyState('ph-chart-bar', t('analyticsNoViews'));
    const peak = bars.find((bar) => bar.views === max);
    const summary = t('analyticsPeak', { date: peak.label, views: viewsText(max) });
    const readout = el('p', { className: 'adm-muted adm-flush', text: summary });

    const columns = bars.map(({ label, views }) => {
        const fill = el('span', { className: 'adm-chart-bar' });
        fill.style.height = `${(views / max) * 100}%`;
        return el('span', {
            className: 'adm-chart-day',
            on: { pointerenter: () => { readout.textContent = `${label}, ${viewsText(views)}`; } },
        }, [views > 0 ? fill : null]);
    });

    return el('div', { className: 'adm-chart' }, [
        readout,
        el('div', { className: 'adm-chart-plot', attrs: { role: 'img', 'aria-label': `${title}. ${summary}` } }, [
            el('span', { className: 'adm-chart-max', text: formatNumber(max) }),
            el('div', { className: 'adm-chart-days', on: { pointerleave: () => { readout.textContent = summary; } } }, columns),
        ]),
        el('div', { className: 'adm-chart-ends adm-muted' }, [
            el('span', { text: dayText(daily[0].date) }),
            el('span', { text: dayText(daily[daily.length - 1].date) }),
        ]),
        el('details', { className: 'adm-chart-table' }, [
            el('summary', { text: t('analyticsShowTable') }),
            dataTable([
                { label: t('colDate'), render: (bar) => bar.label },
                { label: t('colViews'), render: (bar) => formatNumber(bar.views) },
            ], [...bars].reverse()),
        ]),
    ]);
}

function renderOverview({ totals, daily }) {
    const title = t(daily.length > DAILY_BARS_MAX ? 'analyticsWeekly' : 'analyticsDaily');
    overview.replaceChildren(
        el('section', { className: 'adm-panel adm-stats' }, [
            stat(totals.total, t('analyticsTotal'), rangeText(daily[0].date, daily[daily.length - 1].date)),
            stat(totals.id, t('analyticsLangId')),
            stat(totals.en, t('analyticsLangEn')),
            stat(totals.modal, t('analyticsModal'), t('analyticsPageDetail', { count: formatNumber(totals.page) })),
        ]),
        el('section', { className: 'adm-panel adm-section' }, [
            el('h2', { className: 'adm-section-title', text: title }),
            viewsChart(daily, title),
            el('p', { className: 'ui-field-help adm-flush', text: t('analyticsCountHint') }),
        ]),
    );
}

function viewsCell(views) {
    return el('div', { className: 'adm-stack' }, [
        el('span', { className: 'adm-strong', text: formatNumber(views.total) }),
        el('span', { className: 'adm-muted', text: t('analyticsSources', { modal: formatNumber(views.modal), page: formatNumber(views.page) }) }),
    ]);
}

function seoCell({ level, words, issues }) {
    return el('div', { className: 'adm-stack' }, [
        el('span', { className: `adm-status adm-seo-${level}` }, [icon(`ph ${SEO_ICONS[level]}`), el('span', { text: t(`seo_${level}`) })]),
        ...(issues.length === 0 ? [t('seoWords', { count: formatNumber(words) })] : issues.map((issue) => t(`seo_${issue}`, { count: formatNumber(words) })))
            .map((text) => el('span', { className: 'adm-muted', text })),
    ]);
}

function renderTable(tutorials, meta) {
    if (tutorials.length === 0) return emptyState('ph-chart-bar', t('analyticsEmpty'));
    return el('div', { className: 'adm-results' }, [
        dataTable([
            {
                label: t('colAchievement'),
                render: (row) => el('div', { className: 'adm-stack' }, [
                    el('span', { className: 'adm-strong', text: row.name_id }),
                    el('span', { className: 'adm-muted', text: row.name_en }),
                    el('span', { className: 'adm-muted', text: `ID ${row.achievement_id}` }),
                ]),
            },
            { label: t('colViews'), render: (row) => viewsCell(row.views) },
            { label: t('colViewsId'), render: (row) => formatNumber(row.views.id) },
            { label: t('colViewsEn'), render: (row) => formatNumber(row.views.en) },
            { label: t('colSeoId'), render: (row) => seoCell(row.seo.id) },
            { label: t('colSeoEn'), render: (row) => seoCell(row.seo.en) },
        ], tutorials),
        pagination(meta, (page) => {
            state.page = page;
            refresh();
        }),
    ]);
}

function refresh() {
    load(() => apiGetPage('admin', 'analytics', state), ({ items: report, meta }) => {
        renderOverview(report);
        return renderTable(report.tutorials, meta);
    });
}

/** A new period, search or order starts at the first page. */
function change(values) {
    Object.assign(state, values, { page: 1 });
    refresh();
}

function dateField(name, label) {
    const input = el('input', {
        className: 'ui-input',
        attrs: { type: 'date', required: true, max: utcDay(), value: picker[name] },
        on: { input: () => { picker[name] = input.value; } },
    });
    return { input, node: el('label', { className: 'ui-field' }, [el('span', { className: 'ui-label', text: t(label) }), input]) };
}

/** Why the dates cannot be used, in English like every validation message; null when they are fine. */
function rangeProblem({ from, to }) {
    // An unfinished date reads as empty.
    if (!from || !to) return 'Choose a start and an end date.';
    if (to > utcDay()) return 'The end date is in the future.';
    if (from > to) return 'The start date is after the end date.';
    if ((Date.parse(to) - Date.parse(from)) / DAY_MS + 1 > MAX_DAYS) return `Choose at most ${MAX_DAYS} days.`;
    return null;
}

function customRange() {
    const from = dateField('from', 'analyticsFrom');
    const to = dateField('to', 'analyticsTo');
    const error = el('p', { className: 'ui-field-error', attrs: { hidden: true, role: 'alert' } });
    return el('form', {
        className: 'adm-date-range',
        attrs: { novalidate: true, hidden: picker.mode !== CUSTOM },
        on: {
            submit: (event) => {
                event.preventDefault();
                const problem = rangeProblem(picker);
                error.hidden = problem === null;
                error.replaceChildren(...(problem === null ? [] : [icon('ph ph-warning-circle'), el('span', { text: problem })]));
                if (problem === null) change({ days: null, from: picker.from, to: picker.to });
            },
        },
    }, [from.node, to.node, el('button', { className: 'ui-btn ui-btn-primary', text: 'Apply', attrs: { type: 'submit' } }), error]);
}

/** Custom starts from the dates on screen, so the fields are never empty. */
function pickPeriod(mode) {
    if (mode === CUSTOM && picker.mode !== CUSTOM) {
        Object.assign(picker, { from: utcDay(1 - picker.mode), to: utcDay() });
    }
    picker.mode = mode;
    byId('adm-date-range').replaceChildren(customRange());
    if (mode !== CUSTOM) change({ days: mode, from: null, to: null });
}

function renderPage() {
    const period = segmented({
        label: t('analyticsPeriod'),
        options: [...PERIODS.map((days) => [days, t('analyticsDays', { days })]), [CUSTOM, t('analyticsCustom')]],
        value: picker.mode,
        onPick: pickPeriod,
    });
    const sort = el('select', {
        className: 'ui-select adm-select',
        attrs: { 'aria-label': t('analyticsSort') },
        on: { change: (event) => change({ sort: event.target.value }) },
    }, SORTS.map(([value, label]) => el('option', { text: t(label), attrs: { value, selected: value === state.sort } })));

    root.replaceChildren(
        el('div', { className: 'adm-toolbar' }, [period, el('div', { attrs: { id: 'adm-date-range' } }, [customRange()])]),
        overview,
        el('section', { className: 'adm-section' }, [
            el('h2', { className: 'adm-section-title', text: t('analyticsTutorials') }),
            el('p', { className: 'ui-field-help adm-flush', text: t('analyticsSeoHint') }),
            el('div', { className: 'adm-toolbar' }, [searchField(state.q, t('tutorialsSearch'), (q) => change({ q })), sort]),
            results,
        ]),
    );
    refresh();
}

renderOnLang(renderPage);
