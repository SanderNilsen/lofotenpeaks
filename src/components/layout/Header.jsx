import { Globe2, Map, Menu, ShieldCheck, UserCircle, UsersRound, X } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import styled, { css, keyframes } from 'styled-components';
import { getLanguageSwitchHref } from '../../i18n/config.js';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { getIsAdmin } from '../../lib/supabase/api.js';
import { theme } from '../../styles/theme.js';
import { useAuth } from '../../features/auth/AuthProvider.jsx';

const MOBILE_NAV_BREAKPOINT = 1180;

const HeaderFrame = styled.header`
  position: sticky;
  top: 0;
  z-index: 20;
  border-bottom: 1px solid
    ${({ $scrolled }) => ($scrolled ? 'rgba(48, 48, 50, 0.14)' : 'rgba(48, 48, 50, 0.08)')};
  background: ${({ $scrolled }) =>
    $scrolled ? 'rgba(241, 240, 237, 0.98)' : 'rgba(241, 240, 237, 0.93)'};
  box-shadow: ${({ $scrolled }) =>
    $scrolled ? '0 8px 24px rgba(38, 40, 36, 0.08)' : '0 1px 0 rgba(255, 255, 255, 0.5)'};
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  transition:
    background-color 180ms ease,
    border-color 180ms ease,
    box-shadow 180ms ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const HeaderInner = styled.div`
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: min(100%, ${theme.pageWidth});
  min-height: 78px;
  margin: 0 auto;
  padding: 0 24px;
  gap: 24px;

  @media (max-width: ${MOBILE_NAV_BREAKPOINT}px) {
    min-height: 68px;
    padding: 0 18px;
  }
`;

const Brand = styled(NavLink)`
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  min-height: 48px;
  gap: 11px;
  border-radius: ${theme.radii.small};
  color: ${theme.colors.ink};
  text-decoration: none;

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }
`;

const Logo = styled.img`
  display: block;
  width: 76px;
  height: 44px;
  object-fit: contain;

  @media (max-width: ${MOBILE_NAV_BREAKPOINT}px) {
    width: 64px;
    height: 38px;
  }
`;

const BrandText = styled.span`
  font-size: 1.04rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  white-space: nowrap;

  @media (max-width: 420px) {
    font-size: 0.94rem;
  }
`;

const Nav = styled.nav`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-width: 0;
  gap: 2px;

  > a {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    padding: 9px 10px;
    gap: 7px;
    border-radius: ${theme.radii.small};
    color: ${theme.colors.ink};
    font-size: 0.9rem;
    font-weight: 700;
    line-height: 1.2;
    text-decoration: none;
    white-space: nowrap;
    transition:
      color 160ms ease,
      background-color 160ms ease,
      border-color 160ms ease;
  }

  > a:not([data-variant='account'])::after {
    position: absolute;
    right: 10px;
    bottom: 5px;
    left: 10px;
    height: 2px;
    border-radius: 999px;
    background: ${theme.colors.forest};
    content: '';
    transform: scaleX(0);
    transition: transform 160ms ease;
  }

  > a:hover,
  > a.active {
    background: rgba(255, 255, 255, 0.62);
  }

  > a.active::after {
    transform: scaleX(1);
  }

  > a:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 2px;
  }

  > a[data-variant='account'] {
    --ring-shadow: ${theme.colors.background};
    margin-left: 5px;
    padding-right: 13px;
    padding-left: 13px;
    border: 1px solid rgba(48, 48, 50, 0.24);
  }

  > a[data-variant='account']:hover,
  > a[data-variant='account'].active {
    --ring-shadow: ${theme.colors.ink};
    border-color: ${theme.colors.ink};
    background: ${theme.colors.ink};
    color: ${theme.colors.surface};
  }

  @media (max-width: ${MOBILE_NAV_BREAKPOINT}px) {
    position: fixed;
    z-index: 4;
    top: 68px;
    right: 0;
    left: 0;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    max-height: calc(100dvh - 68px);
    padding: 14px max(20px, calc((100vw - 620px) / 2)) 26px;
    gap: 0;
    overflow-y: auto;
    border-bottom: 1px solid rgba(48, 48, 50, 0.14);
    background: rgba(241, 240, 237, 0.99);
    box-shadow: 0 18px 38px rgba(38, 40, 36, 0.14);
    opacity: ${({ $open }) => ($open ? 1 : 0)};
    pointer-events: ${({ $open }) => ($open ? 'auto' : 'none')};
    transform: translateY(${({ $open }) => ($open ? '0' : '-10px')});
    visibility: ${({ $open }) => ($open ? 'visible' : 'hidden')};
    transition:
      opacity 180ms ease,
      transform 180ms ease,
      visibility 180ms ease;

    > a {
      justify-content: flex-start;
      min-height: 52px;
      padding: 13px 8px;
      border-bottom: 1px solid rgba(48, 48, 50, 0.1);
      border-radius: 0;
      font-size: 1rem;
    }

    > a:not([data-variant='account'])::after {
      right: auto;
      bottom: 0;
      left: 8px;
      width: 42px;
    }

    > a[data-variant='account'] {
      justify-content: center;
      margin: 12px 0 2px;
      border: 1px solid rgba(48, 48, 50, 0.24);
      border-radius: ${theme.radii.small};
      background: rgba(255, 255, 255, 0.58);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    > a,
    > a::after {
      transition: none;
    }
  }
`;

const drawTrail = keyframes`
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: 0; }
`;

const unfoldMap = keyframes`
  from { transform: scaleX(0.12) skewY(24deg); }
  to { transform: none; }
