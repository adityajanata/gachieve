// Text recognition for detection: Tesseract.js, self-hosted and loaded only once detection starts.
// The Indonesian model reads the game's font in both languages, so one model is enough.
const VENDOR = new URL('../vendor/tesseract-7.0.0/', import.meta.url).href;
const ONE_TEXT_BLOCK = '6';

/** Rejects when the recognizer or its model cannot load. */
export async function createReader() {
    const { default: Tesseract } = await import(`${VENDOR}tesseract.esm.min.js`);
    const worker = await new Promise((resolve, reject) => {
        Tesseract.createWorker('ind', Tesseract.OEM.LSTM_ONLY, {
            workerPath: `${VENDOR}worker.min.js`,
            corePath: `${VENDOR}tesseract-core-simd-lstm.wasm.js`,
            langPath: VENDOR.replace(/\/$/, ''),
            // The model is gzipped, which the worker sees by itself. Its name has no .gz, because download managers
            // such as IDM take over every .gz request and leave the page with an empty file.
            gzip: false,
            // A blob worker would need a looser CSP, and the browser cache already keeps the model.
            workerBlobURL: false,
            cacheMethod: 'none',
            // createWorker itself never settles when the model fails to load; only this handler hears about it.
            errorHandler: (error) => reject(new Error(String(error))),
        }).then(resolve, reject);
    });
    await worker.setParameters({ tessedit_pageseg_mode: ONE_TEXT_BLOCK });
    return {
        read: async (canvas) => (await worker.recognize(canvas)).data.text,
        close: () => worker.terminate(),
    };
}
