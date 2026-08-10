import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_LOCALE, LOCALE_TAGS } from './config.js';

const missingKeys = new Set();
const I18nContext = createContext(null);

function readKey(dictionary, key) {
  return key.split('.').reduce((value, segment) => value?.[segment], dictionary);
}

function interpolate(template, values) {
  return String(template).replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? `{${key}}`));
}

export function I18nProvider({ children, dictionary, locale = DEFAULT_LOCALE }) {
  const [englishFallback, setEnglishFallback] = useState(() => (locale === 'en' ? dictionary : null));
  const fallbackRequest = useRef(null);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const requestEnglishFallback = useCallback(() => {
    if (locale === 'en' || englishFallback || fallbackRequest.current) {
      return;
    }

    fallbackRequest.current = import('./en.js').then(({ en }) => {
      setEnglishFallback(en);
      return en;
    });
  }, [englishFallback, locale]);

  const t = useCallback(
    (key, values = {}) => {
      const localizedValue = readKey(dictionary, key);
      const fallbackValue = readKey(englishFallback, key);
      const value = localizedValue ?? fallbackValue;

      if (value === undefined) {
        requestEnglishFallback();

        if (import.meta.env.DEV && !missingKeys.has(`${locale}:${key}`)) {
          missingKeys.add(`${locale}:${key}`);
          console.error(`Missing translation: ${locale}:${key}`);
        }

        return values.defaultValue ?? '';
      }

      return typeof value === 'string' ? interpolate(value, values) : value;
    },
    [dictionary, englishFallback, locale, requestEnglishFallback],
  );

  const value = useMemo(
    () => ({
      locale,
      localeTag: LOCALE_TAGS[locale],
      isNorwegian: locale === 'nb',
      t,
      formatDate(date, options = {}) {
        return new Intl.DateTimeFormat(LOCALE_TAGS[locale], options).format(new Date(date));
      },
      formatNumber(number, options = {}) {
        return new Intl.NumberFormat(LOCALE_TAGS[locale], options).format(number);
      },
    }),
    [locale, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);

  if (!context) {
    throw new Error('useI18n must be used inside I18nProvider.');
  }

  return context;
}
