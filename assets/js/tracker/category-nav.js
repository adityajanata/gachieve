// Category navigation: the sidebar on desktop, a left drawer under 1024 px. Both hold the same list.
import { el } from '../core/dom.js';
import { formatRatio, t } from '../core/i18n.js';
import { openDialog } from '../core/modal.js';

export function createCategoryNav(sidebar, onSelect) {
    let catalog = null;
    let stats = null;
    let activeGroupId = null;
    let sidebarEntries = [];
    let drawerEntries = [];

    function fillList(container, choose) {
        const addEntry = (groupId, name, total) => {
            const count = el('span', { className: 'trk-side-count' });
            const button = el('button', {
                className: 'trk-side-item',
                attrs: { type: 'button' },
                on: { click: () => choose(groupId) },
            }, [el('span', { className: 'trk-side-name', text: name }), count]);
            container.append(button);
            return { groupId, total, count, button };
        };
        return [
            addEntry(null, t('allCategories'), catalog.items.length),
            ...catalog.groups.map((group) => addEntry(group.id, group.name, group.items.length)),
        ];
    }

    function paint(entries) {
        for (const { groupId, total, count, button } of entries) {
            const done = groupId === null ? stats.doneCount : stats.byGroup.get(groupId);
            count.textContent = formatRatio(done, total);
            if (groupId === activeGroupId) button.setAttribute('aria-current', 'true');
            else button.removeAttribute('aria-current');
        }
    }

    return {
        build(nextCatalog) {
            catalog = nextCatalog;
            sidebar.replaceChildren();
            sidebarEntries = fillList(sidebar, onSelect);
        },

        update(nextStats, nextActiveGroupId) {
            stats = nextStats;
            activeGroupId = nextActiveGroupId;
            paint(sidebarEntries);
            paint(drawerEntries);
        },

        openDrawer() {
            const body = el('nav', { attrs: { 'aria-label': t('categories') } });
            // The list changes once the drawer is gone: the page cannot scroll to its first row while locked.
            drawerEntries = fillList(body, async (groupId) => {
                await close();
                onSelect(groupId);
            });
            paint(drawerEntries);
            const close = openDialog({
                title: t('categories'),
                body,
                kind: 'drawer-left',
                onClose: () => {
                    drawerEntries = [];
                },
            });
            body.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
        },
    };
}
