import React, { useState, useEffect, useCallback } from 'react';
import { TRANSLATIONS } from './translations';
import { LanguageContext } from './useLanguage';

const LANG_STORAGE_KEY = 'hopon_lang';
const SUPPORTED = ['en', 'zh', 'ms', 'ta'];

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved && SUPPORTED.includes(saved)) return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'en';
  });

  const setLang = useCallback((nextLang) => {
    if (!SUPPORTED.includes(nextLang)) return;
    setLangState(nextLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = useCallback(
    (key, params = {}) => {
      const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
      let str = dict[key] ?? TRANSLATIONS.en[key] ?? key;
      Object.entries(params).forEach(([k, v]) => {
        str = str.replaceAll(`{${k}}`, String(v));
      });
      return str;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}
