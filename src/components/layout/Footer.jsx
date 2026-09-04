import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { openCookieSettings } from '../../lib/cookieConsent.js';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { theme } from '../../styles/theme.js';

const FooterFrame = styled.footer`
  background: ${theme.colors.ink};
  color: #fff;
  margin-top: clamp(72px, 8vw, 112px);
  overflow: hidden;
`;

const MountainTransition = styled.div`
  background:
    radial-gradient(circle at 50% 82%, rgba(255, 255, 255, 0.34), transparent 48%),
    linear-gradient(180deg, ${theme.colors.background} 0%, #ebece8 48%, #d8ddda 100%);
  height: clamp(190px, 13.23vw, 508px);
  isolation: isolate;
  overflow: hidden;
  position: relative;

  &::after {
    background: linear-gradient(180deg, transparent, rgba(241, 240, 237, 0.22), transparent);
    content: '';
    height: 34%;
    inset: 38% 0 auto;
    pointer-events: none;
    position: absolute;
    z-index: 2;
  }

  @media (max-width: 720px) {
    height: clamp(146px, 38vw, 184px);
  }
`;

const AtmosphericMountain = styled.div`
  -webkit-mask-image: url('/images/footerv3.png');
  -webkit-mask-position: ${({ $depth }) => ($depth === 'distant' ? '42% top' : '58% top')};
  -webkit-mask-repeat: no-repeat;
  -webkit-mask-size: cover;
  background: ${({ $depth }) =>
    $depth === 'distant' ? 'rgba(36, 95, 130, 0.15)' : 'rgba(47, 111, 94, 0.18)'};
  inset: 0 -7% -1px;
  mask-image: url('/images/footerv3.png');
  mask-position: ${({ $depth }) => ($depth === 'distant' ? '42% top' : '58% top')};
  mask-repeat: no-repeat;
  mask-size: cover;
  pointer-events: none;
  position: absolute;
  transform: ${({ $depth }) =>
    $depth === 'distant'
      ? 'translate3d(-2%, -10%, 0) scale(1.08, 0.8)'
      : 'translate3d(3%, -4%, 0) scale(1.04, 0.9)'};
  transform-origin: center bottom;
  z-index: ${({ $depth }) => ($depth === 'distant' ? 0 : 1)};

  @media (max-width: 720px) {
    -webkit-mask-position: ${({ $depth }) => ($depth === 'distant' ? '17% top' : '34% top')};
    inset-inline: -22%;
    mask-position: ${({ $depth }) => ($depth === 'distant' ? '17% top' : '34% top')};
  }
`;

const ForegroundMountain = styled.img`
  bottom: -1px;
  height: calc(100% + 1px);
  left: 0;
  max-width: none;
  object-fit: cover;
  object-position: 50% top;
  pointer-events: none;
  position: absolute;
  width: 100%;
  z-index: 3;

  @media (max-width: 720px) {
    object-position: 23% top;
  }
`;

const FooterInner = styled.div`
  background: ${theme.colors.ink};
  padding: clamp(38px, 4.8vw, 68px) 24px 36px;
`;

const FooterContent = styled.div`
  align-items: center;
  display: grid;
  gap: clamp(40px, 6vw, 88px);
  grid-template-columns: minmax(250px, 0.8fr) minmax(0, 1.45fr);
  margin: 0 auto;
  max-width: ${theme.pageWidth};

  @media (max-width: 900px) {
    align-items: start;
    gap: 34px;
    grid-template-columns: 1fr;
  }
`;

const FooterBrand = styled.div`
  display: grid;
  gap: 12px;
  justify-items: start;
`;

const BrandLink = styled(Link)`
  align-items: center;
  border-radius: ${theme.radii.small};
  display: inline-flex;
  gap: 14px;
  min-height: 48px;
  padding: 3px 4px 3px 0;
  text-decoration: none;

  &:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 4px;
  }
`;

const BrandMark = styled.img`
  filter: brightness(0) invert(1);
  height: auto;
  opacity: 0.94;
  width: 78px;

  @media (max-width: 480px) {
    width: 68px;
  }
`;

const BrandName = styled.span`
  color: #fff;
  font-size: clamp(1.05rem, 1.4vw, 1.25rem);
  font-weight: 800;
  letter-spacing: 0.13em;
  line-height: 1.2;
  text-transform: uppercase;
`;

const FooterCopy = styled.p`
  color: rgba(255, 255, 255, 0.72);
  font-size: 0.9rem;
  line-height: 1.65;
  margin: 0;
  max-width: 330px;
`;

