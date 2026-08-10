import { useEffect, useState } from 'react';
import { getRemoteMountainGuides } from '../../lib/supabase/api.js';
import { isSupabaseConfigured } from '../../lib/supabase/client.js';
import { useI18n } from '../../i18n/I18nProvider.jsx';

export function useMountainGuides() {
  const { locale, t } = useI18n();
  const [content, setContent] = useState(() => ({
    mountains: [],
    trails: [],
    isLoading: isSupabaseConfigured,
    error: isSupabaseConfigured ? null : t('errors.guidesNotConfigured'),
  }));

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setContent({ mountains: [], trails: [], isLoading: false, error: t('errors.guidesNotConfigured') });
      return undefined;
    }

    let isMounted = true;
    setContent((current) => ({ ...current, isLoading: true, error: null }));

    getRemoteMountainGuides(locale)
      .then((remoteContent) => {
        if (!isMounted) {
          return;
        }

        setContent({ ...remoteContent, isLoading: false, error: null });
      })
      .catch(() => {
        if (isMounted) {
          setContent({
            mountains: [],
            trails: [],
            isLoading: false,
            error: t('errors.guidesUnavailable'),
          });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [locale, t]);

  return content;
}