`;

const popPerson = keyframes`
  from { transform: scale(0.55); }
  65% { transform: scale(1.12); }
  to { transform: scale(1); }
`;

const revealCompanion = keyframes`
  from { opacity: 0; transform: translateX(-5px); }
  to { opacity: 1; transform: translateX(0); }
`;

// Project a half-turn around the vertical axis, keeping the stroke visible edge-on.
const flipAccountRing = keyframes`
  from { transform: scaleX(1); animation-timing-function: ease-in; }
  /* Skip zero scale so the browser still paints the ring at the midpoint. */
  49% { transform: scaleX(0.04); animation-timing-function: step-end; }
  51% { transform: scaleX(-0.04); animation-timing-function: ease-out; }
  to { transform: scaleX(-1); }
`;

const ringDepth = keyframes`
  0%, 100% { opacity: 0; }
  25%, 75% { opacity: 1; }
`;

const recedeRing = keyframes`
  0%, 100% { opacity: 1; }
  25%, 75% { opacity: 0.4; }
`;

const animateIcon = css`
  .trail {
    animation: ${drawTrail} 550ms ease-out;
  }

  .map-wing {
    animation: ${unfoldMap} 420ms cubic-bezier(0.2, 0.7, 0.3, 1);
  }

  .lucide-users-round {
    animation: ${popPerson} 380ms ease-out;
  }

  .lucide-users-round path:last-child {
    animation: ${revealCompanion} 280ms 140ms ease-out backwards;
  }

  .lucide-shield-check {
    fill: ${theme.colors.forest};
    stroke: ${theme.colors.forest};
  }

  .lucide-shield-check path:last-child {
    stroke: ${theme.colors.surface};
  }

  .lucide-circle-user circle:first-of-type,
  .ring-front {
    transform-origin: center;
    animation: ${flipAccountRing} 680ms ease-in-out;
  }

  .ring-front {
    animation-name: ${flipAccountRing}, ${ringDepth};
  }

  .lucide-circle-user circle:first-of-type {
    animation-name: ${flipAccountRing}, ${recedeRing};
  }
`;

const NavIcon = styled.span`
  display: inline-grid;
  width: 17px;
  height: 17px;

  svg {
    grid-area: 1 / 1;
    width: 17px;
    height: 17px;
    stroke-width: 1.9;
  }

  .lucide-circle-user circle:first-of-type,
  .ring-front path {
    vector-effect: non-scaling-stroke;
    stroke-width: 1.35px;
  }

  .ring-front {
    opacity: 0;
  }

  .ring-front path:first-child {
    stroke: var(--ring-shadow);
    stroke-width: 3px;
  }

  .trail {
    stroke-dasharray: 1;
    stroke-width: 1.75;
  }

  /* The folds in Lucide's 24-unit map sit at x=9 and x=15. */
  .map-left {
    clip-path: inset(0 62.5% 0 0);
    transform-origin: 37.5% center;
  }

  .map-center {
    clip-path: inset(0 34%);
  }

  .map-right {
    clip-path: inset(0 0 0 62.5%);
    transform-origin: 62.5% center;
  }

  .lucide-shield-check {
    fill: transparent;
    stroke: ${theme.colors.ink};
  }

  .lucide-shield-check path:last-child {
    fill: none;
    stroke: ${theme.colors.ink};
  }

  @media (prefers-reduced-motion: no-preference) {
    svg, .lucide-shield-check path {
      transition: fill 240ms ease, stroke 240ms ease, transform 220ms ease;
    }

    a:focus-visible > & {
      ${animateIcon}
    }

    @media (hover: hover) {
      a:hover > & {
        ${animateIcon}
      }
    }
  }