const TranslationDisclosure = styled.p`
  border-left: 2px solid rgba(255, 255, 255, 0.3);
  color: rgba(255, 255, 255, 0.62);
  font-size: 0.78rem;
  line-height: 1.55;
  margin: 4px 0 0;
  max-width: 330px;
  padding-left: 10px;
`;

const FooterLinks = styled.nav`
  display: grid;
  gap: 18px;
  justify-self: end;

  ul {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 4px 22px;
    justify-content: flex-end;
    list-style: none;
    margin: 0;
    padding: 0;
  }

  a,
  button {
    align-items: center;
    appearance: none;
    background: transparent;
    border: 0;
    border-radius: ${theme.radii.small};
    color: inherit;
    cursor: pointer;
    display: inline-flex;
    justify-content: center;
    line-height: 1.35;
    min-height: 44px;
    padding: 8px 2px;
    text-align: center;
    text-decoration: underline;
    text-decoration-color: transparent;
    text-decoration-thickness: 1px;
    text-underline-offset: 5px;
    transition:
      color 160ms ease,
      text-decoration-color 160ms ease;
  }

  a:hover,
  button:hover {
    color: #fff;
    text-decoration-color: currentColor;
  }

  a:focus-visible,
  button:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 3px;
    text-decoration-color: currentColor;
  }

  @media (prefers-reduced-motion: reduce) {
    a,
    button {
      transition: none;
    }
  }

  @media (max-width: 900px) {
    justify-self: stretch;

    ul {
      justify-content: flex-start;
    }
  }
`;

const PrimaryLinks = styled.ul`
  color: #fff;
  font-size: 0.96rem;
  font-weight: 750;

  @media (max-width: 520px) {
    && {
      display: grid;
      gap: 2px 18px;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    a {
      justify-content: flex-start;
      text-align: left;
    }
  }
`;

const UtilityLinks = styled.ul`
  color: rgba(255, 255, 255, 0.7);
  font-size: 0.87rem;
  font-weight: 650;

  @media (max-width: 520px) {
    && {
      align-items: flex-start;
      column-gap: 18px;
    }

    a,
    button {
      justify-content: flex-start;
      text-align: left;
    }
  }
`;

export function Footer() {
  const { t } = useI18n();

  return (
    <FooterFrame>
      <MountainTransition aria-hidden="true">
        <AtmosphericMountain $depth="distant" />
        <AtmosphericMountain $depth="middle" />
        <ForegroundMountain
          src="/images/footerv3.png"
          alt=""
          width="4317"
          height="571"
          loading="lazy"
          decoding="async"
        />
      </MountainTransition>
      <FooterInner>
        <FooterContent>
          <FooterBrand>
            <BrandLink to="/" aria-label="Lofoten Peaks">
              <BrandMark src="/images/lofoten-peaks-logo.svg" alt="" width="183" height="100" aria-hidden="true" />
              <BrandName>Lofoten Peaks</BrandName>
            </BrandLink>
            <FooterCopy>{t('navigation.independentGuide')}</FooterCopy>
            <TranslationDisclosure>{t('navigation.aiTranslationDisclosure')}</TranslationDisclosure>
          </FooterBrand>

          <FooterLinks aria-label={t('navigation.footer')}>
            <PrimaryLinks>
              <li>
                <Link to="/mountains">{t('navigation.hikes')}</Link>
              </li>
              <li>
                <Link to="/map">{t('navigation.map')}</Link>
              </li>
              <li>
                <Link to="/community">{t('navigation.community')}</Link>
              </li>
              <li>
                <Link to="/terms#hiking-safety">{t('navigation.safety')}</Link>
              </li>
            </PrimaryLinks>
            <UtilityLinks>
              <li>
                <Link to="/#about">{t('navigation.about')}</Link>
              </li>
              <li>
                <a href="mailto:contact@lofotenpeaks.no">{t('navigation.contact')}</a>
              </li>
              <li>
                <Link to="/privacy">{t('navigation.privacy')}</Link>
              </li>
              <li>
                <Link to="/terms">{t('navigation.terms')}</Link>
              </li>
              <li>
                <button type="button" onClick={openCookieSettings}>
                  {t('navigation.cookies')}
                </button>
              </li>
            </UtilityLinks>
          </FooterLinks>
        </FooterContent>
      </FooterInner>
    </FooterFrame>
  );
}
