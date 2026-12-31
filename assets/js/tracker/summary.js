// Progress summary (DESIGN 3.6). One panel for every achievement; while a category or a filter control
// narrows the list, a second panel beside it counts only that narrower set. Search and sort never change it.
// Scrolled past, the summary sticks under the header in a small form and morphs between the two.
import { byId } from '../core/dom.js';
import { formatNumber, t } from '../core/i18n.js';
import { countTo, morph, scaleBar } from '../core/motion.js';

const root = byId('trk-summary');
const allNode = byId('trk-summary-all');
// The second panel is a copy of the first, so both always share one markup.
const scopeNode = allNode.cloneNode(true);
scopeNode.id = 'trk-summary-scope';
scopeNode.hidden = true;
root.append(scopeNode);

const header = byId('ui-header');
const mark = byId('trk-summary-mark');
// The header does not stick on a phone in landscape, so the summary does not either (app.css).
const roomy = window.matchMedia('(min-height: 501px)');
let markObserver = null;
let watchedLine = null;

function setCompact(compact) {
    if (root.classList.contains('is-compact') === compact) return;
    const find = (names) => [...root.querySelectorAll(names)];
    morph({
        shells: find('.trk-summary-shell'),
        texts: find('.trk-summary-title, .trk-summary-percent, .trk-summary-count, .trk-summary-primo'),
        tracks: find('.trk-progress-track'),
    }, () => root.classList.toggle('is-compact', compact));
}

/** How much lower the small form is than the full one. It stays reserved under the bar, so the list never jumps. */
function measureReserve() {
    const compact = root.classList.contains('is-compact');
    const heightOf = (state) => {
        root.classList.toggle('is-compact', state);
        return root.offsetHeight;
    };
    const reserve = heightOf(false) - heightOf(true);
    root.classList.toggle('is-compact', compact);
    root.parentElement.style.setProperty('--trk-summary-reserve', `${reserve}px`);
    return reserve;
}

/** Runs again whenever the header or the summary may have a new height. */
function watchMark() {
    const top = header.offsetHeight;
    root.style.top = `${top}px`;
    // Changing once half of the difference has scrolled away leaves only a small gap between the bar and the list.
    const line = top - Math.round(measureReserve() / 2);
    if (line === watchedLine) return;
    watchedLine = line;
    markObserver?.disconnect();
    // The far bottom edge keeps "not intersecting" meaning one thing: scrolled past, also after a long jump.
    markObserver = new IntersectionObserver((entries) => {
        setCompact(roomy.matches && !entries.at(-1).isIntersecting);
    }, { rootMargin: `${-line}px 0px 100000px 0px` });
    markObserver.observe(mark);
}

new ResizeObserver(watchMark).observe(header);
roomy.addEventListener('change', () => {
    watchedLine = null;
    watchMark();
});

function parts(panel) {
    const find = (name) => panel.querySelector(`.trk-summary-${name}`);
    return { panel, title: find('title'), percent: find('percent'), count: find('count'), bar: find('bar'), reward: find('reward') };
}

const all = parts(allNode);
const scope = parts(scopeNode);

/** The unit is its own element, because the small form leaves it out where space is short. */
function fillAmount(node, done, total, unit) {
    countTo(node.querySelector('.trk-summary-value'), done, (value) => `${formatNumber(value)} / ${formatNumber(total)}`);
    node.querySelector('.trk-summary-unit').textContent = unit;
}

function fill(target, { doneCount, total, reward, totalReward }) {
    [target.percent, target.count, target.reward].forEach((node) => node.classList.remove('ui-skeleton-text'));
    const ratio = total === 0 ? 0 : doneCount / total;
    countTo(target.percent, Math.round(ratio * 100), (value) => `${value}%`);
    fillAmount(target.count, doneCount, total, t('summaryCountUnit'));
    fillAmount(target.reward, reward, totalReward, t('summaryPrimoUnit'));
    scaleBar(target.bar, ratio);
}

/** narrowed: { title, totals } for the second panel, or null when nothing narrows the list. */
export function updateSummary(catalog, stats, narrowed) {
    fill(all, { doneCount: stats.doneCount, total: catalog.stageCount, reward: stats.reward, totalReward: catalog.totalReward });
    const split = narrowed !== null;
    root.classList.toggle('is-split', split);
    all.title.hidden = !split;
    scope.panel.hidden = !split;
    if (!split) {
        watchMark();
        return;
    }
    all.title.textContent = t('summaryAll');
    scope.title.hidden = false;
    scope.title.textContent = narrowed.title;
    fill(scope, narrowed.totals);
    watchMark();
}
