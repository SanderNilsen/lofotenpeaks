import { AlertTriangle, ExternalLink, ShieldCheck } from 'lucide-react';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { Seo } from '../../components/common/Seo.jsx';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { COOKIE_CONSENT_STORAGE_KEY, GOOGLE_ANALYTICS_ID } from '../../lib/cookieConsent.js';
import { theme } from '../../styles/theme.js';

const Page = styled.div`
  margin: 0 auto;
  max-width: ${theme.pageWidth};
  min-width: 0;
  padding: 56px 24px 24px;

  @media (max-width: 640px) {
    padding: 32px 16px 16px;
  }
`;

const Hero = styled.header`
  border-bottom: 1px solid ${theme.colors.line};
  display: grid;
  gap: 16px;
  padding-bottom: 32px;

  h1 {
    font-size: 3.8rem;
    line-height: 1;
    margin: 0;
  }

  p {
    color: ${theme.colors.muted};
    font-size: 1.08rem;
    line-height: 1.7;
    margin: 0;
    max-width: 760px;
  }

  @media (max-width: 640px) {
    gap: 14px;
    padding-bottom: 24px;

    h1 {
      font-size: 2.25rem;
      line-height: 1.08;
    }

    p {
      font-size: 1rem;
      line-height: 1.6;
    }
  }
`;

const Updated = styled.p`
  color: ${theme.colors.ink} !important;
  font-size: 0.94rem !important;
  font-weight: 800;
`;

const PolicyLayout = styled.div`
  align-items: start;
  display: grid;
  gap: 52px;
  grid-template-columns: minmax(190px, 250px) minmax(0, 760px);
  justify-content: space-between;
  padding-top: 38px;

  @media (max-width: 860px) {
    gap: 30px;
    grid-template-columns: 1fr;
    padding-top: 28px;
  }
`;

const Contents = styled.nav`
  border-left: 3px solid ${theme.colors.forest};
  padding-left: 18px;
  position: sticky;
  top: 106px;

  h2 {
    font-size: 1rem;
    margin: 0 0 12px;
  }

  ol {
    display: grid;
    gap: 7px;
    list-style-position: inside;
    margin: 0;
    padding: 0;
  }

  a {
    color: ${theme.colors.muted};
    font-size: 0.9rem;
    line-height: 1.45;
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
  }

  a:hover {
    color: ${theme.colors.fjord};
  }

  a:focus-visible {
    border-radius: 2px;
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }

  @media (max-width: 860px) {
    position: static;

    ol {
      column-gap: 24px;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 420px) {
    ol {
      grid-template-columns: 1fr;
    }
  }
`;

const Article = styled.article`
  display: grid;
  gap: 44px;
  min-width: 0;

  @media (max-width: 640px) {
    gap: 36px;
  }
`;

const Section = styled.section`
  min-width: 0;
  overflow-wrap: anywhere;
  scroll-margin-top: 104px;

  h2 {
    font-size: 1.65rem;
    line-height: 1.25;
    margin: 0 0 16px;
  }

  h3 {
    font-size: 1.1rem;
    line-height: 1.35;
    margin: 26px 0 10px;
  }

  p,
  li {
    line-height: 1.72;
  }

  p {
    margin: 0 0 14px;
  }

  ul {
    display: grid;
    gap: 8px;
    margin: 12px 0 0;
    padding-left: 22px;
  }

  a {
    color: ${theme.colors.fjord};
    font-weight: 700;
    text-underline-offset: 3px;
  }

  a:focus-visible {
    border-radius: 2px;
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }

  code {
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  @media (max-width: 640px) {
    h2 {
      font-size: 1.45rem;
      line-height: 1.3;
      margin-bottom: 14px;
    }

    h3 {
      font-size: 1.05rem;
      margin-top: 22px;
    }

    p,
    li {
      line-height: 1.65;
    }

    ul {
      padding-left: 20px;
    }
  }
`;

const ControllerDetails = styled.dl`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  display: grid;
  margin: 20px 0 0;
  padding: 6px 20px;

  div {
    display: grid;
    gap: 12px;
    grid-template-columns: minmax(130px, 180px) minmax(0, 1fr);
    padding: 14px 0;
  }

  div + div {
    border-top: 1px solid ${theme.colors.line};
  }

  dt {
    color: ${theme.colors.muted};
    font-weight: 700;
  }

  dd {
    margin: 0;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  @media (max-width: 560px) {
    padding: 4px 14px;

    div {
      gap: 5px;
      grid-template-columns: 1fr;
    }
  }
`;

const Notice = styled.div`
  background: #fff7ed;
  border: 1px solid #d79b62;
  border-radius: ${theme.radii.medium};
  color: #5b351a;
  display: grid;
  gap: 10px;
  grid-template-columns: auto minmax(0, 1fr);
  margin: 20px 0;
  padding: 16px;

  strong {
    display: block;
    margin-bottom: 4px;
  }

  p {
    margin: 0;
  }

  @media (max-width: 560px) {
    grid-template-columns: 1fr;
    padding: 14px;
  }
`;

const Summary = styled.div`
  background: #e8f2ef;
  border-left: 4px solid ${theme.colors.forest};
  border-radius: 0 ${theme.radii.medium} ${theme.radii.medium} 0;
  color: #183f35;
  padding: 18px 20px;

  p:last-child {
    margin-bottom: 0;
  }

  @media (max-width: 560px) {
    padding: 16px;
  }
`;

const TableWrap = styled.div.attrs({ tabIndex: 0 })`
  max-width: 100%;
  margin: 20px 0;
  overflow-x: auto;

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }
`;

const PolicyTable = styled.table`
  border-collapse: collapse;
  min-width: 680px;
  width: 100%;

  th,
  td {
    border-bottom: 1px solid ${theme.colors.line};
    line-height: 1.55;
    padding: 14px 12px;
    text-align: left;
    vertical-align: top;
  }

  th {
    background: ${theme.colors.ink};
    color: #fff;
    font-size: 0.85rem;
  }

  td {
    background: ${theme.colors.surface};
    font-size: 0.92rem;
  }

  @media (max-width: 640px) {
    display: block;
    min-width: 0;

    thead {
      clip: rect(0 0 0 0);
      clip-path: inset(50%);
      height: 1px;
      overflow: hidden;
      position: absolute;
      white-space: nowrap;
      width: 1px;
    }

    tbody {
      display: grid;
      gap: 12px;
    }

    tr {
      background: ${theme.colors.surface};
      border: 1px solid ${theme.colors.line};
      border-radius: ${theme.radii.medium};
      display: block;
      overflow: hidden;
    }

    td {
      background: transparent;
      border-bottom: 1px solid ${theme.colors.line};
      display: grid;
      gap: 4px;
      padding: 12px 14px;
    }

    td::before {
      color: ${theme.colors.muted};
      content: attr(data-label);
      font-size: 0.76rem;
      font-weight: 800;
      text-transform: uppercase;
    }

    td:last-child {
      border-bottom: 0;
    }
  }
`;

const ProviderLink = styled.a`
  align-items: center;
  display: inline-flex;
  flex-wrap: wrap;
  gap: 5px;
  max-width: 100%;
  overflow-wrap: anywhere;
`;

const tocItems = [
  ['controller', 'Controller'],
  ['scope', 'Scope'],
  ['data-collected', 'Data collected'],
  ['purposes', 'Purposes and legal bases'],
  ['public-information', 'Public information'],
  ['location-gpx', 'Location and GPX data'],
  ['cookies', 'Cookies and storage'],
  ['providers', 'Service providers'],
  ['transfers', 'International transfers'],
  ['retention', 'Retention'],
  ['deletion', 'Account deletion'],
  ['security', 'Security'],
  ['rights', 'Your rights'],
  ['complaints', 'Complaints'],
  ['children', 'Children'],
  ['external-content', 'External content'],
  ['changes', 'Changes'],
];

const norwegianTocItems = [
  ['controller', 'Ansvarlig for behandlingen'],
  ['scope', 'Omfang'],
  ['data-collected', 'Personopplysninger vi behandler'],
  ['purposes', 'Formål og behandlingsgrunnlag'],
  ['public-information', 'Offentlig informasjon'],
  ['location-gpx', 'Posisjon og GPX-data'],
  ['cookies', 'Informasjonskapsler og lagring'],
  ['providers', 'Tjenesteleverandører'],
  ['transfers', 'Overføring utenfor EØS'],
  ['retention', 'Lagringstid'],
  ['deletion', 'Sletting av konto'],
  ['security', 'Sikkerhet'],
  ['rights', 'Rettighetene dine'],
  ['complaints', 'Klager'],
  ['children', 'Barn'],
  ['external-content', 'Eksternt innhold'],
  ['changes', 'Endringer'],
];

function ExternalProviderLink({ href, children }) {
  return (
    <ProviderLink href={href} target="_blank" rel="noreferrer">
      {children} <ExternalLink size={14} aria-hidden="true" />
    </ProviderLink>
  );
}

