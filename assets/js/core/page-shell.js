// The shared header controls of every public page: labels, theme, living sky, ID | EN toggle and header shadow.
import { byId, initHeaderShadow } from './dom.js';
import { applyLabels, getLang, initLangToggle, onLangChange } from './i18n.js';
import { initSky } from './sky.js';
import { initTheme } from './theme.js';

/** Links marked data-lang-href="{lang}/tutorial/" follow the language toggle. */
function paintLangLinks(lang) {
    document.querySelectorAll('[data-lang-href]').forEach((link) => {
        link.setAttribute('href', link.dataset.langHref.replace('{lang}', lang));
    });
}

/**
 * Server text in [data-lang-swap] is in its lang; each <template data-lang> inside holds another language,
 * swapped into [data-lang-body] on the toggle (the footer's About text).
 */
function initLangSwaps() {
    document.querySelectorAll('[data-lang-swap]').forEach((box) => {
        const body = box.querySelector('[data-lang-body]');
        const versions = { [box.lang]: body.cloneNode(true).childNodes };
        box.querySelectorAll('template[data-lang]').forEach((template) => {
            versions[template.dataset.lang] = template.content.childNodes;
        });
        const paint = (lang) => {
            if (lang === box.lang || !versions[lang]) {
                return;
            }
            body.replaceChildren(...[...versions[lang]].map((node) => node.cloneNode(true)));
            box.lang = lang;
        };
        paint(getLang());
        onLangChange(paint);
    });
}

export function initPageShell() {
    // Loaded without blocking the first paint (head.php).
    byId('ui-swal-styles').media = 'all';
    applyLabels();
    initTheme(byId('ui-theme-toggle'));
    initSky();
    initLangToggle(byId('ui-lang-toggle'));
    initHeaderShadow();
    paintLangLinks(getLang());
    onLangChange(paintLangLinks);
    initLangSwaps();
}
