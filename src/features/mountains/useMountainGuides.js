import { useEffect, useRef, useState } from 'react';
import { getRemoteMountainGuides } from '../../lib/supabase/api.js';
import { isSupabaseConfigured } from '../../lib/supabase/client.js';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { discardInitialMountainPage, getInitialMountainPage } from './initialMountainPage.js';

export function useMountainGuides(slug) {
  const { locale, t } = useI18n();
  const initialRef = useRef();
  if (initialRef.current === undefined) initialRef.current = getInitialMountainPage(slug, locale, t);
  const [content, setContent] = useState(() => initialRef.current ?? ({
    mountains: [],
    trails: [],
    isLoading: isSupabaseConfigured,
    error: isSupabaseConfigured ? null : t('errors.guidesNotConfigured'),
  }));

  useEffect(() => {
    // The initial document owns this snapshot. A later mount or navigation must
    // read Supabase again, including after a guide was edited in Admin.
    discardInitialMountainPage();
    if (initialRef.current?.slug !== slug || initialRef.current?.locale !== locale) initialRef.current = null;
    const initial = initialRef.current;
    if (initial) {
      setContent(initial);
      // Keep the server's 404/503 authoritative for this document.
      if (initial.status !== 200 || !slug || initial.hasDirectory) return undefined;
    }
    if (!isSupabaseConfigured) {
      if (initial) return undefined;
      setContent({ mountains: [], trails: [], isLoading: false, error: t('errors.guidesNotConfigured') });
      return undefined;
    }

    let isMounted = true;
    if (!initial) setContent((current) => ({ ...current, isLoading: true, error: null }));

    getRemoteMountainGuides(locale)
      .then((remoteContent) => {
        if (!isMounted) {
          return;
        }

        // Fetch the other guides for the existing related-hikes section while
        // retaining the exact selected guide that produced this HTML document.
        setContent({
          mountains: initial ? [
            ...initial.mountains,
            ...remoteContent.mountains.filter((item) => !initial.mountains.some((selected) => selected.id === item.id)),
          ] : remoteContent.mountains,
          trails: initial ? [
            ...initial.trails,
            ...remoteContent.trails.filter((item) => !initial.mountains.some((selected) => selected.id === item.mountainId)),
          ] : remoteContent.trails,
          isLoading: false,
          error: null,
        });
      })
      .catch(() => {
        if (isMounted && !initial) {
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
  }, [locale, slug, t]);

  return content;
}
