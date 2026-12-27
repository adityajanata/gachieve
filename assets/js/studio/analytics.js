// Analytics (PRD Decisions Log 88, API 5.3): tutorial views per language and the on-page search quality of each tutorial.
import { apiGetPage } from '../core/api.js';
import { byId, el, icon } from '../core/dom.js';
import { formatDate, formatNumber, t } from '../core/i18n.js';
import { segmented } from '../core/segmented.js';
import { bootAdmin, renderOnLang } from './shell.js';
import { createLoader, dataTable, emptyState, pagination, searchField, stat } from './ui.js';

const PERIODS = [7, 30, 90];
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
const state = { days: 30, q: '', sort: 'views', page: 1 };

/** A UTC day from the server. Noon keeps the same date in the reader's own time zone. */
function dayText(date) {
    return formatDate(new Date(`${date}T12:00:00Z`));
}

function viewsText(count) {
    return t('analyticsViewsCount', { count: formatNumber(count) });
}

/** One bar per day. Pointing at a day names it above the chart; the table below it holds the same numbers. */
function dailyChart(daily) {
    const max = Math.max(...daily.map((day) => day.views));
    if (max === 0) return emptyState('ph-chart-bar', t('analyticsNoViews'));
    const peak = daily.find((day) => day.views === max);
    const summary = t('analyticsPeak', { date: dayText(peak.date), views: viewsText(max) });
    const readout = el('p', { className: 'adm-muted adm-flush', text: summary });

    const columns = daily.map((day) => {
        const bar = el('span', { className: 'adm-chart-bar' });
        bar.style.height = `${(day.views / max) * 100}%`;
        return el('span', {
            className: 'adm-chart-day',
            on: { pointerenter: () => { readout.textContent = `${dayText(day.date)}, ${viewsText(day.views)}`; } },
        }, [day.views > 0 ? bar : null]);
    });

    return el('div', { className: 'adm-chart' }, [
        readout,
        el('div', { className: 'adm-chart-plot', attrs: { role: 'img', 'aria-label': `${t('analyticsDaily')}. ${summary}` } }, [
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
                { label: t('colDate'), render: (day) => dayText(day.date) },
                { label: t('colViews'), render: (day) => formatNumber(day.views) },
            ], [...daily].reverse()),
        ]),
    ]);
}

function renderOverview({ totals, daily }) {
    overview.replaceChildren(
        el('section', { className: 'adm-panel adm-stats' }, [
            stat(totals.total, t('analyticsTotal'), t('analyticsLastDays', { days: state.days })),
            stat(totals.id, t('analyticsLangId')),
            stat(totals.en, t('analyticsLangEn')),
            stat(totals.modal, t('analyticsModal'), t('analyticsPageDetail', { count: formatNumber(totals.page) })),
        ]),
        el('section', { className: 'adm-panel adm-section' }, [
            el('h2', { className: 'adm-section-title', text: t('analyticsDaily') }),
            dailyChart(daily),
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

function renderPage() {
    const period = segmented({
        label: t('analyticsPeriod'),
        options: PERIODS.map((days) => [days, t('analyticsDays', { days })]),
        value: state.days,
        onPick: (days) => change({ days }),
    });
    const sort = el('select', {
        className: 'ui-select adm-select',
        attrs: { 'aria-label': t('analyticsSort') },
        on: { change: (event) => change({ sort: event.target.value }) },
    }, SORTS.map(([value, label]) => el('option', { text: t(label), attrs: { value, selected: value === state.sort } })));

    root.replaceChildren(
        el('div', { className: 'adm-toolbar' }, [period]),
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
