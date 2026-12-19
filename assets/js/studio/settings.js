// Settings (PRD Decisions Log 78, API 5.3): site features an Administrator switches on or off. A choice saves at once.
import { apiGet, apiPost } from '../core/api.js';
import { byId, el } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { toastError, toastSuccess } from '../core/toast.js';
import { bootAdmin, renderOnLang } from './shell.js';
import { createLoader } from './ui.js';

await bootAdmin();
const load = createLoader(byId('adm-root'));

function onOffToggle(initial, label) {
    let feature = initial;
    const buttons = [['On', true], ['Off', false]].map(([text, value]) => el('button', {
        text,
        attrs: { type: 'button', 'data-value': String(value) },
        on: { click: () => choose(value) },
    }));
    const setDisabled = (disabled) => buttons.forEach((button) => {
        button.disabled = disabled;
    });
    const paint = () => buttons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.value === String(feature.is_enabled)));
    });

    async function choose(value) {
        if (value === feature.is_enabled) return;
        setDisabled(true);
        try {
            ({ feature } = await apiPost('admin', 'set_feature', { feature_key: feature.feature_key, is_enabled: value }));
            toastSuccess(t('settingsSaved'));
        } catch (error) {
            toastError(error.message);
        }
        setDisabled(false);
        paint();
    }

    paint();
    return el('div', { className: 'ui-segmented', attrs: { role: 'group', 'aria-label': label } }, buttons);
}

function featureRow(feature) {
    const name = t(`feature_${feature.feature_key}`);
    return el('li', { className: 'adm-setting' }, [
        el('div', { className: 'adm-stack' }, [
            el('h3', { className: 'adm-strong', text: name }),
            el('p', { className: 'ui-field-help', text: t(`feature_${feature.feature_key}_hint`) }),
        ]),
        onOffToggle(feature, name),
    ]);
}

function renderSettings({ features }) {
    return el('section', { className: 'adm-section' }, [
        el('h2', { className: 'adm-section-title', text: t('featuresTitle') }),
        el('p', { className: 'ui-field-help', text: t('featuresHint') }),
        el('ul', { className: 'adm-settings' }, features.map(featureRow)),
    ]);
}

renderOnLang(() => load(() => apiGet('admin', 'features'), renderSettings));
