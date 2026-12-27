// Counts an opened tutorial for Studio Analytics (PRD Decisions Log 88). The tracker's modal and the public tutorial page both use it.
import { apiPost } from './api.js';

/**
 * source is 'modal' or 'page'. The server counts a visitor once per 5 minutes for each tutorial and language,
 * so every open is sent as it is. A failure never reaches the reader.
 */
export function countTutorialView(achievementId, lang, source) {
    apiPost('tutorials', 'view', { achievement_id: achievementId, lang, source }, { keepalive: true }).catch(() => {});
}
