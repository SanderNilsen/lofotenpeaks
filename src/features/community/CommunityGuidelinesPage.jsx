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
  return (
    <CommunityPageFrame>
      <Seo
        title="Community Guidelines"
        description="Simple guidelines for respectful and useful hiking discussions on Lofoten Peaks."
        canonicalPath="/community/guidelines"
      />
      <CommunityContent>
        <CommunitySection aria-labelledby="guidelines-heading">
          <CommunitySectionHeader>
            <div>
              <h1 id="guidelines-heading">Community Guidelines</h1>
              <p>Help keep Lofoten Peaks useful, welcoming, and grounded in honest hiking experience.</p>
            </div>
            <SecondaryAction to="/community"><ArrowLeft size={17} aria-hidden="true" /> Back to Community</SecondaryAction>
          </CommunitySectionHeader>
          <CommunityCard>
            <GuidelineList>
              <li><HeartHandshake size={21} aria-hidden="true" /><strong>Be respectful</strong><p>Discuss ideas without harassing, insulting, or impersonating other people.</p></li>
              <li><ShieldCheck size={21} aria-hidden="true" /><strong>Share useful and honest information</strong><p>Keep posts relevant and make it clear when conditions or experiences are from a particular date.</p></li>
              <li><ShieldCheck size={21} aria-hidden="true" /><strong>Do not post deliberately dangerous advice</strong><p>Do not knowingly share false route, access, equipment, or condition information.</p></li>
              <li><ShieldCheck size={21} aria-hidden="true" /><strong>Respect privacy and copyright</strong><p>Do not publish another person’s private information or content you do not have the right to share.</p></li>
              <li><ShieldCheck size={21} aria-hidden="true" /><strong>No spam or sales</strong><p>Community is for hiking knowledge and trip planning, not unsolicited promotion or equipment sales.</p></li>
              <li><Flag size={21} aria-hidden="true" /><strong>Report problems calmly</strong><p>Use the report action instead of escalating a conflict. Reports are reviewed before action is taken.</p></li>
            </GuidelineList>
          </CommunityCard>
          <CommunityCard>
            <p>
              The <Link to="/terms">Terms of Service</Link> also apply to Community contributions. Content may be hidden or removed when it breaks these guidelines or the Terms.
            </p>
          </CommunityCard>
        </CommunitySection>
      </CommunityContent>
    </CommunityPageFrame>
  );
}
