// The About section under the tracker follows the ID | EN toggle. The server renders the Indonesian text
// in the page and the English text in a <template> (includes/views/home-about.php); this swaps them.
import { byId } from '../core/dom.js';
import { getLang, onLangChange } from '../core/i18n.js';

export function initAbout() {
    const section = byId('trk-about');
    const body = section.querySelector('.trk-about-body');
    const versions = { [section.lang]: body.cloneNode(true).childNodes };
    section.querySelectorAll('template[data-lang]').forEach((template) => {
        versions[template.dataset.lang] = template.content.childNodes;
    });

    const paint = (lang) => {
        if (lang === section.lang || !versions[lang]) {
            return;
        }
        body.replaceChildren(...[...versions[lang]].map((node) => node.cloneNode(true)));
        section.lang = lang;
    };
    paint(getLang());
    onLangChange(paint);
}
