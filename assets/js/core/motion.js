// Every GSAP animation lives here with the DESIGN.md motion tokens. Each one is feedback or a state change.
const gsap = window.gsap;
let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (gsap) {
    gsap.matchMedia().add('(prefers-reduced-motion: reduce)', () => {
        reduced = true;
        return () => {
            reduced = false;
        };
    });
}

const animated = () => Boolean(gsap) && !reduced;

const CASCADE_STAGGER = 0.04;

/**
 * Checking: the box settles from 0.9 and the check pops in with a small overshoot.
 * Unchecking: the check shrinks back out. The fill itself is a CSS transition in app.css.
 * Boxes come in cascade order, so they follow each other. A second click mid-way retargets from where the check is.
 */
export function animateCheck(boxes, checked) {
    if (!animated()) return;
    boxes.forEach((box, position) => {
        const delay = position * CASCADE_STAGGER;
        const check = box.querySelector('i');
        const moving = gsap.isTweening(check);
        box.style.setProperty('--ui-check-delay', `${delay * 1000}ms`);
        gsap.killTweensOf(check);

        if (checked) {
            gsap.fromTo(box, { scale: 0.9 }, { scale: 1, delay, duration: 0.2, ease: 'power2.out', overwrite: true, clearProps: 'transform' });
            if (!moving) gsap.set(check, { opacity: 0, scale: 0.5 });
            gsap.to(check, { opacity: 1, scale: 1, delay, duration: 0.2, ease: 'back.out(2)', clearProps: 'opacity,transform' });
        } else {
            if (!moving) gsap.set(check, { opacity: 1, scale: 1 });
            gsap.to(check, { opacity: 0, scale: 0.5, delay, duration: 0.15, ease: 'power2.out', clearProps: 'opacity,transform' });
        }
    });
}

/** Rollback: drop any running check animation, so the boxes show their restored state. */
export function settleCheck(boxes) {
    if (!gsap) return;
    boxes.forEach((box) => {
        const check = box.querySelector('i');
        gsap.killTweensOf([box, check]);
        gsap.set([box, check], { clearProps: 'opacity,transform' });
        box.style.removeProperty('--ui-check-delay');
    });
}

/** Rollback: 4 px horizontal nudge, twice, 160 ms in total. */
export function nudge(row) {
    if (!animated()) return;
    gsap.to(row, { keyframes: { x: [0, -4, 4, -4, 4, 0] }, duration: 0.16, clearProps: 'transform' });
}

const counters = new WeakMap();

/** Numbers count to the new value. The first call sets the value without counting. */
export function countTo(node, value, format) {
    const previous = counters.get(node);
    previous?.tween?.kill();
    if (!animated() || !previous || previous.state.value === value) {
        node.textContent = format(value);
        counters.set(node, { state: { value } });
        return;
    }
    const { state } = previous;
    const tween = gsap.to(state, {
        value,
        duration: 0.6,
        ease: 'power1.out',
        onUpdate: () => {
            node.textContent = format(Math.round(state.value));
        },
    });
    counters.set(node, { state, tween });
}

export function scaleBar(node, ratio) {
    if (!animated()) {
        node.style.transform = `scaleX(${ratio})`;
        return;
    }
    gsap.to(node, { scaleX: ratio, duration: 0.6, ease: 'power1.out', overwrite: true });
}

/**
 * change() switches a block to another layout; everything in it then travels from its old place to its new one.
 * shells are empty backgrounds, so they resize for real and keep round corners. texts scale by font size,
 * tracks stretch. Reversing mid-way starts from where things are.
 */
