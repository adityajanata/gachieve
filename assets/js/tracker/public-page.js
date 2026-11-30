// Public pages whose language comes from the URL: tutorials, categories, and their hub and index.
// The server renders the content in that language, so the ID | EN toggle moves to the same page in the other one.
import { wireAvatars } from '../core/avatar.js';
import { formatDateTime, onLangChange, setLang } from '../core/i18n.js';
import { initPageShell } from '../core/page-shell.js';
import { wireVideoFacades } from '../core/tutorial-view.js';

const langUrls = JSON.parse(document.body.dataset.langUrls);

// The URL decides the language; remembering it keeps the tracker in the language the reader chose.
setLang(document.documentElement.lang);
initPageShell();
onLangChange((lang) => window.location.assign(langUrls[lang]));

document.querySelectorAll('time[data-local-time]').forEach((node) => {
    node.textContent = formatDateTime(new Date(node.dateTime));
});
wireAvatars();
wireVideoFacades();
