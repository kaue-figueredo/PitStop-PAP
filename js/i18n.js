(function() {
    'use strict';

    const SUPPORTED_LANGS = ['pt', 'en', 'hi'];
    const DEFAULT_LANG = 'pt';
    const STORAGE_KEY = 'pitstop_lang';
    let translations = {};
    let currentLang = DEFAULT_LANG;

    function detectLang() {
        // 1. Check localStorage
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored && SUPPORTED_LANGS.includes(stored)) return stored;
        // 2. Check browser language
        const browser = (navigator.language || '').split('-')[0].toLowerCase();
        if (SUPPORTED_LANGS.includes(browser)) return browser;
        return DEFAULT_LANG;
    }

    function flattenObj(obj, prefix) {
        // Flatten nested keys: {nav: {home: "x"}} → {"nav.home": "x"}
        return Object.keys(obj).reduce((acc, key) => {
            const fullKey = prefix ? prefix + '.' + key : key;
            if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
                Object.assign(acc, flattenObj(obj[key], fullKey));
            } else {
                acc[fullKey] = obj[key];
            }
            return acc;
        }, {});
    }

    function t(key) {
        return translations[key] || key;
    }

    function applyTranslations() {
        // data-i18n → textContent
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            const val = t(key);
            if (val !== key) el.textContent = val;
        });
        // data-i18n-html → innerHTML
        document.querySelectorAll('[data-i18n-html]').forEach(el => {
            const key = el.getAttribute('data-i18n-html');
            const val = t(key);
            if (val !== key) el.innerHTML = val;
        });
        // data-i18n-placeholder → placeholder
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const key = el.getAttribute('data-i18n-placeholder');
            const val = t(key);
            if (val !== key) el.placeholder = val;
        });
        // data-i18n-title → title attribute
        document.querySelectorAll('[data-i18n-title]').forEach(el => {
            const key = el.getAttribute('data-i18n-title');
            const val = t(key);
            if (val !== key) el.title = val;
        });
        // data-i18n-aria → aria-label
        document.querySelectorAll('[data-i18n-aria]').forEach(el => {
            const key = el.getAttribute('data-i18n-aria');
            const val = t(key);
            if (val !== key) el.setAttribute('aria-label', val);
        });
        // Update html lang attribute
        document.documentElement.lang = currentLang;
        // Update page title if there's a data-i18n-page-title on body
        const pageTitle = document.body && document.body.getAttribute('data-i18n-page-title');
        if (pageTitle) {
            const val = t(pageTitle);
            if (val !== pageTitle) document.title = val + ' | PITSTOP';
        }
    }

    async function loadLang(lang) {
        try {
            const res = await fetch('/locales/' + lang + '.json?v=' + Date.now());
            if (!res.ok) throw new Error('Failed to load ' + lang);
            const data = await res.json();
            translations = flattenObj(data, '');
            return true;
        } catch(e) {
            console.warn('[i18n] Could not load language:', lang, e);
            return false;
        }
    }

    async function setLang(lang) {
        if (!SUPPORTED_LANGS.includes(lang)) return;
        const ok = await loadLang(lang);
        if (!ok && lang !== DEFAULT_LANG) {
            await loadLang(DEFAULT_LANG);
            lang = DEFAULT_LANG;
        }
        currentLang = lang;
        localStorage.setItem(STORAGE_KEY, lang);
        applyTranslations();
        document.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
        // Update language switcher buttons
        document.querySelectorAll('[data-lang-btn]').forEach(btn => {
            btn.classList.toggle('is-active', btn.getAttribute('data-lang-btn') === lang);
        });
    }

    async function init() {
        const lang = detectLang();
        await setLang(lang);
    }

    window.i18n = { t, setLang, getLang: () => currentLang, langs: SUPPORTED_LANGS, applyTranslations };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