export function PrivacyPage() {
  const { hash } = useLocation();
  const { locale } = useI18n();

  useEffect(() => {
    if (!hash) {
      return;
    }

    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    target?.scrollIntoView();
  }, [hash]);

  if (locale === 'nb') {
    return <NorwegianPrivacyPage />;
  }

  return (
    <Page>
      <Seo
        title="Privacy Policy"
        description="How Lofoten Peaks collects, uses, shares, and protects personal data, including account, location, check-in, comment, and analytics information."
      />

      <Hero>
        <h1>Privacy Policy</h1>
        <p>
          This policy explains how Lofoten Peaks handles personal data when you browse the hiking guide, create an
          account, check in at a summit, join the leaderboard, comment, use Community, or recommend a hike. It also explains the
          external services used to provide maps, weather, hosting, authentication, optional Strava activity sync,
          and optional analytics.
        </p>
        <Updated>Last updated: 9 August 2026</Updated>
      </Hero>

      <PolicyLayout>
        <Contents aria-label="Privacy Policy contents">
          <h2>Contents</h2>
          <ol>
            {tocItems.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`}>{label}</a>
              </li>
            ))}
          </ol>
        </Contents>

        <Article>
          <Section id="controller">
            <h2>1. Who is responsible for processing?</h2>
            <p>
              Lofoten Peaks is operated by a private individual in Norway. The operator determines why and how
              personal data is processed through lofotenpeaks.no and is responsible for that processing under the EU
              General Data Protection Regulation (GDPR) and the Norwegian Personal Data Act.
            </p>
            <ControllerDetails>
              <div>
                <dt>Operator</dt>
                <dd>Private individual</dd>
              </div>
              <div>
                <dt>Website</dt>
                <dd>Lofoten Peaks</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>Norway</dd>
              </div>
              <div>
                <dt>Privacy contact</dt>
                <dd>
                  <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>
                </dd>
              </div>
            </ControllerDetails>
          </Section>

          <Section id="scope">
            <h2>2. Scope</h2>
            <p>
              This policy applies to lofotenpeaks.no and the account, mountain-guide, summit check-in, leaderboard,
              comment, hike-recommendation, and optional Strava synchronization features available through the website.
              It does not govern external websites that you choose to visit through a link.
            </p>
            <Summary>
              <p>
                <strong>In short:</strong> browsing the guide does not require an account. Account features are
                optional. Precise location is requested only when you press “Use my location” for a summit check-in.
                Connecting Strava is optional and imported routes only create suggestions that you choose whether to
                confirm. Google Analytics is optional and must remain disabled unless you consent.
              </p>
            </Summary>
          </Section>

          <Section id="data-collected">
            <h2>3. Personal data collected</h2>

            <h3>Account and authentication data</h3>
            <p>
              When you register or sign in, the website processes your email address, password, user ID, authentication
              tokens, account creation time, email-confirmation status, and sign-in/session information. Supabase Auth
              handles the password and authentication process. Lofoten Peaks does not receive your plain-text password.
              Registration and sign-in currently use email and password only. No social login is implemented.
            </p>
            <p>
              The current website has no self-service password-reset interface. Supabase may send account confirmation
              emails if confirmation is enabled in the project settings.
            </p>
            <p>
              Lofoten Peaks records the version and server timestamp when you accept the Terms of Service and acknowledge
              the Privacy Policy. Existing users must accept the current Terms before posting a comment, recommending a
              hike, or submitting a route correction.
            </p>

            <h3>Profile data</h3>
            <p>
              A profile may contain a display name, avatar URL, short biography, total points, user ID, and profile
              creation/update timestamps. Older profiles may retain a legacy username, although the website no longer
              asks users to create or edit one. Display names must not be email addresses.
            </p>
            <p>
              The account dashboard also shows badge progress calculated from approved check-ins, comments, and hike
              recommendations. Earned badge records contain the badge identifier, the date earned, and whether the
              one-time award notice has been shown.
            </p>

            <h3>Summit check-ins and location</h3>
            <p>
              If you choose to check in, the browser requests your current latitude and longitude. Browser-reported
              accuracy is sent with the submitted coordinates to Supabase. The backend compares the coordinates with the
              configured summit coordinates. Exact coordinates, calculated summit distance, and reported accuracy are
              stored in a separate private verification record. The public check-in record contains the user, mountain
              and trail references, check-in time and day, points, status, and any note submitted before the note option
              was removed, but has no precise coordinate or summit-distance columns.
            </p>

            <h3>Optional Strava connection and activity data</h3>
            <p>
              If you choose to connect Strava, Lofoten Peaks stores the Strava athlete ID, name, authorised scopes,
              access and refresh tokens, token expiry, connection time, and last synchronization
              time. Tokens are stored server-side and are not returned to the browser. A manual synchronization reads
              up to 50 recent activities from the previous 30 days and stores the activity ID, name, type, start time,
              processing status, and any safe processing error.
            </p>
            <p>
              For supported walking and running activity types, Lofoten Peaks temporarily reads the activity&apos;s GPS
              coordinate stream to compare the route with published summit locations and their configured check-in
              radii. The full route stream is not saved in the database. A match creates a private suggestion containing
              the activity, mountain, time, and closest calculated distance. It becomes an approved check-in, and can
              affect points, badges, and leaderboards, only after you explicitly confirm it.
            </p>

            <h3>Comments and hike recommendations</h3>
            <p>
              Comments contain your user ID, mountain/trail reference, comment text, moderation status, and timestamps.
              Hike recommendations contain your user ID, title, notes, difficulty, review status, and timestamps. New
              comments are currently approved and visible immediately. Hike recommendations are submitted as pending
              for review. A signed-in user can report a comment and can submit a route correction containing a category,
              affected section, description, optional source URL, observed date, status, and timestamps. Reports,
              correction decisions, and administrator moderation actions are also recorded.
            </p>

            <h3>Community discussions, replies, and helpful selections</h3>
            <p>
              Public Community contributions contain a title and body for discussions, reply text, category, optional
              related hike, author profile reference, publication or moderation status, and timestamps. Helpful
              selections store the account and the discussion or reply selected, and are used to show an aggregate
              helpful count. Content reports store the reason, optional explanation, a restricted snapshot of the
              reported content, status, and moderation decision. Reporter identities and private moderator notes are not
              public.
            </p>

            <h3>GPX files, route data, and guide media</h3>
            <p>
              The current public account interface does not let users upload GPX files or photos. Authorised
              administrators can upload GPX route files and mountain images for guide content. GPX files are parsed in
              the administrator&apos;s browser into route coordinates and stored in a private Supabase bucket; the
              resulting route geometry can be published on the guide map. Image files, credits, alt text, licences, and
              source links are stored for public guide content.
            </p>

            <h3>Technical and usage information</h3>
            <p>
              The hosting provider and external services may receive IP address, request date/time, requested URL,
              referrer, browser/device type, operating system, and diagnostic or security information when your browser
              connects to them. If you consent to Google Analytics, Google may also process page views, sessions,
              approximate location, browser/device information, and enabled measurement events.
            </p>

            <h3>Data not collected through current website features</h3>
            <p>
              The audited frontend contains no contact form, newsletter signup, advertising, affiliate tracking,
              payment, booking, commerce, user photo upload, or direct user GPX upload.
            </p>
          </Section>

          <Section id="purposes">
            <h2>4. How and why data is used</h2>
            <TableWrap>
              <PolicyTable>
                <thead>
                  <tr>
                    <th>Purpose</th>
                    <th>Data</th>
                    <th>GDPR legal basis</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td data-label="Purpose">Create and operate an account and session</td>
                    <td data-label="Data">
                      Email, password handled by Supabase, user ID, tokens, profile and session data
                    </td>
                    <td data-label="GDPR legal basis">
                      Article 6(1)(b), performance of the service agreement requested when you create and use an
                      account.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Purpose">Provide verified summit check-ins and award points</td>
                    <td data-label="Data">
                      Current coordinates, mountain/trail, timestamp, distance, points, and any historical note
                    </td>
                    <td data-label="GDPR legal basis">
                      Article 6(1)(b), to provide the location-verified check-in feature. Retaining validation evidence
                      may also rely on Article 6(1)(f): the legitimate interest in protecting leaderboard integrity and
                      preventing false check-ins. This interest must be balanced against location privacy.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Purpose">Synchronize optional Strava activities and suggest summit check-ins</td>
                    <td data-label="Data">
                      Strava athlete details, OAuth tokens and scopes, recent activity metadata, temporary route
                      coordinates, route-to-summit matches, and suggestion decisions
                    </td>
                    <td data-label="GDPR legal basis">
                      Article 6(1)(b), to provide the optional synchronization feature you request by connecting and
                      manually synchronizing Strava. You can stop this processing through Disconnect Strava at any
                      time. Confirmed check-ins remain part of your Lofoten Peaks hiking history until you remove the
                      check-in or account.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Purpose">Publish community features</td>
                    <td data-label="Data">
                      Display name, avatar where used, legacy username where retained, approved comments, public
                      Community discussions and replies, aggregate helpful counts, leaderboard totals, and private
                      account badge progress
                    </td>
                    <td data-label="GDPR legal basis">
                      Article 6(1)(b), because public contribution and leaderboard functions are part of the account
                      service the user requests.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Purpose">Receive and review hike recommendations</td>
                    <td data-label="Data">Title, notes, difficulty, user ID, status, and timestamps</td>
                    <td data-label="GDPR legal basis">
                      Article 6(1)(b), to provide the contribution workflow requested by the user.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Purpose">Record Terms acceptance</td>
                    <td data-label="Data">User ID, document type and version, server timestamp, and source</td>
                    <td data-label="GDPR legal basis">
                      Article 6(1)(b), to administer the account agreement, and Article 6(1)(f): the legitimate interest
                      in demonstrating which service terms applied to account contributions.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Purpose">Review reports, corrections, and community content</td>
                    <td data-label="Data">
                      Submitted content, report or correction details, user references, status, decisions, notes, and
                      timestamps
                    </td>
                    <td data-label="GDPR legal basis">
                      Article 6(1)(b), to provide the requested reporting and contribution workflows, and Article
                      6(1)(f): the legitimate interest in addressing abuse, unlawful content, and potentially dangerous
                      route information.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Purpose">Deliver maps, weather, and the public guide</td>
                    <td data-label="Data">
                      Technical request data; guide/summit coordinates sent to map and weather services
                    </td>
                    <td data-label="GDPR legal basis">
                      Article 6(1)(f): the legitimate interest in providing useful route, map, and weather information.
                      The weather request uses the hike finish point, not the visitor&apos;s current GPS location.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Purpose">Measure site use with Google Analytics</td>
                    <td data-label="Data">
                      Online identifiers, page/session events, approximate location, and device/browser information
                    </td>
                    <td data-label="GDPR legal basis">
                      Article 6(1)(a), consent. Analytics must not load before consent and can be disabled at any time.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Purpose">Protect and troubleshoot the service</td>
                    <td data-label="Data">IP address, request logs, authentication and diagnostic information</td>
                    <td data-label="GDPR legal basis">
                      Article 6(1)(f): the legitimate interest in service reliability, abuse prevention, and
                      information security.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Purpose">Respond to privacy requests and legal duties</td>
                    <td data-label="Data">
                      Identity verification, correspondence, request history, and necessary account data
                    </td>
                    <td data-label="GDPR legal basis">
                      Article 6(1)(c), compliance with legal obligations under data-protection law.
                    </td>
                  </tr>
                </tbody>
              </PolicyTable>
            </TableWrap>
            <p>
              Lofoten Peaks does not use account, location, check-in, or contribution data for advertising in the
              current implementation. The website does not make decisions that produce legal or similarly significant
              effects using solely automated processing.
            </p>
          </Section>

          <Section id="public-information">
            <h2>5. Public information</h2>
            <p>The following information is intended to be public or visible to other visitors:</p>
            <ul>
              <li>Display name and, where used, avatar on comments and the leaderboard.</li>
              <li>
                The current public profile API can expose the profile ID, display name, legacy username where retained,
                avatar URL, biography, total points, and profile timestamps, even where the website interface shows only
                part of that profile.
              </li>
              <li>Leaderboard points, number of check-ins, completed mountains, and latest check-in time.</li>
              <li>
                Approved check-in summaries can include a user reference, mountain/trail reference, check-in date,
                points, status, and any note submitted before the note option was removed. Precise submitted
                coordinates, reported accuracy, and calculated summit distance are stored only in the separate
                verification table and are not fields in public check-in rows.
              </li>
              <li>
                Approved comments, their timestamp, and the commenter&apos;s display name/avatar. The underlying public
                comment row also contains its user and guide references.
              </li>
              <li>
                Published Community discussions and replies, including their title or text, category, related hike,
                timestamps, aggregate reply/helpful counts, and the author&apos;s display name and avatar. Community pages
                do not display email addresses or precise check-in coordinates.
              </li>
              <li>
                Approved hike recommendations may be readable through the public data API, although the current public
                interface does not list them.
              </li>
            </ul>
            <p>
              Email addresses and passwords are not displayed on the website. Pending hike recommendations are visible
              to their author and authorised administrators rather than the public. Comment reports and route
              corrections are visible to the person who submitted them and authorised administrators, not to general
              visitors. Community and comment reports, reporter identities, content snapshots, internal moderation
              notes, and action records are restricted to the reporter where applicable and authorised administrators;
              they are not included in public Community responses. Badge progress and earned
              badges are shown only to the signed-in account owner under the current interface and database policy.
              Strava athlete details, imported activity records, tokens, and pending or dismissed match suggestions are
              private to the account owner and authorised server processes. A suggestion contributes only the ordinary
              public check-in summary after the owner confirms it.
            </p>
            <Notice>
              <ShieldCheck size={22} aria-hidden="true" />
              <div>
                <strong>Location data is kept out of public check-in responses</strong>
                <p>
                  Precise verification evidence is structurally separated from public activity records. Anonymous
                  visitors cannot access the verification table. A signed-in user can access only their own verification
                  records, while authorised administrators can access them when needed for integrity, support, or legal
                  requests. Approved activity summary fields remain readable for community and leaderboard features.
                </p>
              </div>
            </Notice>
          </Section>

          <Section id="location-gpx">
            <h2>6. Location and GPX data</h2>
            <h3>Summit location</h3>
            <p>
              Location access is optional and begins only after you press “Use my location” and grant browser
              permission. The coordinates are used to check whether you are within the administrator-defined distance
              of the summit. If you do not provide location, you can still browse the guide, but cannot complete a
              verified summit check-in.
            </p>
            <p>
              Precise location can reveal where you were at a particular time. The backend stores the submitted
              coordinate, reported accuracy, and calculated distance as private validation evidence. These values are
              separated from the public activity row and are not shown on profiles, leaderboards, or comments. You can
              request deletion of an individual check-in by contacting{' '}
              <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>; its linked verification evidence is
              deleted with it. Authorised administrators may access verification evidence where necessary for
              integrity, support, or a legal request.
            </p>

            <h3>GPX and route information</h3>
            <p>
              A GPX file can reveal exact movements, dates/times, starting points, a home location, accommodation, and
              frequently visited places. Review and, where appropriate, trim or anonymise files before uploading them.
              Do not upload another person&apos;s route or location information unless you have a lawful basis or their
              permission.
            </p>
            <p>
              At present, GPX upload is available only to administrators for guide routes. Original files are stored in
              the private <code>trail-gpx</code> Supabase bucket and can be removed from the admin guide editor. Parsed
              route geometry is published with a published guide and is therefore public. There is no user GPX upload
              feature or self-service user GPX deletion function in the current account interface.
            </p>

            <h3>Strava activity routes</h3>
            <p>
              A connected Strava activity can contain the same sensitive movement information as a GPX file, including
              precise movements, starting points, a home location, accommodation, and frequently visited places. Only
              synchronize an account and activities you are entitled to use. Do not connect or synchronize another
              person&apos;s activity data without a lawful basis or their permission.
            </p>
            <p>
              The route coordinates are held in memory only while the server compares them with summit locations. The
              full Strava route is not stored by Lofoten Peaks or published. Activity metadata and private match
              suggestions remain until you disconnect Strava or delete the account. Disconnecting removes tokens,
              imported activity records, and suggestions. A summit check-in you explicitly confirmed remains as part of
              your hiking history, but its Strava identifiers and closest-distance evidence are removed. You can remove
              that check-in separately by contacting{' '}
              <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>.
            </p>
          </Section>

          <Section id="cookies">
            <h2>7. Cookies and similar technologies</h2>
            <p>
              Norwegian Electronic Communications Act section 3-15 requires valid prior consent for non-essential
              cookies and similar technologies. Consent must be freely given, specific, informed, unambiguous, and as
              easy to withdraw as to give. Continued browsing is not treated as consent.
            </p>
            <p>
              Lofoten Peaks uses necessary local storage for account sessions and consent preferences. Google Analytics
              is optional and must remain blocked until you choose to allow analytics. Optional choices are off by
              default.
            </p>

            <TableWrap>
              <PolicyTable>
                <thead>
                  <tr>
                    <th>Name / technology</th>
                    <th>Provider and purpose</th>
                    <th>Category</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td data-label="Name / technology">
                      <code>sb-&lt;project-ref&gt;-auth-token</code> (name may vary)
                    </td>
                    <td data-label="Provider and purpose">
                      Supabase Auth local storage used to keep a signed-in session and refresh authentication tokens.
                    </td>
                    <td data-label="Category">Strictly necessary for signed-in features</td>
                    <td data-label="Duration">
                      Until sign-out, token/session invalidation, or browser storage is cleared.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Name / technology">
                      <code>{COOKIE_CONSENT_STORAGE_KEY}</code>
                    </td>
                    <td data-label="Provider and purpose">
                      Lofoten Peaks local storage recording analytics choice, policy version, and choice time.
                    </td>
                    <td data-label="Category">Necessary preference/consent record</td>
                    <td data-label="Duration">
                      Until changed, browser storage is cleared, or the consent version is replaced.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Name / technology">
                      <code>_ga</code>
                    </td>
                    <td data-label="Provider and purpose">
                      Google Analytics identifier used to distinguish visitors after analytics consent.
                    </td>
                    <td data-label="Category">Optional analytics</td>
                    <td data-label="Duration">
                      Google&apos;s default is up to 2 years, subject to browser limits and Analytics settings.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Name / technology">
                      <code>_ga_X0J3SHQZHV</code>
                    </td>
                    <td data-label="Provider and purpose">
                      Google Analytics session-state cookie for measurement ID <code>{GOOGLE_ANALYTICS_ID}</code>.
                    </td>
                    <td data-label="Category">Optional analytics</td>
                    <td data-label="Duration">
                      Google&apos;s default is up to 2 years, subject to browser limits and Analytics settings.
                    </td>
                  </tr>
                </tbody>
              </PolicyTable>
            </TableWrap>

            <p>
              Use “Cookie settings” in the footer to change or withdraw consent. Withdrawing analytics consent disables
              further Analytics collection in the page and attempts to remove Analytics cookies set on
              lofotenpeaks.no. You can also clear cookies and local storage in your browser.
            </p>
            <p>
              OpenStreetMap and Open-Meteo are requested directly to provide maps and weather, but the audited website
              code does not use them to place optional cookies or browser storage. Their servers may still receive
              technical request logs as described below.
            </p>
          </Section>

          <Section id="providers">
            <h2>8. Third-party service providers</h2>
            <TableWrap>
              <PolicyTable>
                <thead>
                  <tr>
                    <th>Provider</th>
                    <th>Service and data it may receive</th>
                    <th>Reason and location note</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td data-label="Provider">
                      <ExternalProviderLink href="https://www.uniweb.no/">Uniweb</ExternalProviderLink>
                    </td>
                    <td data-label="Service and data">
                      Frontend hosting; may receive IP address, request headers, requested URLs, and server logs.
                    </td>
                    <td data-label="Reason and location">
                      Needed to deliver and secure the website. Contracting entity, server location, log retention, and
                      data-processing terms require owner verification.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Provider">
                      <ExternalProviderLink href="https://supabase.com/privacy">Supabase</ExternalProviderLink>
                    </td>
                    <td data-label="Service and data">
                      Authentication, PostgreSQL database, API, and file storage. Receives account, profile, check-in,
                      location, comment, recommendation, admin content, and technical data.
                    </td>
                    <td data-label="Reason and location">
                      Needed for account and community features. The selected project region and current DPA,
                      subprocessors, support access, backups, and transfer safeguards require owner verification.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Provider">
                      <ExternalProviderLink href="https://www.strava.com/legal/privacy">Strava</ExternalProviderLink>
                    </td>
                    <td data-label="Service and data">
                      Optional activity synchronization. When connected, Strava receives OAuth and API requests and
                      provides athlete details, authorization tokens, recent activity metadata, and temporary GPS route
                      streams to the Lofoten Peaks server.
                    </td>
                    <td data-label="Reason and location">
                      Used only when the account owner connects and manually synchronizes Strava. Strava may process
                      data outside Norway or the EEA. The applicable Strava contracting entity, data locations, and
                      transfer safeguards must be verified against the production developer agreement and current
                      privacy terms.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Provider">
                      <ExternalProviderLink href="https://policies.google.com/privacy">
                        Google Analytics
                      </ExternalProviderLink>
                    </td>
                    <td data-label="Service and data">
                      Optional audience measurement; may receive online identifiers, page/session events, approximate
                      location, IP-derived information, and browser/device data.
                    </td>
                    <td data-label="Reason and location">
                      Used only after consent. Google may process data globally. Analytics property retention, enhanced
                      measurement, account linking, data sharing, and the operator&apos;s applicable transfer safeguard
                      require verification.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Provider">
                      <ExternalProviderLink href="https://osmfoundation.org/wiki/Privacy_Policy">
                        OpenStreetMap Foundation and its tile delivery providers
                      </ExternalProviderLink>
                    </td>
                    <td data-label="Service and data">
                      Map tiles; may receive IP address, browser/device type, operating system, referrer, request time,
                      and requested map tiles.
                    </td>
                    <td data-label="Reason and location">
                      Needed to show route maps. OSMF is based in the United Kingdom and uses distributed delivery
                      infrastructure, including Fastly. Current locations and safeguards should be verified.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Provider">
                      <ExternalProviderLink href="https://open-meteo.com/en/terms">Open-Meteo</ExternalProviderLink>
                    </td>
                    <td data-label="Service and data">
                      Weather API; receives IP address, request URL, and the mountain/trail finish coordinates used for
                      the forecast. It does not receive the visitor&apos;s check-in GPS coordinates from this feature.
                    </td>
                    <td data-label="Reason and location">
                      Needed to show weather. Open-Meteo states that troubleshooting logs may be kept for 90 days and
                      operates from Switzerland.
                    </td>
                  </tr>
                </tbody>
              </PolicyTable>
            </TableWrap>
            <p>
              Published guides may contain external image-credit links, including links to Unsplash. The linked provider
              receives data only if you choose to follow an external credit link.
            </p>
          </Section>

          <Section id="transfers">
            <h2>9. International data transfers</h2>
            <p>
              Some providers may process or permit remote access to personal data outside Norway or the European
              Economic Area. The repository alone cannot establish the production project region, contractual entity,
              support-access locations, subprocessors, or the controller&apos;s signed data-processing agreements.
            </p>
            <p>
              Before publication, the controller must verify and document each relevant transfer. Depending on the
              destination and provider, an appropriate safeguard may be an adequacy decision, the EU–US Data Privacy
              Framework for an eligible certified recipient, the European Commission&apos;s Standard Contractual
              Clauses, and any necessary additional safeguards and transfer assessment. No safeguard is asserted here
              until the owner verifies the production contracts and settings. This verification now also includes the
              Strava developer account, contracting entity, and API data-processing terms.
            </p>
          </Section>

          <Section id="retention">
            <h2>10. Data retention</h2>
            <p>
              The current application and SQL files do not implement automated retention jobs for user records. Until
              the owner sets and applies a retention schedule, the following criteria describe current behavior:
            </p>
            <TableWrap>
              <PolicyTable>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Current retention rule or required verification</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td data-label="Data">Account and profile</td>
                    <td data-label="Current retention rule">
                      Kept while the account exists and deleted through the account deletion workflow, subject to the
                      limited exceptions below. Supabase Auth log retention must be verified.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Data">Check-ins and location</td>
                    <td data-label="Current retention rule">
                      No automatic expiry. A check-in and its linked private verification evidence are kept until you
                      request deletion of that check-in or delete the account. The continued need for exact validation
                      evidence should be reviewed periodically.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Data">Strava connection, activities, and suggestions</td>
                    <td data-label="Current retention rule">
                      Connection tokens, athlete details, imported activity metadata, and suggestions are kept until
                      you disconnect Strava or delete the account. Dismissed suggestions are retained during the
                      connection so the same activity does not repeatedly reappear. Full GPS streams are processed
                      temporarily and are not stored. Disconnecting preserves confirmed Lofoten Peaks check-ins but
                      removes their Strava identifiers and Strava-derived distance evidence.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Data">Badge progress and awards</td>
                    <td data-label="Current retention rule">
                      Recalculated from approved activity whenever relevant records change. An award is removed if its
                      approved source activity no longer meets the threshold. Remaining badge records are deleted with
                      the account.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Data">Comments and hike recommendations</td>
                    <td data-label="Current retention rule">
                      No automatic expiry. You can remove your own comment or recommendation from the account page.
                      Removed content can be retained in a restricted moderation snapshot where needed to document an
                      abuse decision, legal claim, or compliance action. Account deletion removes the active author data.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Data">Community discussions, replies, and helpful selections</td>
                    <td data-label="Current retention rule">
                      No automatic expiry. Authors can edit or delete their own discussions and replies. Deletion removes
                      the author reference and replaces the text with a neutral placeholder where needed to preserve a
                      discussion containing other users&apos; replies. Helpful selections are deleted with the selecting
                      account or related content. Restricted moderation snapshots may remain under the criteria below.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Data">Reports, route corrections, and moderation records</td>
                    <td data-label="Current retention rule">
                      Kept while open and afterwards where reasonably needed to document the decision, prevent repeat
                      abuse, handle a safety concern, or establish or defend legal claims. The repository does not yet
                      define a fixed deletion schedule; the operator must set and apply one.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Data">Terms and policy acceptance records</td>
                    <td data-label="Current retention rule">
                      Kept with the account to document the accepted document version. The record is deleted when the
                      Auth account is deleted, subject to any lawful need to retain limited evidence of the agreement.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Data">Admin GPX files and route geometry</td>
                    <td data-label="Current retention rule">
                      Kept until an administrator removes/replaces the route or deletes its guide.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Data">Consent record</td>
                    <td data-label="Current retention rule">
                      Kept in local storage until changed, cleared, or replaced by a new consent version.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Data">Google Analytics events</td>
                    <td data-label="Current retention rule">
                      The production Analytics property retention setting is not visible in the repository and must be
                      verified. Analytics cookies use the durations listed above.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Data">Hosting, security, and API logs</td>
                    <td data-label="Current retention rule">
                      Uniweb and Supabase log periods require verification. Open-Meteo states up to 90 days for
                      troubleshooting logs.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Data">Backups</td>
                    <td data-label="Current retention rule">
                      Supabase and Uniweb backup schedules, retention periods, deletion behavior, and restoration
                      procedures require verification.
                    </td>
                  </tr>
                </tbody>
              </PolicyTable>
            </TableWrap>
          </Section>

          <Section id="deletion">
            <h2>11. Account deletion and removing contributions</h2>
            <p>
              The account page lets you remove your own comments and withdraw your hike recommendations. Community pages
              let you edit or delete your own discussions and replies. Deleted Community content is anonymised and may
              retain neutral placeholder text where this is needed to preserve replies from other users. Contact{' '}
              <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a> to request deletion of an individual
              check-in. Pending or rejected recommendations are deleted; an already published recommendation is removed
              from public view and recorded as author-removed for moderation accountability.
            </p>
            <p>
              You can delete the account from the separate danger zone on the account page. For security, you must type
              DELETE and have signed in within the previous 15 minutes. If the session is older, sign out and sign in
              again before retrying. If Strava is connected, the account workflow first attempts to revoke the Strava
              authorization and removes stored Strava tokens, activities, and suggestions. Deleting the Supabase Auth
              user then cascades to the profile, check-ins and private verification evidence, comments, hike
              recommendations, helpful selections, and legal-acceptance rows. Community discussions and replies are
              anonymised before account deletion so other users&apos; reply structure is not silently destroyed. The user
              reference on a route correction, content report, or moderation action is removed, while a limited record
              or content snapshot may remain where reasonably necessary for safety, abuse prevention, legal claims, or
              compliance.
            </p>
            <p>
              If self-service deletion fails or you need help exercising a right, contact{' '}
              <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>. Additional verification may be
              requested to protect the account. Data may remain temporarily in provider backups until those backups
              expire or are overwritten.
            </p>
            <p>
              Administrators can remove an admin-uploaded GPX guide route and gallery images through the admin editor.
              Public users currently have no GPX upload feature.
            </p>
          </Section>

          <Section id="security">
            <h2>12. Data security</h2>
            <p>
              The application uses Supabase authentication, row-level database policies, role-restricted admin
              functions, structural separation of precise check-in evidence, versioned server-side Terms records, a
              private storage bucket for admin GPX files, file-size/type controls for guide images, and HTTPS-capable
              hosting. Authentication tokens are stored by Supabase in browser local storage so signed-in sessions can
              persist. Strava access and refresh tokens are restricted to server-side functions and are not exposed by
              browser-readable database policies or API responses. OAuth requests use short-lived, single-use state
              values to protect the callback flow.
            </p>
            <p>
              Access rules, provider accounts, deployment credentials, and software dependencies should be reviewed and
              updated regularly. No internet transmission or storage system can be guaranteed completely secure, and
              this policy does not claim a certification that has not been independently verified.
            </p>
          </Section>

          <Section id="rights">
            <h2>13. Your GDPR rights</h2>
            <p>Depending on the circumstances and applicable exceptions, you may have the right to:</p>
            <ul>
              <li>access personal data held about you and receive a copy;</li>
              <li>correct inaccurate or incomplete data;</li>
              <li>request erasure of personal data;</li>
              <li>request restriction of processing;</li>
              <li>
                receive data you provided in a structured, commonly used, machine-readable format and ask for
                portability where the legal conditions apply;
              </li>
              <li>
                object to processing based on legitimate interests, including the interests described in section 4;
              </li>
              <li>withdraw consent at any time without affecting processing that was lawful before withdrawal; and</li>
              <li>
                not be subject to a decision based solely on automated processing that has legal or similarly
                significant effects, where Article 22 applies.
              </li>
            </ul>
            <p>
              Use “Cookie settings” to withdraw Analytics consent. For other rights, contact{' '}
              <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>. The controller may need to verify
              your identity and will respond within the time required by law.
            </p>
          </Section>

          <Section id="complaints">
            <h2>14. Complaints</h2>
            <p>
              Please contact the controller first so the concern can be investigated. You also have the right to lodge
              a complaint with the Norwegian Data Protection Authority, Datatilsynet.
            </p>
            <p>
              <ExternalProviderLink href="https://www.datatilsynet.no/en/about-us/contact-us/how-to-complain-to-the-norwegian-dpa/">
                How to complain to Datatilsynet
              </ExternalProviderLink>
              <br />
              Datatilsynet, P.O. Box 458 Sentrum, NO-0105 Oslo, Norway
            </p>
          </Section>

          <Section id="children">
            <h2>15. Children</h2>
            <p>
              The public hiking guide is intended for a general audience. The account and community features have not
              been designed specifically for children, and the current registration flow has no age check or parental
              consent process.
            </p>
            <p>
              Norwegian law gives children additional protection, and special rules apply when consent is used as the
              legal basis for an information-society service offered directly to a child. The operator must confirm the
              intended minimum account age, the applicable legal basis, and whether age-assurance or parental
              authorisation is required before promoting accounts to children. A minimum age is not invented in this
              policy because the service decision has not been documented.
            </p>
            <p>
              A parent or guardian who believes a child has provided personal data inappropriately should contact{' '}
              <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>.
            </p>
          </Section>

          <Section id="external-content">
            <h2>16. External links and content</h2>
            <p>
              Route maps use OpenStreetMap tiles and weather panels call Open-Meteo from your browser. Following an
              image-credit, provider-policy, Strava authorization, or other external link takes you to a service that
              controls its own privacy practices. Review that service&apos;s privacy information before providing data.
            </p>
          </Section>

          <Section id="changes">
            <h2>17. Changes to this policy</h2>
            <p>
              This policy may be updated when features, providers, legal requirements, or data practices change. The
              “Last updated” date will be revised. Material changes affecting account users should be communicated
              through a prominent website notice and, where appropriate, by email or a new consent request before the
              change takes effect.
            </p>
            <p>
              The operator should review this policy whenever account behavior, location verification, moderation,
              connected activity services, newsletter, advertising, user uploads, or additional analytics features
              change.
            </p>
          </Section>
        </Article>
      </PolicyLayout>
    </Page>
  );
}

function NorwegianPrivacyPage() {
  return (
    <Page>
      <Seo
        title="Personvernerklæring"
        description="Slik Lofoten Peaks samler inn, bruker, deler og beskytter personopplysninger om kontoer, posisjon, innsjekkinger, bidrag og valgfri analyse."
      />

      <Hero>
        <h1>Personvernerklæring</h1>
        <p>
          Denne erklæringen forklarer hvordan Lofoten Peaks behandler personopplysninger når du bruker turguidene,
          oppretter en konto, sjekker inn på en topp, deltar i Community eller bruker andre kontofunksjoner. Den
          beskriver også de eksterne tjenestene som brukes til drift, innlogging, kart, vær, valgfri
          Strava-synkronisering og valgfri analyse.
        </p>
        <Updated>Sist oppdatert: 10. august 2026</Updated>
      </Hero>

      <PolicyLayout>
        <Contents aria-label="Innhold i personvernerklæringen">
          <h2>Innhold</h2>
          <ol>
            {norwegianTocItems.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`}>{label}</a>
              </li>
            ))}
          </ol>
        </Contents>

        <Article>
          <Section id="controller">
            <h2>1. Hvem er ansvarlig for behandlingen?</h2>
            <p>
              Lofoten Peaks drives av en privatperson i Norge. Den som driver nettstedet bestemmer hvorfor og hvordan
              personopplysninger behandles på lofotenpeaks.no, og er ansvarlig for behandlingen etter EUs
              personvernforordning (GDPR) og personopplysningsloven.
            </p>
            <ControllerDetails>
              <div>
                <dt>Driftsansvarlig</dt>
                <dd>Privatperson</dd>
              </div>
              <div>
                <dt>Nettsted</dt>
                <dd>Lofoten Peaks</dd>
              </div>
              <div>
                <dt>Sted</dt>
                <dd>Norge</dd>
              </div>
              <div>
                <dt>Kontakt om personvern</dt>
                <dd>
                  <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>
                </dd>
              </div>
            </ControllerDetails>
          </Section>

          <Section id="scope">
            <h2>2. Omfang</h2>
            <p>
              Erklæringen gjelder lofotenpeaks.no og funksjonene for konto, turguider, toppinnsjekkinger, toppliste,
              merker, kommentarer, turforslag, Community og valgfri Strava-synkronisering. Eksterne nettsteder du
              velger å åpne via en lenke, har egne personvernregler.
            </p>
            <Summary>
              <p>
                <strong>Kort fortalt:</strong> Du kan lese turguidene uten konto. Kontofunksjonene er valgfrie. Vi ber
                bare om nøyaktig posisjon når du selv velger å bruke posisjonen din ved en toppinnsjekking. Strava er
                valgfritt, og treff fra en importert aktivitet blir ikke en innsjekking før du bekrefter det. Google
                Analytics skal være avslått frem til du eventuelt samtykker.
              </p>
            </Summary>
          </Section>

          <Section id="data-collected">
            <h2>3. Personopplysninger vi behandler</h2>

            <h3>Konto og innlogging</h3>
            <p>
              Ved registrering eller innlogging behandles e-postadresse, bruker-ID, autentiseringstokener,
              opprettelsestidspunkt, status for e-postbekreftelse og øktinformasjon. Supabase Auth håndterer passord og
              autentisering; Lofoten Peaks mottar ikke passordet ditt i klartekst. Løsningen bruker i dag e-post og
              passord, uten sosial innlogging. Nettstedet har foreløpig ingen egen selvbetjent funksjon for glemt
              passord.
            </p>
            <p>
              Vi registrerer dokumentversjon og tidspunkt på serveren når du godtar bruksvilkårene og bekrefter at
              du har lest personvernerklæringen. Gjeldende vilkår må godtas før enkelte bidragsfunksjoner kan brukes.
            </p>

            <h3>Profil</h3>
            <p>
              Profilen kan inneholde visningsnavn, avataradresse, kort biografi, poengsum, bruker-ID og tidsstempler.
              Eldre profiler kan fortsatt ha et tidligere brukernavn, selv om nettstedet ikke lenger ber brukere lage
              eller redigere dette. Profilen viser også fremdrift for merker beregnet fra godkjente innsjekkinger,
              kommentarer og turforslag. Opptjente merker lagres med merke-ID, opptjeningstidspunkt og om
              engangsvarselet er vist.
            </p>

            <h3>Toppinnsjekking og posisjon</h3>
            <p>
              Når du velger å sjekke inn, ber nettleseren om breddegrad og lengdegrad. Nettleserens oppgitte
              nøyaktighet sendes sammen med koordinatene til Supabase. Serveren sammenligner posisjonen med registrert
              toppunkt og tillatt radius. Nøyaktige koordinater, beregnet avstand og oppgitt nøyaktighet lagres i en
              separat, privat verifikasjonspost. Den offentlige innsjekkingen inneholder bruker-, fjell- og
              turreferanse, tidspunkt, dato, poeng og status, men ikke nøyaktige koordinater eller toppavstand.
            </p>

            <h3>Valgfri Strava-tilkobling</h3>
            <p>
              Hvis du kobler til Strava, lagres Strava-utover-ID, navn, godkjente tilganger, tilgangs- og
              oppdateringstokener, tokenets utløpstid, tilkoblingstid og siste synkronisering. Tokenene er bare
              tilgjengelige på serversiden. En manuell synkronisering leser opptil 50 aktiviteter fra de siste 30
              dagene og lagrer aktivitetens ID, navn, type, starttid og behandlingsstatus.
            </p>
            <p>
              For støttede gang- og løpeaktiviteter leses GPS-sporet midlertidig for å sammenligne ruten med
              publiserte topper og innsjekkingsradier. Hele sporet lagres ikke. Et treff oppretter et privat forslag som
              bare blir en godkjent innsjekking, og kan påvirke poeng, merker og toppliste, etter at du bekrefter det.
            </p>

            <h3>Kommentarer, turforslag og Community</h3>
            <p>
              Kommentarer lagres med bruker- og guidereferanse, tekst, modereringsstatus og tidsstempler. Turforslag
              inneholder bruker-ID, tittel, notater, vanskelighetsgrad, vurderingsstatus og tidsstempler. Kommentarer er
              synlige med en gang, mens turforslag sendes til vurdering. Ruterapporter kan inneholde kategori, berørt
              del, beskrivelse, valgfri kilde, observasjonsdato og saksstatus.
            </p>
            <p>
              Offentlige Community-bidrag inneholder diskusjonstittel og -tekst, svar, kategori, eventuell tilknyttet
              tur, forfatterreferanse, modereringsstatus og tidsstempler. Nyttig-markeringer lagrer hvem som har markert
              en diskusjon eller et svar. Innholdsrapporter kan inneholde grunn, valgfri forklaring og et begrenset
              øyeblikksbilde av innholdet. Identiteten til den som rapporterer og private moderatornotater er ikke
              offentlige.
            </p>

            <h3>GPX-filer og guidebilder</h3>
            <p>
              Vanlige brukere kan ikke laste opp GPX-filer eller bilder i dagens løsning. Administratorer kan laste opp
              GPX-ruter og guidebilder. GPX-filen tolkes i administratorens nettleser, originalfilen lagres i et privat
              Supabase-lager, og publisert rutegeometri kan vises på kartet. Bildefiler, kreditering, alternativ tekst,
              lisens og kildelenke lagres sammen med guideinnholdet.
            </p>

            <h3>Tekniske data og bruksdata</h3>
            <p>
              Hosting- og tjenesteleverandører kan motta IP-adresse, tidspunkt, forespurt nettadresse, henviser,
              nettleser- og enhetstype, operativsystem og diagnostikk- eller sikkerhetsdata. Hvis du samtykker til Google
              Analytics, kan Google også behandle sidevisninger, økter, omtrentlig sted og nettleser-/enhetsdata.
            </p>
            <p>
              Den gjennomgåatte løsningen har ingen kontaktskjema, nyhetsbrev, annonsering, affiliatsporing, betaling,
              booking, nettbutikk, brukeropplasting av bilder eller direkte brukeropplasting av GPX.
            </p>
          </Section>

          <Section id="purposes">
            <h2>4. Hvordan og hvorfor opplysningene brukes</h2>
            <TableWrap aria-label="Formål og behandlingsgrunnlag">
              <PolicyTable>
                <thead>
                  <tr>
                    <th>Formål</th>
                    <th>Opplysninger</th>
                    <th>Behandlingsgrunnlag</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td data-label="Formål">Opprette og drifte konto og innlogget økt</td>
                    <td data-label="Opplysninger">E-post, Supabase-håndtert passord, bruker-ID, token, profil og økt</td>
                    <td data-label="Behandlingsgrunnlag">GDPR artikkel 6 nr. 1 bokstav b, for å levere kontotjenesten du ber om.</td>
                  </tr>
                  <tr>
                    <td data-label="Formål">Verifisere toppinnsjekkinger og tildele poeng</td>
                    <td data-label="Opplysninger">Posisjon, nøyaktighet, fjell/tur, tidspunkt, avstand, poeng og status</td>
                    <td data-label="Behandlingsgrunnlag">
                      Artikkel 6 nr. 1 bokstav b for innsjekkingstjenesten. Begrenset verifikasjonsbevis kan også bygge
                      på bokstav f: den berettigede interessen i å beskytte topplistens integritet og hindre falske
                      innsjekkinger, veid mot personvernulempen.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Formål">Synkronisere Strava og foreslå innsjekkinger</td>
                    <td data-label="Opplysninger">Strava-konto, token, aktivitetsmetadata, midlertidig GPS-spor og treff</td>
                    <td data-label="Behandlingsgrunnlag">
                      Artikkel 6 nr. 1 bokstav b, for å levere funksjonen du aktivt kobler til og starter. Du kan koble
                      fra Strava når som helst.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Formål">Vise profil-, Community- og topplistefunksjoner</td>
                    <td data-label="Opplysninger">Visningsnavn, avatar, bidrag, nyttig-antall, innsjekkinger, poeng og merker</td>
                    <td data-label="Behandlingsgrunnlag">Artikkel 6 nr. 1 bokstav b, som del av kontofunksjonene brukeren velger å bruke.</td>
                  </tr>
                  <tr>
                    <td data-label="Formål">Behandle turforslag, rapporter og moderering</td>
                    <td data-label="Opplysninger">Innsendt innhold, brukerreferanser, begrunnelser, beslutninger og tidsstempler</td>
                    <td data-label="Behandlingsgrunnlag">
                      Artikkel 6 nr. 1 bokstav b for innsendingsfunksjonen og bokstav f: den berettigede interessen i å
                      håndtere misbruk, ulovlig innhold og potensielt farlig turinformasjon.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Formål">Dokumentere godkjente vilkår</td>
                    <td data-label="Opplysninger">Bruker-ID, dokumenttype, versjon, tidspunkt og kilde</td>
                    <td data-label="Behandlingsgrunnlag">
                      Artikkel 6 nr. 1 bokstav b og bokstav f: den berettigede interessen i å dokumentere avtalen som
                      gjaldt for kontobidrag.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Formål">Levere kart, vær og offentlig turguide</td>
                    <td data-label="Opplysninger">Tekniske forespørselsdata og guidens koordinater</td>
                    <td data-label="Behandlingsgrunnlag">
                      Artikkel 6 nr. 1 bokstav f: den berettigede interessen i å tilby nyttig kart- og værinformasjon.
                      Værforespørselen bruker turens toppunkt, ikke den besøkendes posisjon.
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Formål">Valgfri bruksmåling</td>
                    <td data-label="Opplysninger">Nettidentifikatorer, side-/økthendelser og enhetsinformasjon</td>
                    <td data-label="Behandlingsgrunnlag">Artikkel 6 nr. 1 bokstav a, samtykke. Analyse lastes ikke før samtykke.</td>
                  </tr>
                  <tr>
                    <td data-label="Formål">Sikkerhet, feilsøking og lovpålagte forespørsler</td>
                    <td data-label="Opplysninger">IP, logger, diagnostikk, korrespondanse og nødvendig kontoinformasjon</td>
                    <td data-label="Behandlingsgrunnlag">
                      Artikkel 6 nr. 1 bokstav f for driftssikkerhet og misbruksvern, eller bokstav c når behandlingen
                      er nødvendig for en rettslig forpliktelse.
                    </td>
                  </tr>
                </tbody>
              </PolicyTable>
            </TableWrap>
            <p>
              Konto-, posisjons-, innsjekkings- og bidragsdata brukes ikke til annonsering i dagens løsning. Lofoten
              Peaks tar ikke avgjørelser med rettslig eller tilsvarende betydelig virkning utelukkende ved automatisert
              behandling.
            </p>
          </Section>

          <Section id="public-information">
            <h2>5. Offentlig informasjon</h2>
            <p>Følgende opplysninger er ment å kunne vises offentlig eller til andre besøkende:</p>
            <ul>
              <li>visningsnavn og eventuell avatar på kommentarer, Community-bidrag og topplisten;</li>
              <li>offentlige profilfelt som biografi, poeng og profiltidsstempler;</li>
              <li>poeng, antall godkjente innsjekkinger, unike topper og siste innsjekking i topplisten;</li>
              <li>godkjente innsjekkingssammendrag uten nøyaktige koordinater, nøyaktighet eller toppavstand;</li>
              <li>godkjente kommentarer med tidspunkt og forfatterens offentlige profilinformasjon;</li>
              <li>publiserte Community-diskusjoner og svar med kategori, eventuell turtilknytning og samlede antall; og</li>
              <li>godkjente turforslag som gjores tilgjengelige gjennom den offentlige datatjenesten.</li>
            </ul>
            <p>
              E-post og passord er ikke offentlige. Ventende turforslag, rapporter, rutekorrigeringer, identiteten til
              rapportøren, private moderatornotater, posisjonsbevis, Strava-token og private aktivitetstreff er
              tilgangsbegrenset. Merkeprogresjon vises bare til kontoeieren i dagens løsning.
            </p>
            <Notice>
              <ShieldCheck size={22} aria-hidden="true" />
              <div>
                <strong>Nøyaktig posisjon er skilt fra offentlig aktivitet</strong>
                <p>
                  Verifikasjonsdata lagres i en egen tabell som anonyme besøkende ikke har tilgang til. Kontoeieren kan
                  bare lese egne poster, mens autoriserte administratorer kan få tilgang ved behov for integritet,
                  brukerstøtte eller rettslige forespørsler.
                </p>
              </div>
            </Notice>
          </Section>

          <Section id="location-gpx">
            <h2>6. Posisjon og GPX-data</h2>
            <h3>Posisjon ved toppen</h3>
            <p>
              Posisjonstilgang er valgfri og starter bare etter at du trykker «Bruk posisjonen min» og gir nettleseren
              tillatelse. Opplysningene brukes til å kontrollere at du er innenfor administratorens radius rundt
              toppen. Uten posisjon kan du fortsatt lese guidene, men ikke fullføre en verifisert innsjekking.
            </p>
            <p>
              Nøyaktig posisjon kan vise hvor du var på et bestemt tidspunkt. Koordinat, nøyaktighet og beregnet
              avstand lagres privat og vises ikke på profil, toppliste eller kommentarer. Be om sletting av en enkelt
              innsjekking via <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>; tilhørende
              verifikasjonsdata slettes sammen med innsjekkingen.
            </p>

            <h3>GPX og rutedata</h3>
            <p>
              En GPX-fil kan avsløre nøyaktige bevegelser, tidspunkt, startsted, hjemsted, overnattingssted og steder
              som besøkes ofte. Filer bør gjennomgåas og eventuelt beskjæres eller anonymiseres før opplasting. Ikke
              last opp en annens rute- eller posisjonsdata uten gyldig grunnlag eller tillatelse.
            </p>
            <p>
              Bare administratorer kan laste opp GPX-filer i dag. Originalen lagres i det private Supabase-lageret
              <code>trail-gpx</code> og kan fjernes i administratorverktøyet. Rutegeometrien for en publisert guide er
              offentlig.
            </p>

            <h3>Strava-ruter</h3>
            <p>
              Strava-aktiviteter kan inneholde samme følsomme bevegelsesinformasjon. Hele ruten behandles bare
              midlertidig på serveren og lagres eller publiseres ikke. Aktivitetsmetadata og private forslag slettes
              når du kobler fra Strava eller sletter kontoen. En innsjekking du allerede har bekreftet, forblir i
              turhistorikken til den eller kontoen slettes.
            </p>
          </Section>

          <Section id="cookies">
            <h2>7. Informasjonskapsler og lignende teknologi</h2>
            <p>
              Ekomloven § 3-15 krever gyldig forhåndssamtykke for ikke-nødvendige informasjonskapsler og lignende
              teknologi. Samtykke skal være frivillig, spesifikt, informert og utvetydig, og like enkelt å trekke
              tilbake som å gi. Videre bruk av nettstedet regnes ikke som samtykke.
            </p>
            <p>
              Lofoten Peaks bruker nødvendig lokal lagring for innloggede økter og samtykkevalg. Google Analytics er
              valgfritt og skal være blokkert til du tillater analyse. Valgfrie kategorier er av som standard.
            </p>
            <TableWrap aria-label="Informasjonskapsler og lokal lagring">
              <PolicyTable>
                <thead>
                  <tr>
                    <th>Navn / teknologi</th>
                    <th>Leverandør og formål</th>
                    <th>Kategori</th>
                    <th>Varighet</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td data-label="Navn / teknologi"><code>sb-&lt;project-ref&gt;-auth-token</code></td>
                    <td data-label="Leverandør og formål">Supabase Auth lagrer økt og oppdateringstoken i nettleseren.</td>
                    <td data-label="Kategori">Strengt nødvendig for innloggede funksjoner</td>
                    <td data-label="Varighet">Til utlogging, ugyldig økt eller sletting av nettleserdata.</td>
                  </tr>
                  <tr>
                    <td data-label="Navn / teknologi"><code>{COOKIE_CONSENT_STORAGE_KEY}</code></td>
                    <td data-label="Leverandør og formål">Lofoten Peaks lagrer analysevalg, versjon og valgtidspunkt lokalt.</td>
                    <td data-label="Kategori">Nødvendig preferanse- og samtykkepost</td>
                    <td data-label="Varighet">Til valget endres, lagringen slettes eller samtykkeversjonen erstattes.</td>
                  </tr>
                  <tr>
                    <td data-label="Navn / teknologi"><code>_ga</code></td>
                    <td data-label="Leverandør og formål">Google Analytics-identifikator etter samtykke.</td>
                    <td data-label="Kategori">Valgfri analyse</td>
                    <td data-label="Varighet">Vanligvis opptil 2 år, avhengig av nettleser og Analytics-innstillinger.</td>
                  </tr>
                  <tr>
                    <td data-label="Navn / teknologi"><code>_ga_X0J3SHQZHV</code></td>
                    <td data-label="Leverandør og formål">Google Analytics-økt for <code>{GOOGLE_ANALYTICS_ID}</code>.</td>
                    <td data-label="Kategori">Valgfri analyse</td>
                    <td data-label="Varighet">Vanligvis opptil 2 år, avhengig av nettleser og Analytics-innstillinger.</td>
                  </tr>
                </tbody>
              </PolicyTable>
            </TableWrap>
            <p>
              Bruk «Innstillinger for informasjonskapsler» i bunnteksten for å endre eller trekke tilbake samtykke.
              Tilbaketrekking stanser videre innsamling og forsøker å fjerne analyseinformasjonskapsler fra domenet.
              OpenStreetMap og Open-Meteo brukes til kart og vær, men den gjennomgåtte koden bruker dem ikke til å
              plassere valgfrie informasjonskapsler eller lokal lagring.
            </p>
          </Section>

          <Section id="providers">
            <h2>8. Eksterne tjenesteleverandører</h2>
            <TableWrap aria-label="Eksterne tjenesteleverandører">
              <PolicyTable>
                <thead>
                  <tr>
                    <th>Leverandør</th>
                    <th>Tjeneste og opplysninger</th>
                    <th>Formål og sted</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td data-label="Leverandør"><ExternalProviderLink href="https://www.uniweb.no/">Uniweb</ExternalProviderLink></td>
                    <td data-label="Tjeneste og opplysninger">Hosting; kan motta IP, forespørselshoder, nettadresser og serverlogger.</td>
                    <td data-label="Formål og sted">Leverer og sikrer nettstedet. Avtale, serversted, logger og databehandlervilkår må bekreftes av eieren.</td>
                  </tr>
                  <tr>
                    <td data-label="Leverandør"><ExternalProviderLink href="https://supabase.com/privacy">Supabase</ExternalProviderLink></td>
                    <td data-label="Tjeneste og opplysninger">Autentisering, database, API og fillagring; mottar konto-, profil-, aktivitet-, posisjons- og bidragsdata.</td>
                    <td data-label="Formål og sted">Nødvendig for konto og fellesskap. Produksjonsregion, DPA, underleverandører, støtteaksess og overføringsgrunnlag må bekreftes.</td>
                  </tr>
                  <tr>
                    <td data-label="Leverandør"><ExternalProviderLink href="https://www.strava.com/legal/privacy">Strava</ExternalProviderLink></td>
                    <td data-label="Tjeneste og opplysninger">Valgfri aktivitetssynkronisering med konto-, token-, aktivitets- og midlertidige GPS-data.</td>
                    <td data-label="Formål og sted">Brukes bare etter aktiv tilkobling. Strava kan behandle data utenfor Norge/EØS; avtale, sted og garantier må bekreftes.</td>
                  </tr>
                  <tr>
                    <td data-label="Leverandør"><ExternalProviderLink href="https://policies.google.com/privacy">Google Analytics</ExternalProviderLink></td>
                    <td data-label="Tjeneste og opplysninger">Valgfri analyse med nettidentifikatorer, sidehendelser, omtrentlig sted og enhetsdata.</td>
                    <td data-label="Formål og sted">Brukes bare etter samtykke. Google kan behandle data globalt; innstillinger og overføringsgrunnlag må bekreftes.</td>
                  </tr>
                  <tr>
                    <td data-label="Leverandør"><ExternalProviderLink href="https://osmfoundation.org/wiki/Privacy_Policy">OpenStreetMap Foundation og flisleverandører</ExternalProviderLink></td>
                    <td data-label="Tjeneste og opplysninger">Kartfliser; kan motta IP, enhet, henviser, tidspunkt og forespurte kartfliser.</td>
                    <td data-label="Formål og sted">Viser rutekart. OSMF er basert i Storbritannia og bruker distribuert leveringsinfrastruktur.</td>
                  </tr>
                  <tr>
                    <td data-label="Leverandør"><ExternalProviderLink href="https://open-meteo.com/en/terms">Open-Meteo</ExternalProviderLink></td>
                    <td data-label="Tjeneste og opplysninger">Vær-API; mottar IP, forespurt URL og turens toppkoordinater, ikke din innsjekkingsposisjon.</td>
                    <td data-label="Formål og sted">Viser vær. Open-Meteo oppgir inntil 90 dager for feilsøkingslogger og driver fra Sveits.</td>
                  </tr>
                </tbody>
              </PolicyTable>
            </TableWrap>
            <p>Eksterne bildekrediteringslenker, blant annet til Unsplash, sender bare data når du selv åpner lenken.</p>
          </Section>

          <Section id="transfers">
            <h2>9. Overføring utenfor Norge og EØS</h2>
            <p>
              Noen leverandører kan behandle eller gi fjernaksess til personopplysninger utenfor Norge eller EØS.
              Koden alene viser ikke produksjonsregion, avtalepart, supportsteder, underleverandører eller inngåtte
              databehandleravtaler.
            </p>
            <p>
              Eieren må bekrefte og dokumentere hver relevant overføring. Aktuelle garantier kan være en
              adekvansbeslutning, EU-US Data Privacy Framework for en kvalifisert sertifisert mottaker,
              EU-kommisjonens standard personvernbestemmelser og nødvendige tilleggstiltak. Ingen bestemt garanti
              hevdes her før produksjonsavtaler og innstillinger er verifisert.
            </p>
          </Section>

          <Section id="retention">
            <h2>10. Lagringstid</h2>
            <p>
              Applikasjonen har ikke automatiske sletterutiner for alle brukerposter. Inntil eieren fastsetter og
              gjennomfører en full lagringsplan, gjelder følgende kriterier:
            </p>
            <TableWrap aria-label="Lagringstid for personopplysninger">
              <PolicyTable>
                <thead>
                  <tr><th>Opplysninger</th><th>Dagens regel eller det som må bekreftes</th></tr>
                </thead>
                <tbody>
                  <tr><td data-label="Opplysninger">Konto og profil</td><td data-label="Lagringsregel">Lagres mens kontoen finnes og slettes gjennom kontosletting. Supabase Auth-logger må bekreftes.</td></tr>
                  <tr><td data-label="Opplysninger">Innsjekking og posisjon</td><td data-label="Lagringsregel">Ingen automatisk utløp. Innsjekking og privat bevis lagres til innsjekkingen eller kontoen slettes.</td></tr>
                  <tr><td data-label="Opplysninger">Strava</td><td data-label="Lagringsregel">Token, kontoopplysninger, aktivitetsmetadata og forslag slettes ved frakobling eller kontosletting. Hele GPS-spor lagres ikke.</td></tr>
                  <tr><td data-label="Opplysninger">Merker</td><td data-label="Lagringsregel">Beregnes på nytt fra godkjent aktivitet. Merket fjernes hvis grunnlaget ikke lenger oppfyller kravet, og slettes med kontoen.</td></tr>
                  <tr><td data-label="Opplysninger">Kommentarer og turforslag</td><td data-label="Lagringsregel">Ingen automatisk utløp. Brukeren kan fjerne eget innhold; et begrenset modereringsutdrag kan beholdes ved dokumentert behov.</td></tr>
                  <tr><td data-label="Opplysninger">Community</td><td data-label="Lagringsregel">Forfatteren kan redigere eller slette. Ved sletting anonymiseres innhold ved behov for å bevare andre brukeres svarstruktur.</td></tr>
                  <tr><td data-label="Opplysninger">Rapporter og moderering</td><td data-label="Lagringsregel">Lagres mens saken er åpen og så lenge det er rimelig nødvendig for sikkerhet, gjentatt misbruk, rettskrav eller etterlevelse. Fast frist må fastsettes.</td></tr>
                  <tr><td data-label="Opplysninger">Vilkår og samtykke</td><td data-label="Lagringsregel">Vilkårsaksept følger kontoen. Nettleserens samtykkevalg lagres til det endres, slettes eller erstattes av ny versjon.</td></tr>
                  <tr><td data-label="Opplysninger">Administratorens GPX og guideinnhold</td><td data-label="Lagringsregel">Lagres til administratoren erstatter/fjerner ruten eller sletter guiden.</td></tr>
                  <tr><td data-label="Opplysninger">Analyse, hostinglogger og sikkerhetslogger</td><td data-label="Lagringsregel">Google-, Uniweb- og Supabase-innstillinger må bekreftes. Open-Meteo oppgir inntil 90 dager for feilsøkingslogger.</td></tr>
                  <tr><td data-label="Opplysninger">Sikkerhetskopier</td><td data-label="Lagringsregel">Supabase- og Uniweb-rutiner, sletteatferd og oppbevaring må bekreftes.</td></tr>
                </tbody>
              </PolicyTable>
            </TableWrap>
          </Section>

          <Section id="deletion">
            <h2>11. Sletting av konto og bidrag</h2>
            <p>
              Kontosiden lar deg slette egne kommentarer og trekke egne turforslag. I Community kan du redigere eller
              slette egne diskusjoner og svar. Slettet Community-innhold anonymiseres, og en nøytral plassholder kan
              beholdes når andre brukeres svar ellers mister sammenheng. Be om sletting av en enkelt innsjekking via
              <a href="mailto:contact@lofotenpeaks.no"> contact@lofotenpeaks.no</a>.
            </p>
            <p>
              Kontoen kan slettes i det separate fareområdet under Innstillinger. Du må skrive DELETE og ha logget inn
              de siste 15 minuttene. Hvis Strava er koblet til, forsøker prosessen først å tilbakekalle tilgangen og
              fjerne token, aktiviteter og forslag. Sletting av Supabase Auth-brukeren sletter tilknyttet profil,
              innsjekkinger, privat posisjonsbevis, kommentarer, turforslag, nyttig-markeringer og
              vilkårsposter. Community-bidrag anonymiseres. Begrensede rapport- eller modereringsposter kan beholdes
              når det er nødvendig for sikkerhet, misbruksvern, rettskrav eller lovkrav.
            </p>
            <p>
              Kontakt <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a> hvis selvbetjent sletting
              ikke virker eller du trenger hjelp med en rettighet. Leverandørens sikkerhetskopier kan inneholde data
              midlertidig til kopiene utløper eller overskrives.
            </p>
          </Section>

          <Section id="security">
            <h2>12. Informasjonssikkerhet</h2>
            <p>
              Løsningen bruker Supabase-autentisering, radbaserte tilgangsregler, rollebeskyttede
              administratorfunksjoner, separat lagring av nøyaktig posisjonsbevis, privat GPX-lager, filtype- og
              størrelseskontroller og HTTPS-kompatibel hosting. Strava-token er begrenset til serverfunksjoner og
              returneres ikke til nettleseren. OAuth bruker kortlivede engangsverdier for å beskytte tilbakekallet.
            </p>
            <p>
              Tilgangsregler, leverandørkontoer, deploy-nøkler og avhengigheter bør gjennomgåas jevnlig. Ingen
              internettjeneste kan garanteres helt sikker, og Lofoten Peaks påstår ingen sertifisering som ikke er
              uavhengig bekreftet.
            </p>
          </Section>

          <Section id="rights">
            <h2>13. Rettighetene dine etter GDPR</h2>
            <p>Avhengig av situasjonen og gjeldende unntak kan du ha rett til å:</p>
            <ul>
              <li>få innsyn i og kopi av personopplysningene dine;</li>
              <li>rette uriktige eller ufullstendige opplysninger;</li>
              <li>be om sletting eller begrensning av behandlingen;</li>
              <li>få utlevert opplysninger du har gitt i et strukturert, vanlig og maskinlesbart format;</li>
              <li>protestere mot behandling basert på berettiget interesse;</li>
              <li>trekke tilbake samtykke uten at det påvirker tidligere lovlig behandling; og</li>
              <li>unngå visse avgjørelser som utelukkende bygger på automatisert behandling.</li>
            </ul>
            <p>
              Bruk innstillingene for informasjonskapsler for analysevalg. For andre rettigheter, kontakt
              <a href="mailto:contact@lofotenpeaks.no"> contact@lofotenpeaks.no</a>. Identiteten din kan måtte
              bekreftes for å beskytte kontoen.
            </p>
          </Section>

          <Section id="complaints">
            <h2>14. Klager</h2>
            <p>
              Kontakt gjerne Lofoten Peaks først slik at saken kan undersøkes. Du har også rett til å klage til
              Datatilsynet.
            </p>
            <p>
              <ExternalProviderLink href="https://www.datatilsynet.no/om-datatilsynet/kontakt-oss/klage-til-datatilsynet/">
                Slik klager du til Datatilsynet
              </ExternalProviderLink>
              <br />
              Datatilsynet, Postboks 458 Sentrum, 0105 Oslo
            </p>
          </Section>

          <Section id="children">
            <h2>15. Barn</h2>
            <p>
              Den offentlige turguiden er laget for et allment publikum. Konto- og fellesskapsfunksjonene er ikke
              utviklet spesielt for barn, og registreringen har ingen alderskontroll eller prosess for
              foreldresamtykke.
            </p>
            <p>
              Barn har et særlig behov for personvern. Eieren må avklare tiltenkt minstealder, behandlingsgrunnlag og behov
              for alderskontroll eller foreldregodkjenning før kontoer markedsføres til barn. Denne erklæringen
              fastsetter ikke en vilkårlig aldersgrense. Foreldre eller foresatte kan kontakte
              <a href="mailto:contact@lofotenpeaks.no"> contact@lofotenpeaks.no</a> ved bekymring.
            </p>
          </Section>

          <Section id="external-content">
            <h2>16. Eksterne lenker og innhold</h2>
            <p>
              Kart bruker OpenStreetMap-fliser, og værpanelet henter data fra Open-Meteo. Når du åpner en
              bildekreditering, leverandørpolicy, Strava-godkjenning eller annen ekstern lenke, besøker du en tjeneste
              som selv bestemmer sine personvernrutiner. Les deres informasjon før du gir fra deg opplysninger.
            </p>
          </Section>

          <Section id="changes">
            <h2>17. Endringer i erklæringen</h2>
            <p>
              Erklæringen kan oppdateres ved endringer i funksjoner, leverandører, lovkrav eller behandlingspraksis.
              Datoen for siste oppdatering endres. Vesentlige endringer for kontobrukere bør varsles tydelig på
              nettstedet og, der det er relevant, via e-post eller et nytt samtykke før de trer i kraft.
            </p>
          </Section>
        </Article>
      </PolicyLayout>
    </Page>
  );
}

export default PrivacyPage;
