/**
 * PITSTOP i18n — Motor de internacionalização leve, sem dependências externas.
 * Suporta: data-i18n, data-i18n-placeholder, data-i18n-title, data-i18n-aria, data-i18n-html
 * Persiste idioma em localStorage('pitstop_lang'). Fallback para 'pt'.
 */
(function () {
  'use strict';

  const STORAGE_KEY  = 'pitstop_lang';
  const SUPPORTED    = ['pt', 'en', 'hi'];
  const DEFAULT_LANG = 'pt';

  const LANG_NAMES = { pt: 'Português', en: 'English', hi: 'हिन्दी' };

  let _translations = {};
  let _currentLang  = DEFAULT_LANG;

  /** Devolve o idioma inicial (localStorage → browser → default) */
  function _detectLang() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && SUPPORTED.includes(stored)) return stored;
    const browser = (navigator.language || navigator.userLanguage || '').slice(0, 2).toLowerCase();
    if (SUPPORTED.includes(browser)) return browser;
    return DEFAULT_LANG;
  }

  /** Lê uma chave aninhada como "nav.home" em segurança */
  function _get(obj, path) {
    return path.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : null), obj);
  }

  /** Traduz uma chave, com fallback ao próprio key */
  function t(key, params) {
    let str = _get(_translations, key);
    if (str === null) return key;
    if (params) {
      Object.keys(params).forEach(k => {
        str = str.replace(new RegExp('\\{\\{' + k + '\\}\\}', 'g'), params[k]);
      });
    }
    return str;
  }

  /** Fecha todos os dropdowns abertos */
  function _closeAll() {
    document.querySelectorAll('.lang-dropdown.is-open').forEach(d => {
      d.classList.remove('is-open');
      const sw = d.closest('.lang-switcher');
      const tr = sw && sw.querySelector('.lang-trigger');
      if (tr) { tr.classList.remove('is-open'); tr.setAttribute('aria-expanded', 'false'); }
    });
  }

  /** Aplica as traduções a todos os elementos com data-i18n* */
  function applyTranslations(root) {
    root = root || document;

    root.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const val = t(key);
      if (val !== key) el.textContent = val;
    });

    root.querySelectorAll('[data-i18n-html]').forEach(el => {
      const key = el.getAttribute('data-i18n-html');
      const val = t(key);
      if (val !== key) el.innerHTML = val;
    });

    root.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      const val = t(key);
      if (val !== key) el.placeholder = val;
    });

    root.querySelectorAll('[data-i18n-title]').forEach(el => {
      const key = el.getAttribute('data-i18n-title');
      const val = t(key);
      if (val !== key) el.title = val;
    });

    root.querySelectorAll('[data-i18n-aria]').forEach(el => {
      const key = el.getAttribute('data-i18n-aria');
      const val = t(key);
      if (val !== key) el.setAttribute('aria-label', val);
    });

    // Atualiza o nome do idioma no botão trigger
    document.querySelectorAll('.lang-current-text').forEach(el => {
      el.textContent = LANG_NAMES[_currentLang] || _currentLang;
    });

    // Marca a opção ativa no dropdown
    document.querySelectorAll('.lang-option').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.lang === _currentLang);
    });

    // Retrocompat com .lang-btn (botões simples antigos)
    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.lang === _currentLang);
    });
  }

  /** Carrega o ficheiro JSON e aplica as traduções */
  function _load(lang) {
    return fetch('locales/' + lang + '.json?v=' + Date.now())
      .then(r => {
        if (!r.ok) throw new Error('locale not found: ' + lang);
        return r.json();
      })
      .then(data => {
        _translations = data;
        _currentLang  = lang;
        localStorage.setItem(STORAGE_KEY, lang);
        document.documentElement.lang = lang;
        applyTranslations();
        document.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
      })
      .catch(err => console.warn('[i18n]', err));
  }

  /** Muda o idioma */
  function setLang(lang) {
    if (!SUPPORTED.includes(lang)) lang = DEFAULT_LANG;
    return _load(lang);
  }

  function getLang() { return _currentLang; }

  // API pública
  window.i18n = { t, setLang, getLang, applyTranslations, langs: SUPPORTED };

  // Inicialização automática após DOM pronto
  function _init() {
    // ── Dropdown switchers ──────────────────────────────────
    document.querySelectorAll('.lang-switcher').forEach(switcher => {
      const trigger  = switcher.querySelector('.lang-trigger');
      const dropdown = switcher.querySelector('.lang-dropdown');
      if (!trigger || !dropdown) return;

      trigger.addEventListener('click', e => {
        e.stopPropagation();
        const isOpen = dropdown.classList.contains('is-open');
        _closeAll();
        if (!isOpen) {
          dropdown.classList.add('is-open');
          trigger.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
        }
      });

      dropdown.querySelectorAll('.lang-option').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          setLang(btn.dataset.lang);
          _closeAll();
        });
      });
    });

    // Retrocompat: botões .lang-btn simples fora de dropdown
    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.addEventListener('click', () => setLang(btn.dataset.lang));
    });

    // Fechar ao clicar fora
    document.addEventListener('click', _closeAll);

    // Fechar com Escape
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') _closeAll();
    });

    _load(_detectLang());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _init);
  } else {
    _init();
  }
})();
