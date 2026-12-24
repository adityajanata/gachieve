// Screen capture for detection: asks for the game window and hands over the text area of each new banner.
// Frames stay in this tab. They are read from the track itself, so a timer throttled in a background tab cannot stop them.
import { findBannerText } from './detect-banner.js';

const FRAMES_PER_SECOND = 2;
const MAX_BAD_FRAMES = 10; // In a row, about 5 seconds: more than a passing hiccup.
const PROBE_WIDTH = 480;
const TEXT_WIDTH = 720; // Output width of the text area: OCR reads small text better enlarged.
const SIGNATURE = { width: 48, height: 14 };
const SAME_TEXT = 6; // Mean brightness difference (0 to 255) below which two text areas are the same.

export function canCapture() {
    return Boolean(navigator.mediaDevices?.getDisplayMedia)
        && 'MediaStreamTrackProcessor' in window
        && 'OffscreenCanvas' in window
        && window.matchMedia('(pointer: fine)').matches;
}

function createCanvas(width, height) {
    const canvas = new OffscreenCanvas(width, height);
    return { canvas, context: canvas.getContext('2d', { willReadFrequently: true }) };
}

function brightness(canvas, scratch) {
    scratch.context.drawImage(canvas, 0, 0, SIGNATURE.width, SIGNATURE.height);
    const { data } = scratch.context.getImageData(0, 0, SIGNATURE.width, SIGNATURE.height);
    return Array.from({ length: data.length / 4 }, (_, i) => (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 3);
}

function isSameText(a, b) {
    return a.reduce((sum, value, i) => sum + Math.abs(value - b[i]), 0) / a.length < SAME_TEXT;
}

/**
 * Must be called from a click. Rejects when the user cancels the browser's picker.
 * onBanner(canvas) is awaited, and frames that arrive meanwhile are dropped; an error it throws skips that banner only.
 * onEnd(reason) runs when sharing stops, also after stop(). 'share_ended' is all the browser tells: it sends the same signal
 * for its own Stop sharing control and for a shared window that was closed. 'capture_error' means the frames stopped
 * coming with an error, or MAX_BAD_FRAMES in a row could not be read.
 */
export async function startCapture({ onBanner, onEnd }) {
    const stream = await navigator.mediaDevices.getDisplayMedia({
        audio: false,
        video: { displaySurface: 'window', frameRate: { max: FRAMES_PER_SECOND }, width: { max: 1920 }, height: { max: 1080 } },
        selfBrowserSurface: 'exclude',
    });
    const [track] = stream.getVideoTracks();
    const reader = new window.MediaStreamTrackProcessor({ track, maxBufferSize: 1 }).readable.getReader();
    const scratch = createCanvas(SIGNATURE.width, SIGNATURE.height);
    let lastSignature = null;

    /** The enlarged text area of a banner that was not read yet, or null. */
    function newBannerText(frame) {
        const { displayWidth: width, displayHeight: height } = frame;
        const probe = createCanvas(PROBE_WIDTH, Math.round((PROBE_WIDTH * height) / width));
        probe.context.drawImage(frame, 0, 0, probe.canvas.width, probe.canvas.height);
        const { data } = probe.context.getImageData(0, 0, probe.canvas.width, probe.canvas.height);
        const area = findBannerText(data, probe.canvas.width, probe.canvas.height);
        if (!area) {
            lastSignature = null;
            return null;
        }
        const ratio = (area.height * height) / (area.width * width);
        const text = createCanvas(TEXT_WIDTH, Math.round(TEXT_WIDTH * ratio));
        text.context.imageSmoothingQuality = 'high';
        text.context.drawImage(
            frame,
            area.x * width, area.y * height, area.width * width, area.height * height,
            0, 0, text.canvas.width, text.canvas.height,
        );
        // A banner stays for seconds, so the same text is read once. One that is still fading in differs and is read again.
        const signature = brightness(text.canvas, scratch);
        if (lastSignature && isSameText(signature, lastSignature)) return null;
        lastSignature = signature;
        return text.canvas;
    }

    async function run() {
        let reason = 'share_ended';
        let badFrames = 0;
        try {
            for (;;) {
                const { value: frame, done } = await reader.read();
                if (done) break;
                let text;
                try {
                    text = newBannerText(frame);
                    badFrames = 0;
                } catch (error) {
                    badFrames++;
                    if (badFrames >= MAX_BAD_FRAMES) throw error;
                    console.error(error);
                } finally {
                    frame.close();
                }
                if (!text) continue;
                // A banner whose text cannot be read is skipped, however often that happens.
                try {
                    await onBanner(text);
                } catch (error) {
                    console.error(error);
                }
            }
        } catch (error) {
            console.error(error);
            reason = 'capture_error';
        }
        track.stop();
        onEnd(reason);
    }
    run();

    return {
        stop() {
            track.stop();
            reader.cancel().catch(() => {});
        },
    };
}
