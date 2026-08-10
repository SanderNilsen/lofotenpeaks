import { HelpCircle, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styled from 'styled-components';
import {
  DIFFICULTY_LEVELS,
  getLocalizedDifficultyDefinition,
} from '../../lib/difficulty.js';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { theme } from '../../styles/theme.js';
import { DifficultyBadge } from './Badge.jsx';

const Trigger = styled.button`
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: ${theme.radii.small};
  color: ${({ $onDark }) => ($onDark ? theme.colors.surface : theme.colors.forest)};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: ${({ $compact }) => ($compact ? '0.82rem' : '0.9rem')};
  font-weight: 800;
  gap: 6px;
  justify-content: center;
  min-height: ${({ $compact }) => ($compact ? '30px' : '44px')};
  padding: ${({ $compact }) => ($compact ? '4px 2px' : '8px 4px')};
  text-decoration: underline;
  text-underline-offset: 3px;

  &:hover {
    text-decoration-thickness: 2px;
  }

  &:focus-visible {
    outline: 3px solid ${({ $onDark }) => ($onDark ? theme.colors.surface : theme.colors.fjord)};
    outline-offset: 3px;
  }

  @media (max-width: 640px) {
    min-height: 44px;
  }
`;

const Backdrop = styled.div`
  background: rgba(18, 24, 23, 0.68);
  inset: 0;
  position: fixed;
  z-index: 2400;
`;

const DialogScroller = styled.div`
  align-items: start;
  display: flex;
  inset: 0;
  justify-content: center;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: max(24px, 6vh) 24px;
  position: absolute;

  @media (max-width: 640px) {
    padding: max(56px, 10dvh) 0 0;
  }
`;

const Dialog = styled.section`
  background: ${theme.colors.background};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  box-shadow: ${theme.shadow};
  color: ${theme.colors.ink};
  max-width: 760px;
  width: 100%;

  @media (max-width: 640px) {
    border-bottom: 0;
    border-left: 0;
    border-radius: ${theme.radii.medium} ${theme.radii.medium} 0 0;
    border-right: 0;
  }
`;

const DialogHeader = styled.header`
  align-items: start;
  background: ${theme.colors.surface};
  border-bottom: 1px solid ${theme.colors.line};
  display: flex;
  gap: 20px;
  justify-content: space-between;
  padding: 24px 26px;

  h2 {
    font-size: 1.65rem;
    line-height: 1.2;
    margin: 0;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.55;
    margin: 7px 0 0;
    max-width: 580px;
  }

  @media (max-width: 640px) {
    padding: 20px 18px;

    h2 {
      font-size: 1.4rem;
    }
  }
`;

const CloseButton = styled.button`
  align-items: center;
  background: ${theme.colors.background};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.small};
  color: ${theme.colors.ink};
  cursor: pointer;
  display: inline-flex;
  flex: 0 0 auto;
  height: 44px;
  justify-content: center;
  width: 44px;

  &:hover {
    background: #e8e6e1;
  }

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 2px;
  }
`;

const DialogBody = styled.div`
  padding: 8px 26px 28px;

  @media (max-width: 640px) {
    padding: 4px 18px calc(24px + env(safe-area-inset-bottom));
  }
`;

const Level = styled.article`
  border-top: 1px solid ${theme.colors.line};
  padding: 20px 0;

  &:first-child {
    border-top: 0;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.58;
    margin: 9px 0 0;
  }

  strong {
    color: ${theme.colors.ink};
  }
`;

const LevelHeading = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;

  h3 {
    font-size: 1.08rem;
    margin: 0;
  }
`;

const CurrentRating = styled.span`
  color: ${theme.colors.forest};
  font-size: 0.78rem;
  font-weight: 850;
`;

const Method = styled.aside`
  background: ${theme.colors.surface};
  border-left: 4px solid ${theme.colors.forest};
  margin-top: 8px;
  padding: 16px 18px;

  h3 {
    font-size: 1rem;
    margin: 0;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.58;
    margin: 8px 0 0;
  }
`;

const focusableSelector =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function DifficultyGuideDialog({ compact = false, currentDifficulty, onDark = false }) {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef(null);
  const closeRef = useRef(null);
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const focusableElements = [...(dialogRef.current?.querySelectorAll(focusableSelector) ?? [])];
      const firstElement = focusableElements[0];
      const lastElement = focusableElements.at(-1);

      if (!firstElement || !lastElement) {
        event.preventDefault();
        return;
      }

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      triggerRef.current?.focus();
    };
  }, [isOpen]);

  const dialog = isOpen ? (
    <Backdrop>
      <DialogScroller
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            setIsOpen(false);
          }
        }}
      >
        <Dialog
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
        >
          <DialogHeader>
            <div>
              <h2 id={titleId}>{t('difficulty.guide.trigger')}</h2>
              <p id={descriptionId}>{t('difficulty.guide.intro')}</p>
            </div>
            <CloseButton
              ref={closeRef}
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label={t('difficulty.guide.close')}
            >
              <X size={21} aria-hidden="true" />
            </CloseButton>
          </DialogHeader>
          <DialogBody>
            {DIFFICULTY_LEVELS.map((level) => {
              const definition = getLocalizedDifficultyDefinition(level, t);
              const isCurrent = currentDifficulty === level;

              return (
                <Level key={level}>
                  <LevelHeading>
                    <DifficultyBadge difficulty={level} />
                    <h3>{definition.summary}</h3>
                    {isCurrent && <CurrentRating>{t('difficulty.guide.current')}</CurrentRating>}
                  </LevelHeading>
                  <p>{definition.description}</p>
                  <p>{definition.advice}</p>
                </Level>
              );
            })}
            <Method>
              <h3>{t('difficulty.guide.guidanceTitle')}</h3>
              <p>{t('difficulty.guide.method')}</p>
              <p>{t('difficulty.guide.note')}</p>
            </Method>
          </DialogBody>
        </Dialog>
      </DialogScroller>
    </Backdrop>
  ) : null;

  return (
    <>
      <Trigger
        ref={triggerRef}
        type="button"
        $compact={compact}
        $onDark={onDark}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
      >
        <HelpCircle size={compact ? 15 : 17} aria-hidden="true" />
        {t('difficulty.guide.trigger')}
      </Trigger>
      {typeof document !== 'undefined' && dialog ? createPortal(dialog, document.body) : null}
    </>
  );
}
