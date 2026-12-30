'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { LANG_COOKIE, translate, translateMessage, type Lang, type Text } from '@/lib/i18n';
import { formatDate, formatMonthLabel } from '@/lib/format';
import { Segmented } from './ui';

function createLanguage(lang: Lang) {
  return {
    lang,
    t: (text: Text, values?: Record<string, string | number>) => translate(lang, text, values),
    /** For server messages and stored values, which are not known in advance */
    tm: (message: string) => translateMessage(lang, message),
    units: (value: unknown) => {
      const n = Number(value) || 0;
      return `${n.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')} ${lang === 'en' && n !== 1 ? 'units' : 'unit'}`;
    },
    formatDate: (value: unknown) => formatDate(value, lang),
    formatMonthLabel: (label: string) => formatMonthLabel(label, lang),
  };
}

const LanguageContext = createContext({ ...createLanguage('id'), setLang: (_lang: Lang) => {} });

export const useLanguage = () => useContext(LanguageContext);

/** The server passes the saved choice, so the first paint is already in the right language. */
export function LanguageProvider({ initial, children }: { initial: Lang; children: ReactNode }) {
  const [lang, setLang] = useState(initial);

  const value = useMemo(() => ({
    ...createLanguage(lang),
    setLang: (next: Lang) => {
      const secure = window.location.protocol === 'https:' ? '; secure' : '';
      document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax${secure}`;
      document.documentElement.lang = next;
      setLang(next);
    },
  }), [lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function LanguageSwitch({ short = false }: { short?: boolean }) {
  const { lang, setLang, t } = useLanguage();
  return (
    <Segmented
      label={t('Bahasa')}
      value={lang}
      onChange={setLang}
      options={[
        { value: 'id', label: short ? 'ID' : 'Indonesia', title: 'Bahasa Indonesia' },
        { value: 'en', label: short ? 'EN' : 'English', title: 'English' },
      ]}
    />
  );
}
