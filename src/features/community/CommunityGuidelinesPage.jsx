import { ArrowLeft, Flag, HeartHandshake, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import {
  CommunityCard,
  CommunityContent,
  CommunityPageFrame,
  CommunitySection,
  CommunitySectionHeader,
  SecondaryAction,
} from '../../components/community/forum/CommunityUi.js';
import { Seo } from '../../components/common/Seo.jsx';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { theme } from '../../styles/theme.js';

const GuidelineList = styled.ul`
  display: grid;
  gap: 15px;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    align-items: start;
    display: grid;
    gap: 4px 12px;
    grid-template-columns: auto 1fr;
  }

  svg {
    color: ${theme.colors.forest};
    grid-row: 1 / span 2;
    margin-top: 2px;
  }

  strong,
  p {
    margin: 0;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.55;
  }
`;

export default function CommunityGuidelinesPage() {
  const { t } = useI18n();

  return (
    <CommunityPageFrame>
      <Seo
        title={t('community.guidelines.title')}
        description={t('community.guidelines.seoDescription')}
        canonicalPath="/community/guidelines"
      />
      <CommunityContent>
        <CommunitySection aria-labelledby="guidelines-heading">
          <CommunitySectionHeader>
            <div>
              <h1 id="guidelines-heading">{t('community.guidelines.title')}</h1>
              <p>{t('community.guidelines.intro')}</p>
            </div>
            <SecondaryAction to="/community"><ArrowLeft size={17} aria-hidden="true" /> {t('community.guidelines.back')}</SecondaryAction>
          </CommunitySectionHeader>
          <CommunityCard>
            <GuidelineList>
              <li><HeartHandshake size={21} aria-hidden="true" /><strong>{t('community.guidelines.respectfulTitle')}</strong><p>{t('community.guidelines.respectfulText')}</p></li>
              <li><ShieldCheck size={21} aria-hidden="true" /><strong>{t('community.guidelines.honestTitle')}</strong><p>{t('community.guidelines.honestText')}</p></li>
              <li><ShieldCheck size={21} aria-hidden="true" /><strong>{t('community.guidelines.safeTitle')}</strong><p>{t('community.guidelines.safeText')}</p></li>
              <li><ShieldCheck size={21} aria-hidden="true" /><strong>{t('community.guidelines.privacyTitle')}</strong><p>{t('community.guidelines.privacyText')}</p></li>
              <li><ShieldCheck size={21} aria-hidden="true" /><strong>{t('community.guidelines.spamTitle')}</strong><p>{t('community.guidelines.spamText')}</p></li>
              <li><Flag size={21} aria-hidden="true" /><strong>{t('community.guidelines.reportTitle')}</strong><p>{t('community.guidelines.reportText')}</p></li>
            </GuidelineList>
          </CommunityCard>
          <CommunityCard>
            <p>
              {t('community.guidelines.termsBefore')}{' '}
              <Link to="/terms">{t('community.guidelines.termsLink')}</Link>{' '}
              {t('community.guidelines.termsAfter')}
            </p>
          </CommunityCard>
        </CommunitySection>
      </CommunityContent>
    </CommunityPageFrame>
  );
}
