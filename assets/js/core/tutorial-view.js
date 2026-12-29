// Renders a tutorial's content for one language (DESIGN 4.3). The tracker modal, the Preview and Approvals all use it.
import { el, icon } from './dom.js';
import { t } from './i18n.js';
import { wireImages } from './image-viewer.js';

function note(text) {
    return el('p', { className: 'ui-note', text });
}

/** Swaps the facade for the player. The button carries the embed URL, so it works the same for markup from the server. */
function playVideo(play) {
    const frame = play.closest('.ui-video');
    frame.replaceChildren(el('iframe', {
        attrs: {
            src: `${play.dataset.embedUrl}?autoplay=1`,
            title: 'YouTube video',
            allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
            referrerpolicy: 'strict-origin-when-cross-origin',
            allowfullscreen: true,
        },
    }));
    frame.querySelector('iframe').focus();
}

/** "Video oleh {channel}" under the player, the channel linking to its YouTube page (PRD Decisions Log 74). */
function videoCredit(channel) {
    return el('figcaption', { className: 'ui-video-credit' }, [
        el('span', { text: t('videoBy') }),
        el('a', { text: channel.name, attrs: { href: channel.url, target: '_blank', rel: 'noopener noreferrer' } }),
    ]);
}

/** Click-to-load facade: only a thumbnail until the tap, so a modal stays light on phones. tutorial.php prints the same markup. */
function videoFacade(video) {
    const player = el('div', { className: 'ui-video' }, [
        el('button', {
            className: 'ui-video-play',
            attrs: { type: 'button', 'aria-label': 'Play video', 'data-embed-url': video.embed_url },
            on: { click: (event) => playVideo(event.currentTarget) },
        }, [
            el('img', { attrs: { src: `https://i.ytimg.com/vi/${video.video_id}/hqdefault.jpg`, alt: '', loading: 'lazy', width: 480, height: 360 } }),
            el('span', { className: 'ui-video-icon' }, [icon('ph-fill ph-play')]),
        ]),
    ]);
    return el('figure', { className: 'ui-video-figure' }, [player, video.channel ? videoCredit(video.channel) : null]);
}

/** Wires facades that came from the server (the public tutorial page). */
export function wireVideoFacades(root = document) {
    root.querySelectorAll('.ui-video-play[data-embed-url]').forEach((play) => {
        play.addEventListener('click', () => playVideo(play));
    });
}

/** body_html is sanitized by the server on save and on read. DOMParser never runs scripts while parsing. */
function prose(html) {
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    const body = el('div', { className: 'ui-prose' }, [...parsed.body.childNodes].map((node) => document.adoptNode(node)));
    wireImages(body);
    return body;
}

/** A single video shows in both languages, with a note saying which language it is in (PRD 5.5). */
export function renderTutorial(content, lang) {
    const otherLang = lang === 'id' ? 'en' : 'id';
    const own = content[lang];
    const other = content[otherLang];
    const video = own?.video ?? other?.video ?? null;
    const body = own?.body_html ?? '';

    return el('div', { className: 'ui-tutorial' }, [
        !own?.video && other?.video ? note(t(otherLang === 'en' ? 'videoInEnglish' : 'videoInIndonesian')) : null,
        video ? videoFacade(video) : null,
        body !== '' ? prose(body) : note(t('tutorialMissingLang')),
    ]);
}
