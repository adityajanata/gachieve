// A segmented toggle where one segment is always chosen (DESIGN 3.5).
import { el } from './dom.js';

/** options is [[value, text]]. onPick(value) runs after a different segment was chosen. */
export function segmented({ label, options, value, onPick }) {
    let current = value;
    const buttons = options.map(([option, text]) => el('button', {
        text,
        attrs: { type: 'button', 'aria-pressed': String(option === current) },
        on: {
            click: () => {
                if (option === current) return;
                current = option;
                buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(options[i][0] === current)));
                onPick(option);
            },
        },
    }));
    return el('div', { className: 'ui-segmented', attrs: { role: 'group', 'aria-label': label } }, buttons);
}
