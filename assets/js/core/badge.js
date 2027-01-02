// Contributor badges (DESIGN 3.10). Icon and colors are data from Points Settings; the server picks the text tone (BadgeStyle.php).
import { el, icon } from './dom.js';

function background({ color_from: from, color_to: to, gradient_angle: angle }) {
    return to ? `linear-gradient(${angle}deg, ${from}, ${to})` : from;
}

function styled(className, badge, children) {
    const node = el('span', { className: `${className} ui-badge-${badge.text_tone}` }, [icon(`ph-badge ph-${badge.icon}`), ...children]);
    node.style.setProperty('--badge-bg', background(badge));
    return node;
}

/** small fits beside a name. */
export function badgePill(badge, { small = false } = {}) {
    return styled(`ui-badge${small ? ' ui-badge-small' : ''}`, badge, [el('span', { text: badge.title })]);
}

/** The icon alone on a round badge background, for the new badge popup. */
export function badgeMark(badge) {
    return styled('ui-badge-mark', badge, []);
}

/** The badge beside a person's name; the writer agent has a title without a style. Null without a badge. */
export function topBadge({ top_badge: badge, top_badge_title: title }) {
    if (badge) return badgePill(badge, { small: true });
    return title ? el('span', { className: 'ui-meta-chip', text: title }) : null;
}
