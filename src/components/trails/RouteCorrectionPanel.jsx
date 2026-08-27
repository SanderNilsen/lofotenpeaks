import { Flag, LogIn, Send, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { useAuth } from '../../features/auth/AuthProvider.jsx';
import { submitRouteCorrection } from '../../lib/supabase/api.js';
import { theme } from '../../styles/theme.js';
import { useI18n } from '../../i18n/I18nProvider.jsx';

const Panel = styled.section`
  border-top: 1px solid ${theme.colors.line};
  display: grid;
  gap: 14px;
  padding: 24px 0;

  h2,
  p {
    margin: 0;
  }

  h2 {
    align-items: center;
    display: flex;
    font-size: 1.25rem;
    gap: 8px;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.6;
    max-width: 760px;
  }
`;

const Form = styled.form`
  background: ${theme.colors.background};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.small};
  display: grid;
  gap: 14px;
  max-width: 760px;
  padding: 18px;
`;

const Grid = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(2, minmax(0, 1fr));

  @media (max-width: 620px) {
    grid-template-columns: 1fr;
  }
`;

const Field = styled.label`
  display: grid;
  font-size: 0.84rem;
  font-weight: 800;
  gap: 6px;

  input,
  select,
  textarea {
    background: ${theme.colors.surface};
    border: 1px solid ${theme.colors.line};
    border-radius: ${theme.radii.small};
    color: ${theme.colors.ink};
    font: inherit;
    min-height: 44px;
    padding: 10px;
    width: 100%;

    &:focus-visible {
      border-color: ${theme.colors.fjord};
      outline: 3px solid rgba(36, 95, 130, 0.2);
      outline-offset: 1px;
    }
  }

  textarea {
    min-height: 120px;
    resize: vertical;
  }

  small {
    color: ${theme.colors.muted};
    font-size: 0.78rem;
    font-weight: 600;
    line-height: 1.45;
  }
`;

const FullField = styled(Field)`
  grid-column: 1 / -1;
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
`;

const Button = styled.button`
  align-items: center;
  background: ${({ $secondary }) => ($secondary ? theme.colors.surface : theme.colors.forest)};
  border: 1px solid ${({ $secondary }) => ($secondary ? theme.colors.line : theme.colors.forest)};
  border-radius: ${theme.radii.small};
  color: ${({ $secondary }) => ($secondary ? theme.colors.ink : theme.colors.surface)};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-weight: 850;
  gap: 7px;
  justify-content: center;
  min-height: 44px;
  padding: 10px 14px;

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.62;
  }
`;

const AccountLink = styled(Link)`
  color: ${theme.colors.forest};
  font-weight: 850;
`;

const Message = styled.p`
  background: ${({ $error }) => ($error ? '#f2e6dc' : '#e8f2ef')};
  border: 1px solid ${({ $error }) => ($error ? '#dfc4af' : '#bdd8cf')};
  border-radius: ${theme.radii.small};
  color: ${({ $error }) => ($error ? '#713d1f' : theme.colors.forest)} !important;
  font-weight: 750;
  padding: 11px;
`;

const initialForm = {
  category: 'route_description',
  affectedSection: '',
  details: '',
  sourceUrl: '',
  observedOn: '',
};

export function RouteCorrectionPanel({ trail }) {
  const { t } = useI18n();
  const { isConfigured, isLoading, user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState({ type: 'idle', message: '' });
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setStatus({ type: 'idle', message: '' });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (form.details.trim().length < 20) {
      setStatus({ type: 'error', message: t('corrections.detailLengthError') });
      return;
    }

    setStatus({ type: 'loading', message: '' });

    try {
      await submitRouteCorrection({ trailId: trail.id, ...form });
      setForm(initialForm);
      setIsOpen(false);
      setStatus({ type: 'success', message: t('corrections.sent') });
    } catch (error) {
      setStatus({
        type: 'error',
        message: error?.message?.includes('Accept the current Terms')
          ? t('corrections.acceptTerms')
          : t('corrections.error'),
      });
    }
  }

  return (
    <Panel aria-labelledby="route-correction-heading">
      <h2 id="route-correction-heading"><Flag size={19} aria-hidden="true" /> {t('corrections.title')}</h2>
      <p>{t('corrections.intro')}</p>
      {!isConfigured && <Message>{t('corrections.notConnected')}</Message>}
      {isConfigured && isLoading && <p role="status">{t('corrections.checkingAccount')}</p>}
      {isConfigured && !isLoading && !user && (
        <p><AccountLink to="/account"><LogIn size={16} aria-hidden="true" /> {t('corrections.signIn')}</AccountLink>{' '}{t('corrections.signInSuffix')}</p>
      )}
      {isConfigured && !isLoading && user && !isOpen && (
        <Button type="button" $secondary onClick={() => setIsOpen(true)}>
          <Flag size={16} aria-hidden="true" /> {t('corrections.open')}
        </Button>
      )}
      {isOpen && (
        <Form onSubmit={handleSubmit}>
          <Grid>
            <Field>
              {t('corrections.category')}
              <select value={form.category} onChange={(event) => updateField('category', event.target.value)}>
                {['route_description', 'map_gpx', 'trailhead', 'parking_access', 'difficulty', 'duration_distance', 'safety', 'broken_link', 'other'].map((category) => (
                  <option key={category} value={category}>{t(`corrections.categories.${category}`)}</option>
                ))}
              </select>
            </Field>
            <Field>
              {t('corrections.observedOn')}
              <input
                type="date"
                max={today}
                value={form.observedOn}
                onChange={(event) => updateField('observedOn', event.target.value)}
              />
            </Field>
            <Field>
              {t('corrections.affectedSection')}
              <input
                maxLength="120"
                value={form.affectedSection}
                placeholder={t('corrections.affectedPlaceholder')}
                onChange={(event) => updateField('affectedSection', event.target.value)}
              />
            </Field>
            <Field>
              {t('corrections.source')}
              <input
                type="url"
                maxLength="500"
                value={form.sourceUrl}
                placeholder="https://"
                onChange={(event) => updateField('sourceUrl', event.target.value)}
              />
            </Field>
            <FullField>
              {t('corrections.details')}
              <textarea
                required
                minLength="20"
                maxLength="2000"
                value={form.details}
                onChange={(event) => updateField('details', event.target.value)}
              />
              <small>{t('corrections.detailsHint')}</small>
            </FullField>
          </Grid>
          <Actions>
            <Button type="submit" disabled={status.type === 'loading'}>
              <Send size={16} aria-hidden="true" /> {status.type === 'loading' ? t('corrections.sending') : t('corrections.send')}
            </Button>
            <Button type="button" $secondary onClick={() => setIsOpen(false)}>
              <X size={16} aria-hidden="true" /> {t('common.cancel')}
            </Button>
          </Actions>
        </Form>
      )}
      {status.message && (
        <Message $error={status.type === 'error'} role={status.type === 'error' ? 'alert' : 'status'} aria-live="polite">
          {status.message}
        </Message>
      )}
    </Panel>
  );
}
