// Privacy page wiring: the shared header controls only. The text for both languages is in the page.
import { getLang, onLangChange } from '../core/i18n.js';
import { initPageShell } from '../core/page-shell.js';

const titles = { id: 'Kebijakan Privasi', en: 'Privacy Policy' };
const siteName = document.title.split(' | ').pop();
const devMark = document.title.startsWith('[DEV] ') ? '[DEV] ' : ''; // Set by head.php on localhost.

function paintTitle(lang) {
    document.title = `${devMark}${titles[lang]} | ${siteName}`;
}

initPageShell();
paintTitle(getLang());
onLangChange(paintTitle);
