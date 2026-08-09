import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { theme } from '../../../styles/theme.js';

export const CommunityPageFrame = styled.div`
  min-width: 0;
`;

export const CommunityHero = styled.section`
  background: ${theme.colors.ink};
  color: ${theme.colors.surface};
`;

export const CommunityHeroInner = styled.div`
  display: grid;
  gap: 22px;
  margin: 0 auto;
  max-width: ${theme.pageWidth};
  padding: 58px 24px 64px;

  h1 {
    font-size: clamp(2.25rem, 6vw, 4.5rem);
    line-height: 1;
    margin: 0;
    max-width: 760px;
  }

  p {
    color: rgba(255, 255, 255, 0.78);
    font-size: 1.08rem;
    line-height: 1.65;
    margin: 0;
    max-width: 650px;
  }

  @media (max-width: 640px) {
    padding: 42px 20px 48px;
  }
`;

export const CommunityContent = styled.div`
  display: grid;
  gap: 48px;
  margin: 0 auto;
  max-width: ${theme.pageWidth};
  padding: 48px 24px 16px;

  @media (max-width: 640px) {
    gap: 36px;
    padding: 36px 16px 8px;
  }
`;

export const CommunitySection = styled.section`
  display: grid;
  gap: 20px;
  min-width: 0;
`;

export const CommunitySectionHeader = styled.div`
  align-items: end;
  display: flex;
  flex-wrap: wrap;
  gap: 12px 24px;
  justify-content: space-between;

  h1,
  h2,
  h3,
  p {
    margin: 0;
  }

  h1,
  h2 {
    font-size: clamp(1.65rem, 4vw, 2.35rem);
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.6;
    margin-top: 7px;
    max-width: 680px;
  }
`;

export const CommunityActions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;

export const PrimaryAction = styled(Link)`
  align-items: center;
  background: ${theme.colors.forest};
  border: 1px solid ${theme.colors.forest};
  border-radius: ${theme.radii.small};
  color: ${theme.colors.surface};
  display: inline-flex;
  font-weight: 800;
  gap: 8px;
  justify-content: center;
  min-height: 46px;
  padding: 11px 16px;
  text-decoration: none;

  &:hover {
    background: #285f50;
  }

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }
`;

export const SecondaryAction = styled(PrimaryAction)`
  background: transparent;
  border-color: ${({ $onDark }) => ($onDark ? 'rgba(255, 255, 255, 0.56)' : theme.colors.line)};
  color: ${({ $onDark }) => ($onDark ? theme.colors.surface : theme.colors.ink)};

  &:hover {
    background: ${({ $onDark }) => ($onDark ? 'rgba(255, 255, 255, 0.1)' : theme.colors.surface)};
  }
`;

export const Button = styled.button`
  align-items: center;
  background: ${({ $secondary, $danger }) =>
    $secondary || $danger ? 'transparent' : theme.colors.forest};
  border: 1px solid ${({ $danger, $secondary }) =>
    $danger ? '#cfaa92' : $secondary ? theme.colors.line : theme.colors.forest};
  border-radius: ${theme.radii.small};
  color: ${({ $secondary, $danger }) =>
    $danger ? theme.colors.warning : $secondary ? theme.colors.ink : theme.colors.surface};
  cursor: pointer;
  display: inline-flex;
  font-weight: 800;
  gap: 7px;
  justify-content: center;
  min-height: 44px;
  padding: 9px 14px;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.58;
  }

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }
`;

export const CommunityCard = styled.article`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  min-width: 0;
  padding: 22px;

  @media (max-width: 640px) {
    padding: 18px;
  }
`;

export const CommunityList = styled.div`
  display: grid;
  gap: 12px;
`;

export const Field = styled.label`
  display: grid;
  gap: 7px;
  min-width: 0;

  > span {
    font-size: 0.9rem;
    font-weight: 800;
  }

  small {
    color: ${theme.colors.muted};
    line-height: 1.45;
  }

  input,
  select,
  textarea {
    background: ${theme.colors.surface};
    border: 1px solid ${theme.colors.line};
    border-radius: ${theme.radii.small};
    color: ${theme.colors.ink};
    min-height: 46px;
    padding: 11px 12px;
    width: 100%;

    &:focus-visible {
      border-color: ${theme.colors.fjord};
      outline: 3px solid rgba(36, 95, 130, 0.2);
      outline-offset: 1px;
    }
  }

  textarea {
    line-height: 1.6;
    min-height: 190px;
    resize: vertical;
  }
`;

export const StatusMessage = styled.p`
  background: ${({ $error }) => ($error ? '#f7ede6' : '#eaf3ef')};
  border: 1px solid ${({ $error }) => ($error ? '#dfc4af' : '#bdd7cd')};
  border-radius: ${theme.radii.small};
  color: ${({ $error }) => ($error ? theme.colors.warning : theme.colors.forest)};
  font-weight: 700;
  line-height: 1.5;
  margin: 0;
  padding: 12px 14px;
`;

export const EmptyState = styled.div`
  background: ${theme.colors.surface};
  border: 1px dashed ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  display: grid;
  gap: 12px;
  justify-items: start;
  padding: 28px;

  h2,
  h3,
  p {
    margin: 0;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.6;
  }
`;

