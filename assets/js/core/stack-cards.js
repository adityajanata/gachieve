// Cards waiting for an answer, piled in the middle of a blurred page: the oldest in front, the next ones peeking out behind it.
// SweetAlert2 cannot do this, since it shows one popup at a time (PRD Decisions Log 78).
import { byId, el } from './dom.js';
import { lockScroll, trapTab, unlockScroll } from './modal.js';
import { cardIn, cardOut, pileBackdrop } from './motion.js';

const VISIBLE = 3;

/**
 * render(id) builds the content of one card and labelOf(id) names it for screen readers.
 * countLabel(n) is the text above the pile when more than one card waits. onEscape(id) answers Esc on the front card.
 */
export function createCardStack({ render, labelOf, countLabel, onEscape }) {
    const cards = new Map();
    const backdrop = el('div', { className: 'ui-stack-backdrop' });
    const count = el('p', { className: 'ui-stack-count', attrs: { role: 'status' } });
    const pile = el('div', { className: 'ui-stack-pile' });
    const root = el('div', { className: 'ui-stack' }, [backdrop, count, pile]);
    let open = false;
    let trigger = null;

    const frontId = () => cards.keys().next().value;

    /** Runs before any dialog below gets the key, so that dialog neither closes nor takes the focus back. */
    function onKeydown(event) {
        if (event.target.closest?.('.swal2-container') || cards.size === 0) return;
        if (event.key !== 'Escape' && event.key !== 'Tab') return;
        event.stopPropagation();
        if (event.key === 'Tab') trapTab(event, cards.get(frontId()));
        else onEscape(frontId());
    }

    function show() {
        if (!open) {
            open = true;
            trigger = document.activeElement;
            // Last in the body, so the pile also covers a dialog that was open already.
            document.body.append(root);
            lockScroll();
            window.addEventListener('keydown', onKeydown, true);
        }
        pileBackdrop(backdrop, true);
    }

    function hide() {
        open = false;
        window.removeEventListener('keydown', onKeydown, true);
        root.remove();
        unlockScroll();
        // A list that was drawn again meanwhile has a new node with the same id.
        (trigger?.isConnected ? trigger : byId(trigger?.id))?.focus();
    }

    function arrange() {
        [...cards.values()].forEach((card, depth) => {
            card.dataset.depth = depth;
            card.hidden = depth >= VISIBLE;
            // Only the front card takes focus and clicks.
            card.inert = depth > 0;
        });
        count.hidden = cards.size < 2;
        count.textContent = countLabel(cards.size);
        const front = cards.get(frontId());
        // The card itself takes the focus, not a button, so a key pressed by accident answers nothing.
        if (front && !front.contains(document.activeElement)) front.focus();
    }

    return {
        add(id) {
            const card = el('article', {
                className: 'ui-stack-card',
                attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-label': labelOf(id), tabindex: '-1' },
            }, [render(id)]);
            if (cards.size === 0) show();
            cards.set(id, card);
            // Later in the DOM is painted on top, so the newest goes first and the oldest stays in front.
            pile.prepend(card);
            arrange();
            if (!card.hidden) cardIn(card);
        },

        remove(id) {
            const card = cards.get(id);
            if (!card) return;
            cards.delete(id);
            // A second click must not answer a card that is already leaving.
            card.inert = true;
            if (cards.size === 0) pileBackdrop(backdrop, false);
            cardOut(card, () => {
                card.remove();
                if (cards.size > 0) arrange();
                else if (open) hide();
            });
        },

        has: (id) => cards.has(id),

        ids: () => [...cards.keys()],

        /** Builds every card again, for example after a language change. */
        refresh() {
            if (cards.size === 0) return;
            cards.forEach((card, id) => {
                card.setAttribute('aria-label', labelOf(id));
                card.replaceChildren(render(id));
            });
            arrange();
        },
    };
}