`;

const LanguageSwitcher = styled.div`
  display: inline-flex;
  align-items: center;
  margin-left: 8px;
  padding-left: 10px;
  gap: 3px;
  border-left: 1px solid rgba(48, 48, 50, 0.14);

  > svg {
    width: 16px;
    height: 16px;
    margin-right: 2px;
    color: ${theme.colors.muted};
    stroke-width: 1.9;
  }

  @media (prefers-reduced-motion: no-preference) {
    > svg {
      transition: transform 240ms ease-out;
    }

    &:has(a:focus-visible) > svg {
      transform: rotate(20deg);
    }

    @media (hover: hover) {
      &:has(a:hover) > svg {
        transform: rotate(20deg);
      }
    }
  }

  @media (max-width: ${MOBILE_NAV_BREAKPOINT}px) {
    justify-content: flex-start;
    min-height: 55px;
    margin: 10px 0 0;
    padding: 13px 8px 0;
    border-top: 1px solid rgba(48, 48, 50, 0.1);
    border-left: 0;
  }
`;

const LanguageOption = styled.a`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 48px;
  min-height: 36px;
  padding: 7px 8px;
  border-radius: ${theme.radii.small};
  color: ${theme.colors.muted};
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-decoration: none;
  transition:
    background-color 160ms ease,
    color 160ms ease;

  &:hover {
    background: rgba(255, 255, 255, 0.62);
    color: ${theme.colors.ink};
  }

  &[aria-current='true'] {
    background: ${theme.colors.ink};
    color: ${theme.colors.surface};
  }

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 2px;
  }

  @media (max-width: ${MOBILE_NAV_BREAKPOINT}px) {
    min-width: 64px;
    min-height: 44px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const MenuButton = styled.button`
  display: none;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  padding: 0;
  border: 1px solid rgba(48, 48, 50, 0.18);
  border-radius: ${theme.radii.small};
  background: rgba(255, 255, 255, 0.52);
  color: ${theme.colors.ink};
  cursor: pointer;
  transition:
    background-color 160ms ease,
    border-color 160ms ease;

  svg {
    width: 22px;
    height: 22px;
  }

  &:hover {
    border-color: rgba(48, 48, 50, 0.34);
    background: rgba(255, 255, 255, 0.82);
  }

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 2px;
  }

  @media (max-width: ${MOBILE_NAV_BREAKPOINT}px) {
    display: inline-flex;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const MenuBackdrop = styled.button`
  position: fixed;
  z-index: 1;
  top: 68px;
  right: 0;
  bottom: 0;
  left: 0;
  display: none;
  padding: 0;
  border: 0;
  background: rgba(28, 31, 29, 0.22);
  cursor: default;
  opacity: ${({ $open }) => ($open ? 1 : 0)};
  pointer-events: ${({ $open }) => ($open ? 'auto' : 'none')};
  visibility: ${({ $open }) => ($open ? 'visible' : 'hidden')};
  transition:
    opacity 180ms ease,
    visibility 180ms ease;

  @media (max-width: ${MOBILE_NAV_BREAKPOINT}px) {
    display: block;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export function Header() {
  const { isConfigured, user } = useAuth();
  const { locale, t } = useI18n();
  const { hash, pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const menuButtonRef = useRef(null);
  const navRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [hash, pathname]);

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 16);

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    const firstLink = navRef.current?.querySelector('a[href]');
    const focusFrame = window.requestAnimationFrame(() => firstLink?.focus());
    document.body.style.overflow = 'hidden';

    const closeAndRestoreFocus = () => {
      setMenuOpen(false);
      window.requestAnimationFrame(() => menuButtonRef.current?.focus());
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeAndRestoreFocus();
        return;
      }

      if (event.key !== 'Tab') return;

      const links = Array.from(navRef.current?.querySelectorAll('a[href]') ?? []);
      if (!links.length || !menuButtonRef.current) return;

      const first = links[0];
      const last = links[links.length - 1];
      const activeElement = document.activeElement;

      if (!event.shiftKey && activeElement === menuButtonRef.current) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && activeElement === first) {
        event.preventDefault();
        menuButtonRef.current.focus();
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        menuButtonRef.current.focus();
      } else if (event.shiftKey && activeElement === menuButtonRef.current) {
        event.preventDefault();
        last.focus();
      }
    };

    const handleResize = () => {
      if (window.innerWidth > MOBILE_NAV_BREAKPOINT) setMenuOpen(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!isConfigured || !user) {
      setIsAdmin(false);
      return undefined;
    }

    let isMounted = true;

    getIsAdmin()
      .then((value) => {
        if (isMounted) setIsAdmin(value);
      })
      .catch(() => {
        if (isMounted) setIsAdmin(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isConfigured, user]);

  const closeMenuAndRestoreFocus = () => {
    setMenuOpen(false);
    window.requestAnimationFrame(() => menuButtonRef.current?.focus());
  };

  return (
    <HeaderFrame $scrolled={isScrolled}>
      <HeaderInner>
        <Brand to="/" onClick={() => setMenuOpen(false)}>
          <Logo src="/images/lofoten-peaks-logo.svg" alt={t('navigation.logoAlt')} width="76" height="44" />
          <BrandText>Lofoten Peaks</BrandText>
        </Brand>
        <Nav id="main-navigation" ref={navRef} $open={menuOpen} aria-label={t('navigation.main')}>
          <NavLink to="/mountains" onClick={() => setMenuOpen(false)}>
            <NavIcon aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round">
                <polyline className="trail" pathLength="1" points="3,19 8,11 10.5,14 14,8 17,12.5 21,19" />
              </svg>
            </NavIcon>
            {t('navigation.hikes')}
          </NavLink>
          <NavLink to="/map" onClick={() => setMenuOpen(false)}>
            <NavIcon aria-hidden="true">
              <Map className="map-wing map-left" />
              <Map className="map-center" />
              <Map className="map-wing map-right" />
            </NavIcon>
            {t('navigation.map')}
          </NavLink>
          <NavLink to="/community" onClick={() => setMenuOpen(false)}>
            <NavIcon aria-hidden="true"><UsersRound /></NavIcon>
            {t('navigation.community')}
          </NavLink>
          <NavLink to="/terms#hiking-safety" onClick={() => setMenuOpen(false)}>
            <NavIcon aria-hidden="true"><ShieldCheck /></NavIcon>
            {t('navigation.safety')}
          </NavLink>
          <NavLink to="/account" data-variant="account" onClick={() => setMenuOpen(false)}>
            <NavIcon aria-hidden="true">
              <UserCircle>
                <g className="ring-front">
                  <path d="M12 2a10 10 0 0 1 0 20" />
                  <path d="M12 2a10 10 0 0 1 0 20" />
                </g>
              </UserCircle>
            </NavIcon>
            {user ? t('navigation.profile') : t('navigation.account')}
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" onClick={() => setMenuOpen(false)}>
              <NavIcon aria-hidden="true"><ShieldCheck /></NavIcon>
              {t('navigation.admin')}
            </NavLink>
          )}
          <LanguageSwitcher role="group" aria-label={t('language.label')}>
            <Globe2 aria-hidden="true" />
            <LanguageOption href={getLanguageSwitchHref('nb')} lang="nb" hrefLang="nb" aria-current={locale === 'nb' ? 'true' : undefined} onClick={() => window.localStorage.setItem('lofoten-peaks-locale', 'nb')}>
              {t('language.norwegian')}
            </LanguageOption>
            <LanguageOption href={getLanguageSwitchHref('en')} lang="en" hrefLang="en" aria-current={locale === 'en' ? 'true' : undefined} onClick={() => window.localStorage.setItem('lofoten-peaks-locale', 'en')}>
              {t('language.english')}
            </LanguageOption>
          </LanguageSwitcher>
        </Nav>
        <MenuButton ref={menuButtonRef} aria-label={menuOpen ? t('navigation.closeMenu') : t('navigation.openMenu')} aria-controls="main-navigation" aria-expanded={menuOpen} type="button" onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </MenuButton>
      </HeaderInner>
      <MenuBackdrop type="button" $open={menuOpen} aria-label={t('navigation.closeMenu')} aria-hidden={!menuOpen} tabIndex={-1} onClick={closeMenuAndRestoreFocus} />
    </HeaderFrame>
  );
}
