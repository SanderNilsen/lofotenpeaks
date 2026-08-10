import { Flag, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styled from 'styled-components';
import { COMMUNITY_LIMITS, COMMUNITY_REPORT_REASONS, getCommunityMutationError } from '../../../lib/communityForum.js';
import { reportContent } from '../../../lib/supabase/api.js';
import { useI18n } from '../../../i18n/I18nProvider.jsx';
import { theme } from '../../../styles/theme.js';
import { Button, Field, StatusMessage } from './CommunityUi.js';

const Backdrop = styled.div`
  background: rgba(18, 21, 19, 0.62);
  inset: 0;
  position: fixed;
  z-index: 2500;
`;

const Scroller = styled.div`
  align-items: center;
  display: flex;
  inset: 0;
  justify-content: center;
  overflow-y: auto;
  padding: 24px;
  position: absolute;
`;

const Dialog = styled.section`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  box-shadow: ${theme.shadow};
  display: grid;
  gap: 18px;
  max-width: 520px;
  padding: 22px;
  width: 100%;

  h2,
  p {
    margin: 0;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.55;
  }
`;

const Header = styled.header`
  align-items: start;
  display: flex;
  gap: 16px;
  justify-content: space-between;

  h2 {
    align-items: center;
    display: flex;
    font-size: 1.25rem;
    gap: 8px;
  }
`;

const CloseButton = styled.button`
  align-items: center;
  background: transparent;
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.small};
  color: ${theme.colors.ink};
  cursor: pointer;
  display: inline-flex;
  flex: 0 0 auto;
  height: 44px;
  justify-content: center;
  width: 44px;

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }
`;

const Form = styled.form`
  display: grid;
  gap: 16px;
`;

export function CommunityReportDialog({ contentType, isOpen, onClose, targetId }) {
  const { t } = useI18n();
  const [reason, setReason] = useState('spam');
  const [details, setDetails] = useState('');
  const [status, setStatus] = useState({ type: 'idle', message: '' });
  const dialogRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const previousActiveElement = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const focusable = [...(dialogRef.current?.querySelectorAll(
        'button:not([disabled]), select:not([disabled]), textarea:not([disabled])',
      ) ?? [])];

      if (focusable.length === 0) {
        return;
      }

      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      previousActiveElement?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus({ type: 'loading', message: '' });

    try {
      await reportContent({ contentType, targetId, reason, details });
      setStatus({ type: 'success', message: t('community.report.sent') });
      setDetails('');
    } catch (error) {
      setStatus({
        type: 'error',
        message: getCommunityMutationError(error, t('community.report.error'), t),
      });
    }
  }

  return createPortal(
    <Backdrop>
      <Scroller onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
        <Dialog ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="community-report-title">
          <Header>
            <div>
              <h2 id="community-report-title"><Flag size={20} aria-hidden="true" /> {t('community.report.title')}</h2>
              <p>{t('community.report.intro')}</p>
            </div>
            <CloseButton ref={closeRef} type="button" onClick={onClose} aria-label={t('community.report.close')}>
              <X size={20} aria-hidden="true" />
            </CloseButton>
          </Header>
          <Form onSubmit={handleSubmit}>
            <Field>
              <span>{t('community.report.reason')}</span>
              <select value={reason} onChange={(event) => setReason(event.target.value)}>
                {COMMUNITY_REPORT_REASONS.map((option) => (
                  <option key={option.value} value={option.value}>{t(`community.report.reasons.${option.value}`)}</option>
                ))}
              </select>
            </Field>
            <Field>
              <span>{t('community.report.details')}</span>
              <textarea
                value={details}
                maxLength={COMMUNITY_LIMITS.reportMax}
                onChange={(event) => setDetails(event.target.value)}
              />
              <small>{t('community.composer.characters', { current: details.length, maximum: COMMUNITY_LIMITS.reportMax })}</small>
            </Field>
            {status.message && (
              <StatusMessage $error={status.type === 'error'} role={status.type === 'error' ? 'alert' : 'status'}>
                {status.message}
              </StatusMessage>
            )}
            <Button type="submit" disabled={status.type === 'loading' || status.type === 'success'}>
              <Flag size={16} aria-hidden="true" />{' '}
              {status.type === 'loading' ? t('community.report.submitting') : t('community.report.submit')}
            </Button>
          </Form>
        </Dialog>
      </Scroller>
    </Backdrop>,
    document.body,
  );
}
