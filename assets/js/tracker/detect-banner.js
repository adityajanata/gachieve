// Finds the game's "Achievement Completed" banner in a small copy of a frame. Pure pixel work: no DOM, no OCR.
// The banner is a cream plate, centered near the bottom, and the game scales it with the screen.
const BANNER_WIDTH = 420 / 1920; // Shares of the 16:9 screen width.
const BANNER_HEIGHT = 98 / 1920;
const SEARCH_TOP = 0.6;
// Cream share of one row. The plate's edges are nearly all cream; rows with text and the emblem hold far less.
const EDGE_FILL = 0.7;
const INSIDE_FILL = 0.12;

/** Where the text sits inside the banner, right of the emblem, as shares of the banner's size. */
const TEXT_BOX = { x: 0.281, y: 0.12, width: 0.655, height: 0.8 };

const isCream = (r, g, b) => r >= 222 && g >= 218 && b >= 200 && b <= r - 2;

/** pixels is RGBA. Returns the text area { x, y, width, height } as shares of the frame, or null without a banner. */
export function findBannerText(pixels, width, height) {
    const screenWidth = Math.min(width, (height * 16) / 9);
    const bannerWidth = screenWidth * BANNER_WIDTH;
    const bannerHeight = screenWidth * BANNER_HEIGHT;
    const left = Math.round((width - bannerWidth) / 2);
    const right = Math.round((width + bannerWidth) / 2);

    const fillOf = (y) => {
        let cream = 0;
        for (let x = left; x < right; x++) {
            const i = (y * width + x) * 4;
            if (isCream(pixels[i], pixels[i + 1], pixels[i + 2])) cream++;
        }
        return cream / (right - left);
    };

    let start = null;
    let end = null;
    for (let y = Math.floor(height * SEARCH_TOP); y <= height; y++) {
        const fill = y < height ? fillOf(y) : 0;
        if (fill >= EDGE_FILL) {
            start ??= y;
            end = y + 1;
        } else if (start !== null && fill < INSIDE_FILL) {
            const found = end - start;
            // Snow, clouds or a menu can be cream too, but not in a block of this height.
            if (found >= bannerHeight * 0.75 && found <= bannerHeight * 1.3) {
                return {
                    x: (left + bannerWidth * TEXT_BOX.x) / width,
                    y: (start + found * TEXT_BOX.y) / height,
                    width: (bannerWidth * TEXT_BOX.width) / width,
                    height: (found * TEXT_BOX.height) / height,
                };
            }
            start = null;
        }
    }
    return null;
}
