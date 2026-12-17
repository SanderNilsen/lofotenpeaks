import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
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

  > p {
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

    > p {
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

const TermsLayout = styled.div`
  align-items: start;
  display: grid;
  gap: 52px;
  grid-template-columns: minmax(190px, 250px) minmax(0, 760px);
  justify-content: space-between;
  padding-top: 38px;

  @media (max-width: 860px) {
    gap: 30px;
    grid-template-columns: minmax(0, 1fr);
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
  &, [id] {
    scroll-margin-top: 104px;
  }

  h2 {
    font-size: 1.65rem;
    line-height: 1.25;
    margin: 0 0 16px;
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
    margin: 12px 0 16px;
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

  @media (max-width: 640px) {
    h2 {
      font-size: 1.45rem;
      line-height: 1.3;
      margin-bottom: 14px;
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

  ul {
    margin-bottom: 0;
  }

  @media (max-width: 560px) {
    padding: 16px;
  }
`;

const nb = {
  title: 'Bruksvilkår for Lofoten Peaks',
  updated: 'Sist oppdatert 17. desember 2026',
  description: 'Les bruksvilkårene og sikkerhetsinformasjonen for Lofoten Peaks.',
  contents: 'Innhold',
  summaryTitle: 'Kort fortalt',
  summary: [
    'Du kan utforske turer og kart uten konto.',
    'Sjekk forholdene selv. Kart, GPS-spor og turbeskrivelser kan inneholde feil.',
    'Snu hvis du er usikker, selv om du er nær toppen. Ingen innsjekking er verdt å ta en risiko for.',
    'Andre kan se hvilke topper du har besøkt og når du sjekket inn.',
    'Del erfaringer med omtanke og registrer bare turer du selv har gjennomført.',
  ],
  sections: [
    {
      id: 'about',
      title: 'Om Lofoten Peaks og vilkårene',
      body: (
        <>
          <p>Lofoten Peaks er en uavhengig turguide for Lofoten. Jeg heter Sander Nilsen og driver nettstedet som et privat prosjekt i Norge.</p>
          <p>Du kan lese turguidene uten å registrere deg. Rådene om sikkerhet gjelder alle som bruker nettstedet.</p>
          <p id="acceptance">Når du oppretter en konto, godtar du disse vilkårene. Har du allerede en konto, kan du bli bedt om å godta oppdaterte vilkår før du kan dele innhold eller sende inn endringer.</p>
        </>
      ),
    },
    {
      id: 'hiking-safety',
      title: 'Turinformasjon og sikkerhet',
      body: (
        <>
          <p>Du har ansvar for å planlegge turen og vurdere underveis om det er forsvarlig å fortsette. Velg en tur som passer erfaringen, formen og utstyret til alle i turfølget.</p>
          <p>Turbeskrivelser, vanskelighetsgrader, kart, værmeldinger og GPS-spor kan være feil eller utdaterte. I Lofoten kan blant annet vind, tåke, snø, is og tidevann gjøre en rute vanskeligere eller ufremkommelig.</p>
          <ul>
            <li>Sjekk oppdaterte værmeldinger, farevarsler og lokale ferdselsregler før du drar.</li>
            <li>Ta med egnet utstyr, kart og kompass, og lær deg å bruke dem. Ha en plan for hva du gjør hvis telefonen svikter.</li>
            <li>Følg med på terrenget og forholdene underveis. Endre ruten eller snu i tide.</li>
          </ul>
          <p id="gpx-community">Et GPS-spor viser en mulig trasé. Det gir ingen garanti for at det finnes en merket sti, at du har lov til å gå der, eller at ruten er trygg. Det samme gjelder en rute andre nylig har gått. Vis hensyn til naturen, dyrelivet og dem som bor i området.</p>
        </>
      ),
    },
    {
      id: 'accounts',
      title: 'Konto, innsjekkinger og poeng',
      body: (
        <>
          <p>Kontoen er personlig og kan ikke selges eller overføres. Beskytt passordet ditt, og ta kontakt hvis du mistenker at andre har fått tilgang til kontoen.</p>
          <p>Du kan sjekke inn med GPS eller koble til Strava for å finne tidligere toppbesøk. Et forslag fra Strava blir først registrert som en innsjekking når du bekrefter det. Sjekk at forslaget stemmer før du bekrefter.</p>
          <p><strong>Gå aldri ut på en utsatt kant eller videre i farlig terreng for å få godkjent en innsjekking.</strong> Hvis du står trygt og registreringen mislykkes, kan du kontakte meg i etterkant.</p>
          <p>Det er ikke tillatt å forfalske posisjoner, registrere andres turer som dine egne eller manipulere topplisten. Feilaktige innsjekkinger, poeng og merker kan korrigeres eller fjernes. Poeng og merker har ingen pengeverdi og kan ikke overføres.</p>
          <p>Du kan slette kontoen under <strong>Innstillinger</strong>. Ønsker du å slette én innsjekking, kan du sende meg en e-post. <Link to="/privacy">Personvernerklæringen</Link> forklarer hva som er offentlig, hvordan posisjonen din brukes, og hva som skjer med opplysningene dine ved sletting.</p>
        </>
      ),
    },
    {
      id: 'user-content',
      title: 'Fellesskap og brukerinnhold',
      body: (
        <>
          <p>Du er ansvarlig for det du deler. Kommentarer, diskusjoner og svar blir normalt synlige med én gang. Turforslag vurderes før publisering. Rapporter og forslag til rutekorrigeringer er private.</p>
          <ul id="acceptable-use">
            <li>Vis respekt. Trakassering, trusler, diskriminering og det å utgi seg for andre er ikke tillatt.</li>
            <li>Del bare innhold du har rett til å bruke. Respekter andres privatliv, også når du deler posisjoner eller turhistorikk.</li>
            <li>Oppgi gjerne dato når du beskriver føreforhold. Gjør det tydelig hva du selv har observert og hva du er usikker på.</li>
            <li>Ikke publiser bevisst villedende eller farlige råd, spam, svindel eller uautorisert reklame.</li>
            <li>Ikke forsøk å få tilgang til andres kontoer eller å skade eller forstyrre tjenesten.</li>
          </ul>
          <p>Du kan rapportere innhold på nettstedet eller sende meg en e-post. Jeg kan skjule eller fjerne innhold som bryter vilkårene, krenker andres rettigheter eller utsetter noen for fare. Publisering innebærer ingen faglig kontroll av turråd.</p>
          <p id="termination">Ved alvorlige eller gjentatte brudd kan jeg begrense eller stenge kontoen. Ved akutt fare eller mistanke om misbruk kan jeg begrense tilgangen mens saken undersøkes. Du kan kontakte meg for å få en forklaring og be om en ny vurdering.</p>
        </>
      ),
    },
    {
      id: 'intellectual-property',
      title: 'Opphavsrett og bruk av innhold',
      body: (
        <>
          <p>Du kan bruke turbeskrivelser og kart til personlig turplanlegging. Skal du kopiere eller publisere beskyttet innhold videre, trenger du tillatelse med mindre loven eller en lisens gir deg rett til det. Bilder og kartdata kan ha egne vilkår for bruk og kreditering.</p>
          <p>Du beholder rettighetene til det du deler. Du gir Lofoten Peaks en vederlagsfri, ikke-eksklusiv rett til å lagre, formatere og vise bidraget på nettstedet og til å moderere det. Dette gjelder bare i den grad det er nødvendig for å drive tjenesten. Offentlige bidrag kan leses over hele verden.</p>
          <p>Når du sletter et bidrag, opphører retten til å vise det. En nøytral plassholder kan stå igjen for å bevare sammenhengen i en diskusjon. Ved sletting av konto anonymiseres bidrag i fellesskapet og kan fortsatt vises i anonymisert form.</p>
        </>
      ),
    },
    {
      id: 'liability',
      title: 'Ansvar og eksterne tjenester',
      body: (
        <>
          <p>Lofoten Peaks er et verktøy for turplanlegging. Du tar selv avgjørelsen om hvor og når du går. Nettstedet kan ikke garantere at informasjonen er fullstendig eller at tjenesten alltid er tilgjengelig.</p>
          <p id="external-services">Kart, værmeldinger og Strava-funksjoner avhenger av eksterne leverandører. Det kan oppstå feil og avbrudd. Når du bruker en ekstern tjeneste, gjelder også tjenestens egne vilkår.</p>
          <p>Så langt loven tillater det, er Lofoten Peaks ikke ansvarlig for tap eller skade som skyldes forhold utenfor min kontroll. Vilkårene begrenser ikke rettigheter eller ansvar som etter loven ikke kan fravikes.</p>
        </>
      ),
    },
    {
      id: 'changes',
      title: 'Endringer og kontakt',
      body: (
        <>
          <p>Funksjoner, poengregler og vilkår kan endres. Jeg varsler om vesentlige endringer på nettstedet før de trer i kraft, så langt det er mulig. Hensyn til sikkerhet eller lovkrav kan gjøre det nødvendig å handle straks. Hvis en endring krever ny godkjenning, blir du bedt om å godta den.</p>
          <p id="contact">Har du spørsmål, oppdaget en feil i en turbeskrivelse eller trenger hjelp med kontoen din? Kontakt Sander Nilsen på <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>.</p>
        </>
      ),
    },
  ],
};

const en = {
  title: 'Lofoten Peaks Terms of Service',
  updated: 'Last updated 17 December 2026',
  description: 'Read the terms of service and hiking safety information for Lofoten Peaks.',
  contents: 'Contents',
  summaryTitle: 'At a glance',
  summary: [
    'You can explore hikes and maps without an account.',
    'Check conditions for yourself. Maps, GPS tracks and route descriptions can contain errors.',
    'Turn back if you’re unsure, even if you’re close to the summit. No check-in is worth taking a risk for.',
    'Others can see which summits you’ve visited and when you checked in.',
    'Share your experiences thoughtfully and only log hikes you’ve completed yourself.',
  ],
  sections: [
    {
      id: 'about',
      title: 'About Lofoten Peaks and these terms',
      body: (
        <>
          <p>Lofoten Peaks is an independent hiking guide to Lofoten. My name is Sander Nilsen, and I run the site as a personal project in Norway.</p>
          <p>You can read the hiking guides without signing up. The safety advice applies to everyone who uses the site.</p>
          <p id="acceptance">By creating an account, you agree to these terms. If you already have an account, you may be asked to accept updated terms before you can share content or submit changes.</p>
        </>
      ),
    },
    {
      id: 'hiking-safety',
      title: 'Hiking information and safety',
      body: (
        <>
          <p>You’re responsible for planning your hike and deciding along the way whether it’s safe to continue. Choose a hike that suits the experience, fitness and equipment of everyone in your group.</p>
          <p>Route descriptions, difficulty ratings, maps, weather forecasts and GPS tracks can be inaccurate or out of date. In Lofoten, wind, fog, snow, ice and tides can make a route harder or even impassable.</p>
          <ul>
            <li>Check the latest weather forecasts, hazard warnings and local access rules before you set out.</li>
            <li>Bring suitable gear, a map and a compass, and learn how to use them. Have a plan in case your phone stops working.</li>
            <li>Pay attention to the terrain and conditions as you go. Change your route or turn back while it’s still safe to do so.</li>
          </ul>
          <p id="gpx-community">A GPS track shows one possible route. It doesn’t guarantee that there’s a marked trail, that you’re allowed to go there or that the route is safe. The same applies even if someone else has recently followed the route. Respect the natural environment, wildlife and people who live in the area.</p>
        </>
      ),
    },
    {
      id: 'accounts',
      title: 'Accounts, check-ins and points',
      body: (
        <>
          <p>Your account is personal and can’t be sold or transferred. Keep your password secure and contact me if you suspect someone else has gained access to your account.</p>
          <p>You can check in using GPS or connect to Strava to find past summit visits. A Strava suggestion only becomes a check-in when you confirm it. Make sure the suggestion is accurate before you confirm.</p>
          <p><strong>Never approach an exposed edge or continue into dangerous terrain to get a check-in approved.</strong> If you’re in a safe spot and the check-in fails, you can contact me afterwards.</p>
          <p>You mustn’t fake your location, claim someone else’s hikes as your own or manipulate the leaderboard. Incorrect check-ins, points and badges may be corrected or removed. Points and badges have no monetary value and can’t be transferred.</p>
          <p>You can delete your account under <strong>Settings</strong>. To delete a single check-in, email me. The <Link to="/privacy">Privacy Policy</Link> explains what’s public, how your location is used and what happens to your data when you delete your account.</p>
        </>
      ),
    },
    {
      id: 'user-content',
      title: 'Community and user content',
      body: (
        <>
          <p>You’re responsible for what you share. Comments, discussions and replies are usually visible immediately. Hike suggestions are reviewed before publication. Reports and suggested route corrections are private.</p>
          <ul id="acceptable-use">
            <li>Treat others with respect. Harassment, threats, discrimination and impersonation are prohibited.</li>
            <li>Only share content you have the right to use. Respect other people’s privacy, including when sharing locations or hiking history.</li>
            <li>Include the date when describing trail conditions if you can. Be clear about what you saw yourself and what you’re unsure of.</li>
            <li>Don’t post deliberately misleading or dangerous advice, spam, scams or unauthorised advertising.</li>
            <li>Don’t try to access other people’s accounts or damage or disrupt the service.</li>
          </ul>
          <p>You can report content on the site or email me. I may hide or remove content that breaks these terms, infringes on others’ rights or puts anyone at risk. Publication doesn’t mean an expert has checked the hiking advice.</p>
          <p id="termination">For serious or repeated breaches, I may restrict or close your account. If there’s an immediate risk or I suspect misuse, I may restrict access while I investigate. You can contact me for an explanation and ask me to review the decision.</p>
        </>
      ),
    },
    {
      id: 'intellectual-property',
      title: 'Copyright and use of content',
      body: (
        <>
          <p>You can use route descriptions and maps to plan your own hikes. You need permission to copy or republish protected content unless the law or a licence allows it. Photos and map data may have their own rules for use and attribution.</p>
          <p>You keep the rights to what you share. You grant Lofoten Peaks a royalty-free, non-exclusive right to store, format, display and moderate your contribution on the site. This right extends only as far as necessary to run the service. People around the world can read public contributions.</p>
          <p>When you delete a contribution, the right to display it ends. A neutral placeholder may remain to keep a discussion easy to follow. When you delete your account, your community contributions are anonymised and may still be displayed in that form.</p>
        </>
      ),
    },
    {
      id: 'liability',
      title: 'Liability and external services',
      body: (
        <>
          <p>Lofoten Peaks is a tool for planning hikes. You decide where and when to go. The site can’t guarantee that the information is complete or that the service will always be available.</p>
          <p id="external-services">Maps, weather forecasts and Strava features depend on external providers. Errors and interruptions can occur. When you use an external service, its own terms also apply.</p>
          <p>To the extent permitted by law, Lofoten Peaks is not liable for loss or damage caused by circumstances beyond my control. These terms do not limit any rights or liabilities that cannot legally be waived or restricted.</p>
        </>
      ),
    },
    {
      id: 'changes',
      title: 'Changes and contact',
      body: (
        <>
          <p>Features, scoring rules and these terms may change. Whenever possible, I’ll announce significant changes on the site before they take effect. Safety concerns or legal requirements may call for immediate action. If a change requires you to accept the terms again, you’ll be asked to do so.</p>
          <p id="contact">Have a question, spotted an error in a route description or need help with your account? Contact Sander Nilsen at <a href="mailto:contact@lofotenpeaks.no">contact@lofotenpeaks.no</a>.</p>
        </>
      ),
    },
  ],
};

export function TermsPage() {
  const { hash } = useLocation();
  const { locale } = useI18n();

  useEffect(() => {
    if (!hash) {
      return;
    }

    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    target?.scrollIntoView();
  }, [hash]);

  const terms = locale === 'nb' ? nb : en;

  return (
    <Page>
      <Seo title={terms.title} description={terms.description} />
      <Hero>
        <h1>{terms.title}</h1>
        <Updated>{terms.updated}</Updated>
        <Summary>
          <h2>{terms.summaryTitle}</h2>
          <ul>
            {terms.summary.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </Summary>
      </Hero>
      <TermsLayout>
        <Contents aria-label={terms.contents}>
          <h2>{terms.contents}</h2>
          <ol>
            {terms.sections.map(({ id, title }) => (
              <li key={id}>
                <a href={`#${id}`}>{title}</a>
              </li>
            ))}
          </ol>
        </Contents>
        <Article>
          {terms.sections.map(({ id, title, body }, index) => (
            <Section key={id} id={id}>
              <h2>{index + 1}. {title}</h2>
              {body}
            </Section>
          ))}
        </Article>
      </TermsLayout>
    </Page>
  );
}

export default TermsPage;