export function morph({ shells, texts, tracks }, change) {
    if (!animated()) {
        change();
        return;
    }
    const nodes = [...shells, ...texts, ...tracks];
    const read = (node) => ({ rect: node.getBoundingClientRect(), font: parseFloat(getComputedStyle(node).fontSize) });
    const before = new Map(nodes.map((node) => [node, read(node)]));
    gsap.killTweensOf(nodes);
    gsap.set(nodes, { clearProps: 'transform,transformOrigin,width,height,opacity' });
    change();
    const after = new Map(nodes.map((node) => [node, read(node)]));

    const timing = { duration: 0.36, ease: 'power3.out' };
    for (const node of nodes) {
        const { rect: from, font: fromFont } = before.get(node);
        const { rect: to, font: toFont } = after.get(node);
        if (to.width === 0) continue;
        if (from.width === 0) {
            gsap.from(node, { opacity: 0, ...timing, clearProps: 'opacity' });
            continue;
        }
        const start = { x: from.left - to.left, y: from.top - to.top, transformOrigin: '0 0' };
        const end = { x: 0, y: 0, ...timing, clearProps: 'transform,transformOrigin,width,height' };
        if (shells.includes(node)) {
            Object.assign(start, { width: from.width, height: from.height });
            Object.assign(end, { width: to.width, height: to.height });
        } else {
            const stretch = tracks.includes(node);
            Object.assign(start, {
                scaleX: stretch ? from.width / to.width : fromFont / toFont,
                scaleY: stretch ? from.height / to.height : fromFont / toFont,
            });
            Object.assign(end, { scaleX: 1, scaleY: 1 });
        }
        gsap.fromTo(node, start, end);
    }
}

/** New rows fade in, 20 ms stagger, at most 12 rows per batch. */
export function rowsIn(rows) {
    if (!animated() || rows.length === 0) return;
    gsap.from(rows.slice(0, 12), { opacity: 0, duration: 0.2, stagger: 0.02, clearProps: 'opacity' });
}

/**
 * axis: 'y' for a modal or sheet coming from below, 'x' for a drawer coming from the side.
 * offset: where the panel starts and ends, 12 px; negative for a drawer on the left.
 */
export function dialogIn(backdrop, panel, axis, offset) {
    if (!animated()) return;
    gsap.set(backdrop, { opacity: 0 });
    gsap.set(panel, { opacity: 0, [axis]: offset });
    // Start after the browser has painted the new overlay. Otherwise that first heavy frame eats most of the 260 ms.
    requestAnimationFrame(() => requestAnimationFrame(() => {
        if (panel.dataset.closing) return;
        gsap.to(backdrop, { opacity: 1, duration: 0.26, ease: 'power3.out', clearProps: 'opacity' });
        gsap.to(panel, { opacity: 1, [axis]: 0, duration: 0.26, ease: 'power3.out', clearProps: 'opacity,transform' });
    }));
}

export function dialogOut(backdrop, panel, axis, offset, done) {
    if (!animated()) {
        done();
        return;
    }
    panel.dataset.closing = 'true';
    gsap.killTweensOf([backdrop, panel]);
    gsap.to(backdrop, { opacity: 0, duration: 0.18, ease: 'power2.in' });
    gsap.to(panel, { opacity: 0, [axis]: offset, duration: 0.18, ease: 'power2.in', onComplete: done });
}

/** A card joins or leaves the pile (core/stack-cards.js). Its depth in the pile is CSS, so only opacity and y move here. */
export function cardIn(card) {
    if (!animated()) return;
    gsap.from(card, { opacity: 0, y: 12, duration: 0.26, ease: 'power3.out', clearProps: 'opacity,transform' });
}

export function cardOut(card, done) {
    if (!animated()) {
        done();
        return;
    }
    gsap.killTweensOf(card);
    gsap.to(card, { opacity: 0, y: 12, duration: 0.18, ease: 'power2.in', onComplete: done });
}

/** The blurred backdrop behind the pile. */
export function pileBackdrop(backdrop, shown) {
    if (!animated()) {
        backdrop.style.opacity = '';
        return;
    }
    gsap.killTweensOf(backdrop);
    if (shown) gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.26, ease: 'power3.out' });
    else gsap.to(backdrop, { opacity: 0, duration: 0.18, ease: 'power2.in' });
}
