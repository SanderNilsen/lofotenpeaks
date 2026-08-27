import { ExternalLink } from 'lucide-react';
import styled from 'styled-components';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { getSafeHttpUrl } from '../../lib/urlSafety.js';
import { theme } from '../../styles/theme.js';

const CreditList = styled.ul`
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  list-style: none;
  margin: 0;
  padding: 0;

  @media (max-width: 680px) {
    grid-template-columns: 1fr;
  }
`;

const CreditItem = styled.li`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.small};
  display: grid;
  gap: 5px;
  line-height: 1.45;
  min-width: 0;
  padding: 13px 14px;
`;

const CreditLabel = styled.span`
  color: ${theme.colors.muted};
  font-size: 0.78rem;
  font-weight: 800;
  text-transform: uppercase;
`;

const CreditLink = styled.a`
  align-items: center;
  color: ${theme.colors.forest};
  display: inline-flex;
  font-weight: 800;
  gap: 6px;
  overflow-wrap: anywhere;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    border-radius: 2px;
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }
`;

const CreditText = styled.span`
  color: ${theme.colors.ink};
  font-weight: 800;
`;

const License = styled.span`
  color: ${theme.colors.muted};
  font-size: 0.9rem;
`;

const StatusText = styled.p`
  color: ${theme.colors.muted};
  line-height: 1.5;
  margin: 0;
`;

function formatFileLabel(fileName) {
  return fileName
    .replace(/\.[^.]+$/, '')
    .replaceAll('-', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function isUrl(value) {
  return Boolean(getSafeHttpUrl(value, 1000));
}

function getCreditHref(credit) {
  const creditUrl = getSafeHttpUrl(credit.creditUrl, 1000);

  if (creditUrl) {
    return creditUrl;
  }

  return getSafeHttpUrl(credit.source, 500);
}

function getCreditLabel(credit, fallback) {
  if (!credit.source || isUrl(credit.source)) {
    return fallback;
  }

  return credit.source;
}

export function ImageCredits({ credits = [] }) {
  const { t } = useI18n();

  if (credits.length === 0) {
    return <StatusText>{t('photos.noCredits')}</StatusText>;
  }

  return (
    <CreditList>
      {credits.map((credit, index) => (
        <CreditItem key={credit.fileName || credit.creditUrl || `${credit.source}-${index}`}>
          <CreditLabel>{credit.fileName ? formatFileLabel(credit.fileName) : t('photos.credit')}</CreditLabel>
          {getCreditHref(credit) ? (
            <CreditLink href={getCreditHref(credit)} target="_blank" rel="noopener noreferrer">
              {getCreditLabel(credit, t('photos.source'))} <ExternalLink size={14} aria-hidden="true" />
            </CreditLink>
          ) : (
            credit.source && <CreditText>{credit.source}</CreditText>
          )}
          {credit.license && <License>{credit.license}</License>}
        </CreditItem>
      ))}
    </CreditList>
  );
}
