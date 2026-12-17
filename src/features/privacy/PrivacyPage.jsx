import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { Seo } from '../../components/common/Seo.jsx';
import { useI18n } from '../../i18n/I18nProvider.jsx';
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

  h3[id], p[id] {
    scroll-margin-top: 104px;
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

const Summary = styled(Section)`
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
  overflow-wrap: anywhere;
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


function DataTable({ first, second, children }) {
  return (
    <TableWrap aria-label={first + ' / ' + second}>
      <PolicyTable>
        <thead>
          <tr>
            <th scope="col">{first}</th>
            <th scope="col">{second}</th>
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </PolicyTable>
    </TableWrap>
  );
}

const nb = {
  title: 'Personvernerklæring',
  intro: 'Lofoten Peaks er en uavhengig turguide for fjellturer i Lofoten, utviklet og drevet som et privat prosjekt. Her finner du informasjon om hvordan personopplysningene dine behandles når du bruker nettstedet, og hvilke rettigheter du har.',
  updated: 'Sist oppdatert 17. desember 2026',
  contents: 'Innhold',
  sections: [
    {
      id: 'scope',
      title: 'Kort fortalt',
      body: (
        <>
          <ul>
            <li>Du kan utforske turer og kart uten å opprette konto.</li>
            <li>Det er frivillig å opprette en brukerprofil.</li>
            <li>Nettleseren ber bare om nøyaktig posisjon når du velger å bruke den ved en toppinnsjekking.</li>
            <li>Nøyaktige GPS-koordinater er ikke offentlig tilgjengelige.</li>
            <li>Tilkobling til Strava er frivillig.</li>
            <li>Google Analytics brukes bare dersom du samtykker.</li>
            <li>Du kan når som helst slette kontoen din.</li>
          </ul>
        </>
      ),
    },
    {
      id: 'controller',
      title: 'Hvem er ansvarlig?',
      body: (
        <>
          <p>Lofoten Peaks drives av Sander Nilsen, som er behandlingsansvarlig for personopplysningene som behandles på lofotenpeaks.no.</p>
          <p>Har du spørsmål om personvern eller hvordan opplysningene dine brukes, kan du kontakte meg på <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>.</p>
        </>
      ),
    },
    {
      id: 'data-collected',
      title: 'Hvilke opplysninger behandles og hvorfor?',
      body: (
        <>
          <p>Hvilke opplysninger som behandles, avhenger av hvordan du bruker nettstedet.</p>
          <h3>Konto og profil</h3>
          <p>Når du oppretter en konto, behandles e-postadressen din, innloggingsopplysninger og eventuelle profilopplysninger du velger å legge til, som visningsnavn, profilbilde og biografi.</p>
          <p>Opplysningene brukes til å administrere kontoen din og gi deg tilgang til personlige funksjoner som turhistorikk, poeng og merker. Når du godtar bruksvilkårene og bekrefter at du har lest personvernerklæringen, lagres tidspunktet og versjonen av hvert dokument.</p>
          <h3>Innsjekkinger og aktivitet</h3>
          <p>Når du sjekker inn på en fjelltopp, lagres informasjon om fjellet, tidspunktet, innsjekkingen og opptjente poeng. Dette brukes til å vise turhistorikk, beregne poeng og oppdatere topplisten.</p>
          <h3>Kommentarer og fellesskap</h3>
          <p>Når du publiserer kommentarer, diskusjoner, svar eller turforslag, lagres innholdet sammen med informasjon om brukerkontoen din og tidspunktet for bidraget. Nettstedet registrerer også hvem som markerer en diskusjon eller et svar som nyttig.</p>
          <p>Rapporter om feil, upassende innhold eller andre forhold behandles for å kunne følge opp henvendelser og opprettholde et trygt og nyttig fellesskap.</p>
          <h3>Tekniske opplysninger</h3>
          <p>Når du besøker nettstedet, kan det behandles tekniske opplysninger som IP-adresse, nettlesertype, enhet, besøkte sider og tidspunkt. Dette er nødvendig for å levere, vedlikeholde og sikre nettstedet.</p>
          <h3 id="purposes">Behandlingsgrunnlag</h3>
          <p>Personopplysninger behandles på følgende grunnlag etter personvernforordningen (GDPR).</p>
          <DataTable first="Formål" second="Behandlingsgrunnlag">
            <tr>
              <td data-label="Formål">Konto, profil og innlogging</td>
              <td data-label="Behandlingsgrunnlag">Oppfyllelse av avtale, art. 6(1)(b)</td>
            </tr>
            <tr>
              <td data-label="Formål">Innsjekkinger, poeng og merker</td>
              <td data-label="Behandlingsgrunnlag">Oppfyllelse av avtale, art. 6(1)(b)</td>
            </tr>
            <tr>
              <td data-label="Formål">Strava-integrasjon</td>
              <td data-label="Behandlingsgrunnlag">Oppfyllelse av avtale, art. 6(1)(b)</td>
            </tr>
            <tr>
              <td data-label="Formål">Kommentarer, fellesskap og turforslag</td>
              <td data-label="Behandlingsgrunnlag">Oppfyllelse av avtale, art. 6(1)(b)</td>
            </tr>
            <tr>
              <td data-label="Formål">Drift, kart, vær og sikkerhet</td>
              <td data-label="Behandlingsgrunnlag">Berettiget interesse, art. 6(1)(f)</td>
            </tr>
            <tr>
              <td data-label="Formål">Moderering og forebygging av falske innsjekkinger</td>
              <td data-label="Behandlingsgrunnlag">Berettiget interesse, art. 6(1)(f)</td>
            </tr>
            <tr>
              <td data-label="Formål">Dokumentasjon av godkjente bruksvilkår</td>
              <td data-label="Behandlingsgrunnlag">Avtale og berettiget interesse, art. 6(1)(b) og (f)</td>
            </tr>
            <tr>
              <td data-label="Formål">Besøksstatistikk</td>
              <td data-label="Behandlingsgrunnlag">Samtykke, art. 6(1)(a)</td>
            </tr>
            <tr>
              <td data-label="Formål">Oppfyllelse av lovpålagte plikter</td>
              <td data-label="Behandlingsgrunnlag">Rettslig forpliktelse, art. 6(1)(c)</td>
            </tr>
          </DataTable>
          <p>De berettigede interessene er å tilby en velfungerende turguide, sikre nettstedet, dokumentere gjeldende bruksvilkår, forebygge misbruk og opprettholde pålitelige topplister.</p>
          <p>Personopplysningene dine brukes ikke til målrettet annonsering.</p>
        </>
      ),
    },
    {
      id: 'location-gpx',
      title: 'Posisjon og Strava',
      body: (
        <>
          <h3>Posisjon ved toppinnsjekking</h3>
          <p>Når du velger å sjekke inn på en fjelltopp med posisjonen din, ber nettleseren om tillatelse til å hente GPS-posisjonen din hvis du ikke allerede har gitt tillatelse.</p>
          <p>Posisjonen brukes til å kontrollere at du befinner deg i nærheten av den aktuelle fjelltoppen.</p>
          <p>Nøyaktige koordinater, målenøyaktighet og avstand til toppen lagres privat for å dokumentere innsjekkingen og forebygge misbruk. Bare du og autoriserte administratorer med behov for å kontrollere innsjekkingen eller gi brukerstøtte har tilgang til disse opplysningene.</p>
          <p>Du kan bruke turguidene uten å gi tilgang til posisjonen din. Uten posisjonstilgang kan du ikke gjennomføre en GPS-verifisert innsjekking direkte på nettstedet.</p>
          <h3>Strava</h3>
          <p>Du kan frivillig koble Strava-kontoen din til Lofoten Peaks for å registrere tidligere fjellturer.</p>
          <p>Ved synkronisering hentes nødvendige konto- og aktivitetsopplysninger fra Strava, inkludert opptil 50 aktiviteter fra de siste 30 dagene. Nettstedet lagrer Strava-ID, navn og tilkoblingsopplysninger, samt ID, navn, type og starttidspunkt for hver aktivitet.</p>
          <p>GPS-spor behandles midlertidig for å identifisere fjelltopper du har besøkt. Hele GPS-sporet lagres ikke.</p>
          <p>Forslag til innsjekkinger er private frem til du selv bekrefter dem.</p>
          <p>Du kan når som helst koble fra Strava via kontoinnstillingene dine.</p>
        </>
      ),
    },
    {
      id: 'public-information',
      title: 'Hva er synlig for andre?',
      body: (
        <>
          <h3>Dette kan være synlig for andre</h3>
          <ul>
            <li>Visningsnavn, profilbilde og biografi.</li>
            <li>Poeng og plassering på topplisten.</li>
            <li>Godkjente innsjekkinger, besøkte fjelltopper og tidspunkt.</li>
            <li>Kommentarer, diskusjoner og svar.</li>
            <li>Godkjente turforslag.</li>
          </ul>
          <h3>Dette er ikke offentlig tilgjengelig</h3>
          <ul>
            <li>E-postadresse og innloggingsopplysninger.</li>
            <li>Nøyaktige GPS-koordinater og avstand til fjelltopper.</li>
            <li>Private Strava-opplysninger og ubekreftede innsjekkinger.</li>
            <li>Rapporter og identiteten til den som rapporterer innhold.</li>
            <li>Personlig fremdrift for merker.</li>
          </ul>
          <p>Husk at opplysninger du selv deler i offentlige innlegg og kommentarer, kan leses av andre besøkende.</p>
        </>
      ),
    },
    {
      id: 'cookies',
      title: 'Informasjonskapsler og eksterne tjenester',
      body: (
        <>
          <h3>Informasjonskapsler</h3>
          <p>Lofoten Peaks bruker nødvendig lagring i nettleseren for å holde deg innlogget og huske personvernvalgene dine.</p>
          <p>Dersom du samtykker, brukes Google Analytics til å forstå hvordan nettstedet benyttes og hvordan det kan forbedres. Dette kan omfatte informasjon om sidevisninger, besøk, omtrentlig geografisk plassering og enhetstype.</p>
          <p>Analyse er deaktivert som standard og aktiveres først når du samtykker.</p>
          <p>Du kan når som helst endre eller trekke tilbake samtykket ditt via <strong>Innstillinger for informasjonskapsler</strong> nederst på nettstedet.</p>
          <p>Nødvendige innloggingsdata lagres frem til du logger ut, økten utløper eller nettleserdata slettes. Personvernvalgene dine huskes frem til de endres, slettes eller erstattes av en ny samtykkeversjon. Informasjonskapsler fra Google Analytics kan ha en varighet på opptil to år.</p>
          <h3 id="providers">Eksterne tjenester</h3>
          <p>Lofoten Peaks benytter følgende tjenester for å tilby nettstedets funksjoner.</p>
          <DataTable first="Tjeneste" second="Formål">
            <tr>
              <td data-label="Tjeneste"><a href="https://uniweb.no/">Uniweb</a></td>
              <td data-label="Formål">Drift av nettstedet og serverlogger</td>
            </tr>
            <tr>
              <td data-label="Tjeneste"><a href="https://supabase.com/privacy">Supabase</a></td>
              <td data-label="Formål">Innlogging, database og lagring av brukeropplysninger</td>
            </tr>
            <tr>
              <td data-label="Tjeneste"><a href="https://osmfoundation.org/wiki/Privacy_Policy">OpenStreetMap</a></td>
              <td data-label="Formål">Kart og visning av turruter</td>
            </tr>
            <tr>
              <td data-label="Tjeneste"><a href="https://open-meteo.com/en/terms">Open-Meteo</a></td>
              <td data-label="Formål">Værmeldinger for fjelltoppene</td>
            </tr>
            <tr>
              <td data-label="Tjeneste"><a href="https://www.strava.com/legal/privacy">Strava</a></td>
              <td data-label="Formål">Frivillig synkronisering av aktiviteter</td>
            </tr>
            <tr>
              <td data-label="Tjeneste"><a href="https://policies.google.com/privacy">Google Analytics</a></td>
              <td data-label="Formål">Frivillig besøksstatistikk</td>
            </tr>
          </DataTable>
          <p>Leverandørene kan motta opplysninger som er nødvendige for å levere sine tjenester, inkludert IP-adresse og teknisk informasjon.</p>
          <p>Værmeldinger hentes basert på fjelltoppens geografiske plassering, ikke din personlige GPS-posisjon.</p>
        </>
      ),
    },
    {
      id: 'retention',
      title: 'Hvor lenge lagres opplysningene?',
      body: (
        <>
          <p>Personopplysninger lagres i henhold til formålet de ble samlet inn for.</p>
          <ul>
            <li><strong>Konto og profil</strong> lagres frem til du sletter kontoen din.</li>
            <li><strong>Innsjekkinger og GPS-posisjon</strong> lagres frem til den aktuelle innsjekkingen eller kontoen slettes. Opplysningene har ingen automatisk utløpsdato.</li>
            <li><strong>Strava</strong>-tilgang, aktivitetsinformasjon og ubekreftede forslag slettes når du kobler fra Strava eller sletter kontoen. Allerede bekreftede innsjekkinger beholdes i turhistorikken din når du kobler fra Strava.</li>
            <li><strong>Kommentarer og turforslag</strong> lagres frem til du fjerner dem eller sletter kontoen din.</li>
            <li><strong>Fellesskapsinnlegg</strong> kan slettes eller anonymiseres for å bevare sammenhengen i diskusjoner.</li>
            <li><strong>Rapporter og moderering</strong> oppbevares mens saken behandles og ved dokumentert behov for oppfølging av misbruk, sikkerhet eller rettslige krav.</li>
            <li><strong>Godkjente bruksvilkår</strong> lagres så lenge kontoen eksisterer.</li>
          </ul>
          <p>Enkelte opplysninger kan midlertidig finnes i sikkerhetskopier frem til disse overskrives eller slettes.</p>
          <h3 id="deletion">Sletting av konto</h3>
          <p>Du kan når som helst slette kontoen din under <strong>Innstillinger</strong> på kontosiden.</p>
          <p>Ved kontosletting fjernes profilopplysninger, innsjekkinger, tilhørende posisjonsdata, kommentarer, turforslag og Strava-tilkobling. Fellesskapsbidrag anonymiseres. Enkelte modereringsopplysninger kan beholdes dersom det foreligger et dokumentert behov.</p>
          <p>Ønsker du å slette en enkelt innsjekking eller trenger hjelp med sletting, kan du kontakte <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>.</p>
          <h3 id="security">Sikkerhet</h3>
          <p>Lofoten Peaks benytter kryptert kommunikasjon og tilgangskontroller for å beskytte personopplysningene dine. Private posisjonsopplysninger holdes adskilt fra offentlig tilgjengelig aktivitet.</p>
        </>
      ),
    },
    {
      id: 'rights',
      title: 'Dine rettigheter',
      body: (
        <>
          <p>Avhengig av situasjonen kan du ha følgende rettigheter etter personvernregelverket.</p>
          <ul>
            <li>Få innsyn i personopplysningene dine.</li>
            <li>Få rettet feilaktige eller ufullstendige opplysninger.</li>
            <li>Be om sletting av personopplysninger.</li>
            <li>Be om begrensning av behandlingen.</li>
            <li>Få utlevert opplysningene dine i et maskinlesbart format.</li>
            <li>Protestere mot behandling basert på berettiget interesse.</li>
            <li>Trekke tilbake samtykke du tidligere har gitt.</li>
          </ul>
          <p>Tilbaketrekking av samtykke påvirker ikke lovligheten av behandlingen som allerede har funnet sted.</p>
          <p>For å benytte deg av rettighetene dine kan du kontakte <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>.</p>
          <p id="complaints">Dersom du mener at personopplysningene dine behandles i strid med regelverket, har du rett til å klage til <a href="https://www.datatilsynet.no/om-datatilsynet/kontakt-oss/klage-til-datatilsynet/">Datatilsynet</a>.</p>
          <h3 id="changes">Endringer i personvernerklæringen</h3>
          <p>Personvernerklæringen kan oppdateres når nettstedet eller behandlingen av personopplysninger endres. Vesentlige endringer vil bli kommunisert tydelig. Datoen øverst viser når erklæringen sist ble oppdatert.</p>
        </>
      ),
    },
  ],
};

const en = {
  title: 'Privacy Policy',
  intro: 'Lofoten Peaks is an independent hiking guide to the mountains of Lofoten. I built and run it as a personal project. Here you can find out how I use your personal data and what rights you have.',
  updated: 'Last updated 17 December 2026',
  contents: 'Contents',
  sections: [
    {
      id: 'scope',
      title: 'At a glance',
      body: (
        <>
          <ul>
            <li>You can explore hikes and maps without an account.</li>
            <li>Creating a profile is optional.</li>
            <li>The site only asks your browser for your precise location when you choose to use it for a summit check-in.</li>
            <li>Your exact GPS coordinates are never shown publicly.</li>
            <li>Connecting to Strava is optional.</li>
            <li>Google Analytics is only used with your consent.</li>
            <li>You can delete your account at any time.</li>
          </ul>
        </>
      ),
    },
    {
      id: 'controller',
      title: 'Who is responsible?',
      body: (
        <>
          <p>I’m Sander Nilsen. I run Lofoten Peaks and am the data controller responsible for how personal data is used on lofotenpeaks.no.</p>
          <p>If you have any questions about privacy or how I use your data, email me at <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>.</p>
        </>
      ),
    },
    {
      id: 'data-collected',
      title: 'What data is collected and why?',
      body: (
        <>
          <p>The information collected depends on how you use the site.</p>
          <h3>Account and profile</h3>
          <p>When you create an account, the site records your email address, sign-in details and any profile information you choose to add, such as a display name, profile picture or bio.</p>
          <p>This information helps manage your account and gives you access to your hiking history, points and badges. The site also records when you accept the terms of use and acknowledge that you’ve read the privacy policy, along with the version of each document.</p>
          <h3>Check-ins and activity</h3>
          <p>When you check in at a summit, the site records the mountain, time, check-in status and points earned. This information is used to show your hiking history, calculate points and update the leaderboard.</p>
          <h3>Comments and community</h3>
          <p>When you post a comment, discussion, reply or hike suggestion, the site saves your contribution along with your account details and the time you posted it. It also records who marks a discussion or reply as helpful.</p>
          <p>I use reports of errors, inappropriate content and other issues to follow up on concerns and keep the community safe and useful.</p>
          <h3>Technical information</h3>
          <p>When you visit the site, technical information such as your IP address, browser type, device, pages visited and time of visit may be processed to run, maintain and protect the site.</p>
          <h3 id="purposes">Legal basis</h3>
          <p>The following table explains the legal basis for using your data under the General Data Protection Regulation (GDPR).</p>
          <DataTable first="Purpose" second="Legal basis">
            <tr>
              <td data-label="Purpose">Account, profile and sign-in</td>
              <td data-label="Legal basis">Performance of a contract, Art. 6(1)(b)</td>
            </tr>
            <tr>
              <td data-label="Purpose">Check-ins, points and badges</td>
              <td data-label="Legal basis">Performance of a contract, Art. 6(1)(b)</td>
            </tr>
            <tr>
              <td data-label="Purpose">Strava integration</td>
              <td data-label="Legal basis">Performance of a contract, Art. 6(1)(b)</td>
            </tr>
            <tr>
              <td data-label="Purpose">Comments, community and hike suggestions</td>
              <td data-label="Legal basis">Performance of a contract, Art. 6(1)(b)</td>
            </tr>
            <tr>
              <td data-label="Purpose">Site operation, maps, weather and security</td>
              <td data-label="Legal basis">Legitimate interests, Art. 6(1)(f)</td>
            </tr>
            <tr>
              <td data-label="Purpose">Moderation and prevention of false check-ins</td>
              <td data-label="Legal basis">Legitimate interests, Art. 6(1)(f)</td>
            </tr>
            <tr>
              <td data-label="Purpose">Recording acceptance of the terms of use</td>
              <td data-label="Legal basis">Contract and legitimate interests, Art. 6(1)(b) and (f)</td>
            </tr>
            <tr>
              <td data-label="Purpose">Visitor statistics</td>
              <td data-label="Legal basis">Consent, Art. 6(1)(a)</td>
            </tr>
            <tr>
              <td data-label="Purpose">Compliance with legal obligations</td>
              <td data-label="Legal basis">Legal obligation, Art. 6(1)(c)</td>
            </tr>
          </DataTable>
          <p>The legitimate interests are to provide a reliable hiking guide, protect the site, document the applicable terms, prevent misuse and keep the leaderboard accurate.</p>
          <p>Your personal data is never used for targeted advertising.</p>
        </>
      ),
    },
    {
      id: 'location-gpx',
      title: 'Location and Strava',
      body: (
        <>
          <h3>Location at summit check-in</h3>
          <p>When you choose to check in using your location, your browser asks for permission to access your GPS location if you haven’t already granted it.</p>
          <p>The site uses your location to check that you’re near the summit.</p>
          <p>Your exact coordinates, location accuracy and distance from the summit are stored privately to verify the check-in and prevent misuse. Only you and authorised administrators who need to verify the check-in or provide support have access to these details.</p>
          <p>You can use the guides without sharing your location. Without location access, you can’t complete a GPS-verified check-in directly on the site.</p>
          <h3>Strava</h3>
          <p>You can connect your Strava account to Lofoten Peaks to log past hikes.</p>
          <p>When you sync, Lofoten Peaks retrieves account and activity information from Strava, including up to 50 activities from the last 30 days. The site saves your Strava ID and name, connection details and the ID, name, type and start time of each activity.</p>
          <p>GPS tracks are processed temporarily to identify summits you’ve visited. The site doesn’t store the full track.</p>
          <p>Suggested check-ins stay private until you confirm them.</p>
          <p>You can disconnect Strava at any time in your account settings.</p>
        </>
      ),
    },
    {
      id: 'public-information',
      title: 'What can others see?',
      body: (
        <>
          <h3>Others may see</h3>
          <ul>
            <li>Your display name, profile picture and bio.</li>
            <li>Your points and position on the leaderboard.</li>
            <li>Approved check-ins, the summits you’ve visited and when you visited them.</li>
            <li>Comments, discussions and replies.</li>
            <li>Approved hike suggestions.</li>
          </ul>
          <h3>What stays private</h3>
          <ul>
            <li>Your email address and sign-in details.</li>
            <li>Your exact GPS coordinates and distance from summits.</li>
            <li>Private Strava data and unconfirmed check-ins.</li>
            <li>Reports and the identity of anyone who submits a report.</li>
            <li>Your personal progress towards badges.</li>
          </ul>
          <p>Remember that other visitors can read anything you share in public posts and comments.</p>
        </>
      ),
    },
    {
      id: 'cookies',
      title: 'Cookies and external services',
      body: (
        <>
          <h3>Cookies</h3>
          <p>Lofoten Peaks uses essential browser storage to keep you signed in and remember your privacy choices.</p>
          <p>With your consent, I use Google Analytics to understand how people use the site and how I can improve it. This may include page views, visits, approximate location and device type.</p>
          <p>Analytics is off by default and only turns on if you agree.</p>
          <p>You can change your preferences or withdraw consent at any time under <strong>Cookie settings</strong> at the bottom of the site.</p>
          <p>Essential sign-in data stays in your browser until you sign out, your session expires or you clear your browser data. Your privacy choices are remembered until you change or clear them or a new version of the consent request replaces them. Google Analytics cookies can last up to two years.</p>
          <h3 id="providers">External services</h3>
          <p>Lofoten Peaks uses the following services.</p>
          <DataTable first="Service" second="Purpose">
            <tr>
              <td data-label="Service"><a href="https://uniweb.no/">Uniweb</a></td>
              <td data-label="Purpose">Website hosting and server logs</td>
            </tr>
            <tr>
              <td data-label="Service"><a href="https://supabase.com/privacy">Supabase</a></td>
              <td data-label="Purpose">Sign-in, database and storage of user data</td>
            </tr>
            <tr>
              <td data-label="Service"><a href="https://osmfoundation.org/wiki/Privacy_Policy">OpenStreetMap</a></td>
              <td data-label="Purpose">Maps and hiking routes</td>
            </tr>
            <tr>
              <td data-label="Service"><a href="https://open-meteo.com/en/terms">Open-Meteo</a></td>
              <td data-label="Purpose">Summit weather forecasts</td>
            </tr>
            <tr>
              <td data-label="Service"><a href="https://www.strava.com/legal/privacy">Strava</a></td>
              <td data-label="Purpose">Optional activity sync</td>
            </tr>
            <tr>
              <td data-label="Service"><a href="https://policies.google.com/privacy">Google Analytics</a></td>
              <td data-label="Purpose">Optional visitor statistics</td>
            </tr>
          </DataTable>
          <p>Providers may receive information they need to deliver their services, including your IP address and technical details.</p>
          <p>Weather forecasts use the location of the summit. Your personal GPS location isn’t sent with the request.</p>
        </>
      ),
    },
    {
      id: 'retention',
      title: 'How long is your data kept?',
      body: (
        <>
          <p>How long the site keeps your data depends on why it was collected.</p>
          <ul>
            <li><strong>Account and profile</strong> details are kept until you delete your account.</li>
            <li><strong>Check-ins and GPS locations</strong> are kept until the check-in or account is deleted. They don’t expire automatically.</li>
            <li><strong>Strava</strong> access details, activity information and unconfirmed suggestions are deleted when you disconnect Strava or delete your account. Confirmed check-ins stay in your hiking history when you disconnect Strava.</li>
            <li><strong>Comments and hike suggestions</strong> are kept until you remove them or delete your account.</li>
            <li><strong>Community posts</strong> may be deleted or anonymised to keep discussions easy to follow.</li>
            <li><strong>Reports and moderation records</strong> are kept while a case is open and for as long as there’s a documented need to address misuse, security issues or legal claims.</li>
            <li><strong>Records of your acceptance of the terms</strong> are kept for as long as you have an account.</li>
          </ul>
          <p>Some data may remain in backups until they’re overwritten or deleted.</p>
          <h3 id="deletion">Deleting your account</h3>
          <p>You can delete your account at any time under <strong>Settings</strong> on your account page.</p>
          <p>Deleting your account removes your profile details, check-ins, associated location data, comments, hike suggestions and Strava connection. Community contributions are anonymised. Some moderation records may be kept if there’s a documented need.</p>
          <p>To delete a single check-in or get help with deletion, email <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>.</p>
          <h3 id="security">Security</h3>
          <p>Lofoten Peaks uses encrypted connections and access controls to protect your data. Private location details are kept separate from public activity.</p>
        </>
      ),
    },
    {
      id: 'rights',
      title: 'Your rights',
      body: (
        <>
          <p>Depending on your circumstances, you may have the following rights under data protection law.</p>
          <ul>
            <li>Access your personal data.</li>
            <li>Correct inaccurate or incomplete information.</li>
            <li>Ask for your data to be deleted.</li>
            <li>Ask for limits on how your data is used.</li>
            <li>Receive your data in a machine-readable format.</li>
            <li>Object to the use of your data based on legitimate interests.</li>
            <li>Withdraw consent you’ve previously given.</li>
          </ul>
          <p>Withdrawing consent doesn’t affect the lawfulness of processing that took place before you withdrew it.</p>
          <p>To exercise your rights, email <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>.</p>
          <p id="complaints">If you believe your data has been handled unlawfully, you have the right to complain to <a href="https://www.datatilsynet.no/om-datatilsynet/kontakt-oss/klage-til-datatilsynet/">Datatilsynet, the Norwegian Data Protection Authority</a>.</p>
          <h3 id="changes">Changes to this policy</h3>
          <p>I may update this policy as the site or the way I handle personal data changes. I’ll clearly announce any significant changes. The date at the top shows when I last updated this policy.</p>
        </>
      ),
    },
  ],
};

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

  const policy = locale === 'nb' ? nb : en;
  const [summary, ...sections] = policy.sections;

  return (
    <Page>
      <Seo title={policy.title} description={policy.intro} />
      <Hero>
        <h1>{policy.title}</h1>
        <p>{policy.intro}</p>
        <Updated>{policy.updated}</Updated>
      </Hero>
      <PolicyLayout>
        <Contents aria-label={policy.contents}>
          <h2>{policy.contents}</h2>
          <ol>
            {sections.map(({ id, title }) => (
              <li key={id}>
                <a href={`#${id}`}>{title}</a>
              </li>
            ))}
          </ol>
        </Contents>
        <Article>
          <Summary id={summary.id}>
            <h2>{summary.title}</h2>
            {summary.body}
          </Summary>
          {sections.map(({ id, title, body }, index) => (
            <Section key={id} id={id}>
              <h2>{index + 1}. {title}</h2>
              {body}
            </Section>
          ))}
        </Article>
      </PolicyLayout>
    </Page>
  );
}

export default PrivacyPage;
