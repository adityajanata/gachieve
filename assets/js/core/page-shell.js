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

export function initPageShell() {
    applyLabels();
    initTheme(byId('ui-theme-toggle'));
    initSky();
    initLangToggle(byId('ui-lang-toggle'));
    initHeaderShadow();
    paintLangLinks(getLang());
    onLangChange(paintLangLinks);
}
