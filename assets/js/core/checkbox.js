// A labelled checkbox in the look of the stage checkbox (DESIGN 3.3).
import { el, icon } from './dom.js';
import { animateCheck } from './motion.js';

/** onToggle(checked) runs after every change. */
export function checkbox(labelText, checked, onToggle) {
    return el('label', { className: 'ui-check' }, [
        el('input', {
            attrs: { type: 'checkbox', checked },
            on: {
                change: (event) => {
                    animateCheck([event.target.nextElementSibling], event.target.checked);
                    onToggle(event.target.checked);
                },
            },
        }),
        el('span', { className: 'ui-check-box' }, [icon('ph-bold ph-check')]),
        el('span', { text: labelText }),
    ]);
}
