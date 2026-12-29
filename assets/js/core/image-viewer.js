// Full-screen viewer for tutorial images (DESIGN 3.16). The only module that calls PhotoSwipe, which loads on the first click.
import { icon } from './dom.js';
import { lockScroll, trapTab, unlockScroll } from './modal.js';
import { toastError } from './toast.js';

const VENDOR = new URL('../vendor/photoswipe-5.4.4/', import.meta.url).href;
const ICONS = {
    closeSVG: '<i class="ph ph-x" aria-hidden="true"></i>',
    arrowPrevSVG: '<i class="ph ph-caret-left" aria-hidden="true"></i>',
    arrowNextSVG: '<i class="ph ph-caret-right" aria-hidden="true"></i>',
    zoomSVG: '<i class="ph ph-magnifying-glass-plus" aria-hidden="true"></i><i class="ph ph-magnifying-glass-minus" aria-hidden="true"></i>',
};

let library = null;
let busy = false;

function loadStyles() {
    return new Promise((resolve, reject) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = `${VENDOR}photoswipe.css`;
        link.onload = resolve;
        link.onerror = () => {
            link.remove();
            reject(new Error('The image viewer styles did not load'));
        };
        document.head.append(link);
    });
}

function loadLibrary() {
    library ??= Promise.all([import(`${VENDOR}photoswipe.esm.min.js`), loadStyles()])
        .then(([module]) => module.default)
        .catch((error) => {
            library = null;
            throw error;
        });
    return library;
}

/** Lazy images further down may not have their real size yet; watchSize() corrects those. */
function slideOf(image) {
    return {
        src: image.src,
        alt: image.alt,
        width: image.naturalWidth || Number(image.getAttribute('width')) || 1200,
        height: image.naturalHeight || Number(image.getAttribute('height')) || 900,
    };
}

function watchSize(viewer, image, slide, index) {
    if (image.naturalWidth > 0) return;
    image.addEventListener('load', () => {
        slide.width = image.naturalWidth;
        slide.height = image.naturalHeight;
        if (!viewer.isDestroying) viewer.refreshSlideContent(index);
    }, { once: true });
    image.loading = 'eager';
}

async function openViewer(images, index) {
    if (busy) return;
    busy = true;
    const trigger = images[index];
    try {
        const PhotoSwipe = await loadLibrary();
        // The tutorial may have been closed while the viewer was loading.
        if (!trigger.isConnected) {
            busy = false;
            return;
        }
        const slides = images.map(slideOf);
        const viewer = new PhotoSwipe({
            ...ICONS,
            dataSource: slides,
            index,
            mainClass: 'ui-viewer',
            loop: false,
            bgOpacity: 1,
            wheelToZoom: true,
            // Small images zoom on click too, not only those larger than the screen.
            secondaryZoomLevel: (levels) => Math.max(1, levels.fit * 2.5),
            showHideAnimationType: 'fade',
            showAnimationDuration: 260,
            hideAnimationDuration: 180,
            zoomAnimationDuration: 260,
            errorMsg: 'Could not load the image.',
            // Focus is handled here, because PhotoSwipe's own trap would take it back from a detection card on top.
            trapFocus: false,
        });
        viewer.on('keydown', (event) => {
            if (event.originalEvent.key !== 'Tab') return;
            event.preventDefault();
            trapTab(event.originalEvent, viewer.element);
        });
        // An arrow is disabled at the first or last image and would drop the focus.
        viewer.on('change', () => requestAnimationFrame(() => {
            if (document.activeElement?.disabled || document.activeElement === document.body) viewer.element?.focus();
        }));
        viewer.on('destroy', () => {
            busy = false;
            unlockScroll();
            trigger.focus({ preventScroll: true });
        });
        // Before init(), which measures the page: the scrollbar must be gone by then.
        lockScroll();
        viewer.init();
        viewer.element.setAttribute('aria-label', 'Image viewer');
        // The names stay in aria-label; native title tooltips are not used on this site.
        viewer.element.querySelectorAll('[title]').forEach((button) => button.removeAttribute('title'));
        viewer.element.querySelector('.pswp__preloader')?.replaceChildren(icon('ph ph-circle-notch ui-spin'));
        viewer.element.focus();
        images.forEach((image, position) => watchSize(viewer, image, slides[position], position));
    } catch {
        busy = false;
        toastError('Could not open the image viewer.');
    }
}

/** Makes every image inside a tutorial body open the viewer. An image that is a link keeps its link. */
export function wireImages(body) {
    const images = [...body.querySelectorAll('img')].filter((image) => !image.closest('a'));
    images.forEach((image, index) => {
        image.setAttribute('role', 'button');
        image.setAttribute('aria-label', image.alt ? `Enlarge image: ${image.alt}` : 'Enlarge image');
        image.tabIndex = 0;
        image.addEventListener('click', () => openViewer(images, index));
        image.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            openViewer(images, index);
        });
    });
}
