// Bottom navigation of the tracker under 1024 px (DESIGN 3.14). It only reports taps and shows the state it is given.
import { byId } from '../core/dom.js';

export function createBottomNav({ onHome, onCategory, onProfile }) {
    const home = byId('trk-nav-home');
    const category = byId('trk-nav-category');
    const studio = byId('trk-nav-studio');

    home.addEventListener('click', onHome);
    category.addEventListener('click', onCategory);
    byId('trk-nav-profile').addEventListener('click', onProfile);

    function setCurrent(item, current) {
        if (current) item.setAttribute('aria-current', 'true');
        else item.removeAttribute('aria-current');
        const glyph = item.querySelector('i');
        glyph.classList.toggle('ph-fill', current);
        glyph.classList.toggle('ph', !current);
    }

    return {
        /** Called once the categories are loaded, and again whenever the chosen one changes. */
        setCategory(groupId) {
            category.disabled = false;
            setCurrent(home, groupId === null);
            setCurrent(category, groupId !== null);
        },

        /** Showing the link is a convenience; the Studio checks the role on the server. */
        setRole(role) {
            studio.hidden = role !== 'contributor' && role !== 'administrator';
        },
    };
}
