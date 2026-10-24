import styled from 'styled-components';
import { Link } from 'react-router-dom';
import { theme } from '../../styles/theme.js';

const Page = styled.section`
  margin: 0 auto;
  max-width: ${theme.pageWidth};
  padding: 42px 24px 80px;

  @media (max-width: 640px) {
    padding: 30px 16px 64px;
  }
`;

const Header = styled.header`
  align-items: end;
  display: flex;
  gap: 28px;
  justify-content: space-between;
  margin-bottom: 26px;

  h1 {
    font-size: clamp(2.3rem, 4vw, 3.25rem);
    line-height: 1.08;
    margin: 0;
    overflow-wrap: anywhere;
  }

  > div {
    min-width: 0;
  }

  > div > p:not(:first-child) {
    color: ${theme.colors.muted};
    line-height: 1.6;
    margin: 10px 0 0;
    max-width: 650px;
  }

  @media (max-width: 820px) {
    align-items: start;
    flex-direction: column;
    gap: 20px;
  }
`;

const Eyebrow = styled.p`
  align-items: center;
  color: ${theme.colors.forest};
  display: flex;
  font-size: 0.76rem;
  font-weight: 900;
  gap: 7px;
  margin: 0 0 10px !important;
  text-transform: uppercase;
`;

const AdminStats = styled.dl`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  display: grid;
  flex: 0 0 auto;
  grid-template-columns: repeat(3, minmax(76px, 1fr));
  margin: 0;

  div {
    display: grid;
    gap: 2px;
    min-width: 82px;
    padding: 12px 15px;
  }

  div + div {
    border-left: 1px solid ${theme.colors.line};
  }

  dt {
    color: ${theme.colors.muted};
    font-size: 0.68rem;
    font-weight: 800;
    order: 2;
    text-transform: uppercase;
  }

  dd {
    color: ${theme.colors.ink};
    font-size: 1.25rem;
    font-weight: 900;
    line-height: 1;
    margin: 0;
  }

  @media (max-width: 460px) {
    width: 100%;

    div {
      min-width: 0;
      padding: 11px 10px;
    }
  }
`;

const AdminLayout = styled.div`
  align-items: start;
  display: grid;
  gap: 22px;
  grid-template-columns: minmax(270px, 310px) minmax(0, 1fr);

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const WorkspaceTabs = styled.div`
  border-bottom: 1px solid ${theme.colors.line};
  display: flex;
  gap: 4px;
  margin-bottom: 24px;
  overflow-x: auto;

  button {
    align-items: center;
    background: transparent;
    border: 0;
    border-bottom: 3px solid transparent;
    color: ${theme.colors.muted};
    cursor: pointer;
    display: inline-flex;
    flex: 0 0 auto;
    font: inherit;
    font-weight: 850;
    gap: 7px;
    min-height: 48px;
    padding: 10px 14px;
  }

  button[aria-selected='true'] {
    border-bottom-color: ${theme.colors.forest};
    color: ${theme.colors.ink};
  }

  button:focus-visible {
    border-radius: ${theme.radii.small} ${theme.radii.small} 0 0;
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: -3px;
  }
`;

const Panel = styled.section`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  display: grid;
  gap: 18px;
  padding: 24px;

  > * {
    min-width: 0;
  }

  h2 {
    align-items: center;
    display: flex;
    font-size: 1.25rem;
    gap: 8px;
    margin: 0;
  }

  @media (max-width: 640px) {
    padding: 20px;
  }
`;

const ModerationPanel = styled(Panel)`
  padding: 28px;

  @media (max-width: 640px) {
    padding: 20px;
  }
`;

const GuidePanel = styled(Panel)`
  align-content: start;
  grid-template-rows: auto auto auto minmax(0, 1fr);
  height: calc(100vh - 104px);
  min-height: 0;
  overflow: hidden;
  position: sticky;
  top: 86px;

  @media (max-width: 900px) {
    height: auto;
    overflow: visible;
    position: static;
  }
`;

const EditorPanel = styled(Panel)`
  display: block;
  min-width: 0;
  overflow: visible;
  padding: 0;
  scroll-margin-top: 92px;
`;

const ToolRow = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: space-between;
`;

const GuideTools = styled.div`
  display: grid;
  gap: 12px;
`;

const GuideStatus = styled.div`
  display: grid;
  gap: 8px;

  &:empty {
    display: none;
  }
`;

const SearchField = styled.label`
  display: grid;
  gap: 6px;
  position: relative;

  > span {
    color: ${theme.colors.muted};
    font-size: 0.7rem;
    font-weight: 800;
    text-transform: uppercase;
  }

  svg {
    bottom: 13px;
    color: ${theme.colors.muted};
    left: 12px;
    pointer-events: none;
    position: absolute;
  }

  input {
    background: ${theme.colors.background};
    border: 1px solid ${theme.colors.line};
    border-radius: ${theme.radii.small};
    color: ${theme.colors.ink};
    min-height: 44px;
    padding: 10px 12px 10px 38px;
    width: 100%;
  }

  input:focus-visible {
    border-color: ${theme.colors.fjord};
    outline: 3px solid rgba(36, 95, 130, 0.2);
    outline-offset: 1px;
  }
`;

const GuideFilterRow = styled.div`
  align-items: center;
  display: flex;
  gap: 10px;
  justify-content: space-between;

  select {
    background: ${theme.colors.background};
    border: 1px solid ${theme.colors.line};
    border-radius: ${theme.radii.small};
    color: ${theme.colors.ink};
    min-height: 38px;
    padding: 7px 10px;
  }

  select:focus-visible {
    border-color: ${theme.colors.fjord};
    outline: 3px solid rgba(36, 95, 130, 0.2);
    outline-offset: 1px;
  }

  span {
    color: ${theme.colors.muted};
    font-size: 0.82rem;
    font-weight: 800;
  }
`;

const GuideList = styled.div`
  display: grid;
  gap: 8px;
  max-height: calc(100vh - 330px);
  min-height: 0;
  overflow-y: auto;
  padding-right: 3px;

  @media (max-width: 900px) {
    max-height: 380px;
  }
`;

const GuideButton = styled.button`
  background: ${({ $active }) => ($active ? '#e8f2ef' : 'transparent')};
  border: 1px solid ${({ $active }) => ($active ? theme.colors.forest : theme.colors.line)};
  border-radius: ${theme.radii.small};
  color: ${theme.colors.ink};
  cursor: pointer;
  display: grid;
  gap: 5px;
  padding: 13px;
  text-align: left;
  transition:
    background 150ms ease,
    border-color 150ms ease,
    transform 150ms ease;

  &:hover {
    background: ${({ $active }) => ($active ? '#e8f2ef' : theme.colors.background)};
    border-color: ${theme.colors.forest};
  }

  &:focus-visible {
    outline: 3px solid rgba(36, 95, 130, 0.25);
    outline-offset: 2px;
  }

  &:disabled {
    cursor: wait;
    opacity: 0.65;
    transform: none;
  }

  strong {
    font-size: 0.98rem;
  }

  > span {
    color: ${theme.colors.muted};
    font-size: 0.86rem;
    font-weight: 700;
    line-height: 1.35;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const GuideMeta = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: space-between;

  > span {
    color: ${theme.colors.muted};
    font-size: 0.78rem;
    font-weight: 800;
  }
`;

const EmptyState = styled.p`
  color: ${theme.colors.muted};
  font-weight: 700;
  line-height: 1.5;
  margin: 0;
  padding: 16px 2px;
`;

const EditorHeader = styled.div`
  align-items: start;
  display: flex;
  gap: 14px;
  justify-content: space-between;
  padding: 24px;

  h2 {
    font-size: 1.35rem;
  }

  div {
    display: grid;
    gap: 5px;
  }

  small {
    color: ${theme.colors.muted};
    font-weight: 700;
    line-height: 1.4;
  }

  @media (max-width: 680px) {
    align-items: stretch;
    flex-direction: column;
    padding: 20px 16px;
  }
`;

const SectionNav = styled.nav`
  background: rgba(255, 255, 255, 0.96);
  border-bottom: 1px solid ${theme.colors.line};
  border-top: 1px solid ${theme.colors.line};
  display: flex;
  gap: 2px;
  margin: 0px 0px 15px ;
  overflow-x: auto;
  padding: 7px 24px;
  position: sticky;
  top: 72px;
  z-index: 10;

  a {
    border: 0;
    border-bottom: 2px solid transparent;
    color: ${theme.colors.ink};
    flex: 0 0 auto;
    font-size: 0.82rem;
    font-weight: 800;
    padding: 9px 12px 7px;
    text-decoration: none;
  }

  a:hover {
    border-bottom-color: ${theme.colors.forest};
    color: ${theme.colors.forest};
  }

  a:focus-visible {
    border-radius: ${theme.radii.small};
    outline: 3px solid rgba(36, 95, 130, 0.25);
    outline-offset: 1px;
  }

  @media (max-width: 640px) {
    padding-inline: 12px;
  }
`;

const Form = styled.form`
  display: grid;
  gap: 0;
  padding: 0 24px 24px;

  @media (max-width: 640px) {
    padding: 0 16px 16px;
  }
`;

const Fieldset = styled.fieldset`
  border: 0;
  border-top: 1px solid ${theme.colors.line};
  display: grid;
  gap: 14px;
  margin: 0;
  padding: 28px 0 30px;
  scroll-margin-top: 150px;

  legend {
    font-size: 1.3rem;
    font-weight: 900;
    padding: 0px 10px 0 0;
  }

  &:disabled {
    opacity: 0.75;
  }
`;

const SectionIntro = styled.p`
  color: ${theme.colors.muted};
  font-size: 0.9rem;
  line-height: 1.5;
  margin: 0 0 4px;
  max-width: 680px;
`;

const Grid = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(2, minmax(0, 1fr));

  @media (max-width: 680px) {
    grid-template-columns: 1fr;
  }
`;

const Field = styled.label`
  display: grid;
  gap: 6px;

  span {
    color: ${theme.colors.muted};
    font-size: 0.76rem;
    font-weight: 800;
    text-transform: uppercase;
  }

  input,
  select,
  textarea {
    background: ${theme.colors.background};
    border: 1px solid ${theme.colors.line};
    border-radius: ${theme.radii.small};
    color: ${theme.colors.ink};
    min-height: 44px;
    padding: 10px 11px;
    width: 100%;
  }

  textarea {
    min-height: 130px;
    resize: vertical;
  }

  input:focus,
  select:focus,
  textarea:focus {
    border-color: ${theme.colors.fjord};
    outline: 3px solid rgba(36, 95, 130, 0.2);
    outline-offset: 1px;
  }

  small {
    color: ${theme.colors.muted};
    font-size: 0.78rem;
    font-weight: 600;
    line-height: 1.4;
  }
`;

const FullField = styled(Field)`
  grid-column: 1 / -1;
`;

const RadiusControls = styled.div`
  align-items: center;
  display: grid;
  gap: 12px;
  grid-template-columns: minmax(90px, 0.3fr) minmax(160px, 1fr);

  input[type='range'] {
    accent-color: ${theme.colors.forest};
    background: transparent;
    border: 0;
    min-height: 44px;
    padding: 0;
  }

  @media (max-width: 420px) {
    grid-template-columns: 1fr;
  }
`;

const ButtonRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;

const Button = styled.button`
  align-items: center;
  background: ${theme.colors.forest};
  border: 0;
  border-radius: ${theme.radii.small};
  color: ${theme.colors.surface};
  cursor: pointer;
  display: inline-flex;
  font-weight: 900;
  gap: 8px;
  justify-content: center;
  min-height: 44px;
  padding: 10px 14px;
  text-decoration: none;

  &:hover:not(:disabled) {
    background: #245b4e;
  }

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 2px;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.65;
  }
`;

const SecondaryButton = styled(Button)`
  background: ${theme.colors.background};
  border: 1px solid ${theme.colors.line};
  color: ${theme.colors.ink};

  &:hover:not(:disabled) {
    background: #e7e5e0;
    border-color: #bdb8ae;
  }
`;

const DangerButton = styled(SecondaryButton)`
  color: ${theme.colors.warning};
`;

const DangerZone = styled.div`
  align-items: center;
  background: #f8eee7;
  border: 1px solid #dfc4af;
  border-radius: ${theme.radii.small};
  display: flex;
  gap: 14px;
  justify-content: space-between;
  padding: 14px;

  div {
    display: grid;
    gap: 3px;
  }

  strong {
    color: ${theme.colors.warning};
  }

  span {
    color: ${theme.colors.muted};
    font-size: 0.84rem;
    line-height: 1.45;
  }

  @media (max-width: 680px) {
    align-items: stretch;
    flex-direction: column;
  }
`;

const SaveBar = styled.div`
  align-items: center;
  background: rgba(255, 255, 255, 0.97);
  border: 1px solid ${theme.colors.line};
  border-radius: 0 0 ${theme.radii.medium} ${theme.radii.medium};
  bottom: 18px;
  box-shadow: 0 -12px 24px rgba(38, 40, 36, 0.08);
  display: flex;
  gap: 14px;
  justify-content: space-between;
  margin: 22px -25px -25px;
  padding: 18px 24px;
  position: sticky;
  z-index: 12;

  &::after {
    background: ${theme.colors.background};
    content: '';
    height: 18px;
    left: -2px;
    pointer-events: none;
    position: absolute;
    right: -2px;
    top: 100%;
  }

  ${ButtonRow} {
    flex-wrap: nowrap;
    justify-content: flex-end;
  }

  @media (max-width: 1180px) {
    align-items: stretch;
    flex-direction: column;

    ${ButtonRow} {
      justify-content: flex-start;
    }
  }

  @media (max-width: 900px) {
    bottom: 0;

    &::after {
      display: none;
    }
  }

  @media (max-width: 680px) {
    align-items: stretch;
    flex-direction: column;
    margin: 18px -17px -17px;
    padding: 16px;

    ${ButtonRow} {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    ${Button} {
      width: 100%;
    }

    ${Button}:last-child {
      grid-column: 1 / -1;
    }
  }
`;

const SaveSummary = styled.div`
  align-items: center;
  color: ${({ $error }) => ($error ? theme.colors.warning : theme.colors.muted)};
  display: flex;
  font-size: 0.82rem;
  font-weight: 800;
  gap: 8px;
  line-height: 1.4;
  min-width: 0;

  &::before {
    background: ${({ $dirty, $error }) =>
      $error ? theme.colors.warning : $dirty ? '#d9962b' : theme.colors.forest};
    border-radius: 999px;
    content: '';
    flex: 0 0 auto;
    height: 8px;
    width: 8px;
  }
`;

const IconButton = styled(SecondaryButton)`
  min-height: 38px;
  padding: 8px 10px;
`;

const Message = styled.p`
  background: ${({ $error }) => ($error ? '#f2e6dc' : theme.colors.background)};
  border: 1px solid ${({ $error }) => ($error ? '#dfc4af' : theme.colors.line)};
  border-radius: ${theme.radii.small};
  color: ${({ $error }) => ($error ? theme.colors.warning : theme.colors.muted)};
  font-weight: 800;
  line-height: 1.55;
  margin: 0;
  overflow-wrap: anywhere;
  padding: 12px;

  a {
    color: ${theme.colors.forest};
  }
`;

const EditorStatus = styled.div`
  padding: 16px 24px 20px;

  @media (max-width: 640px) {
    padding: 14px 16px 18px;
  }
`;

const AccountLink = styled(Link)`
  align-items: center;
  background: ${theme.colors.forest};
  border-radius: ${theme.radii.small};
  color: ${theme.colors.surface};
  display: inline-flex;
  font-weight: 900;
  gap: 8px;
  justify-content: center;
  justify-self: start;
  min-height: 44px;
  padding: 10px 14px;
  text-decoration: none;

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }
`;

const UploadNote = styled.p`
  color: ${theme.colors.muted};
  font-size: 0.9rem;
  font-weight: 700;
  grid-column: 1 / -1;
  line-height: 1.5;
  margin: 0;
`;

const UploadControls = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  grid-column: 1 / -1;
`;

const SmallTextarea = styled.textarea`
  min-height: 92px !important;
`;

const GalleryManager = styled.div`
  display: grid;
  gap: 14px;
  grid-column: 1 / -1;
`;

const GalleryItem = styled.article`
  background: ${theme.colors.background};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.small};
  display: grid;
  gap: 12px;
  grid-template-columns: 130px minmax(0, 1fr);
  padding: 12px;

  @media (max-width: 680px) {
    grid-template-columns: 1fr;
  }
`;

const GalleryThumb = styled.img`
  aspect-ratio: 4 / 3;
  border-radius: ${theme.radii.small};
  object-fit: cover;
  width: 100%;
`;

const GalleryFields = styled.div`
  display: grid;
  gap: 10px;
`;

const GalleryActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const HeroChoice = styled.label`
  align-items: center;
  background: ${({ $active }) => ($active ? '#e4eee6' : theme.colors.surface)};
  border: 1px solid ${({ $active }) => ($active ? theme.colors.forest : theme.colors.line)};
  border-radius: ${theme.radii.small};
  color: ${({ $active }) => ($active ? theme.colors.forest : theme.colors.ink)};
  cursor: pointer;
  display: inline-flex;
  font-size: 0.78rem;
  font-weight: 900;
  gap: 7px;
  min-height: 36px;
  padding: 7px 10px;

  input {
    accent-color: ${theme.colors.forest};
    margin: 0;
  }
`;

const GalleryFileName = styled.strong`
  font-size: 0.95rem;
  overflow-wrap: anywhere;
`;

const SavedAsset = styled.div`
  align-items: center;
  background: ${theme.colors.background};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.small};
  display: flex;
  gap: 12px;
  grid-column: 1 / -1;
  justify-content: space-between;
  padding: 12px;

  > div {
    display: grid;
    gap: 4px;
    min-width: 0;
  }

  strong {
    font-size: 0.95rem;
  }

  span {
    color: ${theme.colors.muted};
    font-size: 0.84rem;
    font-weight: 700;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }

  @media (max-width: 680px) {
    align-items: stretch;
    flex-direction: column;
  }
`;

const HeroPreview = styled(SavedAsset)`
  align-items: start;
  justify-content: start;

  @media (max-width: 680px) {
    align-items: stretch;
  }
`;

const HeroPreviewImage = styled.img`
  aspect-ratio: 16 / 10;
  border-radius: ${theme.radii.small};
  flex: 0 0 180px;
  object-fit: cover;
  width: 180px;

  @media (max-width: 680px) {
    flex-basis: auto;
    width: 100%;
  }
`;

const ToggleField = styled.label`
  align-items: start;
  background: ${theme.colors.background};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.small};
  cursor: pointer;
  display: grid;
  gap: 10px;
  grid-column: 1 / -1;
  grid-template-columns: auto minmax(0, 1fr);
  padding: 12px;

  input {
    accent-color: ${theme.colors.forest};
    height: 18px;
    margin-top: 2px;
    width: 18px;
  }

  strong {
    display: block;
    font-size: 0.95rem;
    margin-bottom: 3px;
  }

  span {
    color: ${theme.colors.muted};
    display: block;
    font-size: 0.84rem;
    font-weight: 700;
    line-height: 1.45;
  }
`;

const StatusPill = styled.span`
  align-items: center;
  background: ${({ $published }) => ($published ? '#e4eee6' : '#f2e6dc')};
  border-radius: 999px;
  color: ${({ $published }) => ($published ? theme.colors.forest : theme.colors.warning)};
  display: inline-flex;
  font-size: 0.74rem !important;
  font-weight: 900 !important;
  gap: 5px;
  justify-self: start;
  line-height: 1;
  padding: 6px 8px;
  text-transform: uppercase;
`;

const TranslationPill = styled.span`
  align-items: center;
  background: ${({ $complete }) => ($complete ? '#e4eee6' : '#f4eee5')};
  border-radius: 999px;
  color: ${({ $complete }) => ($complete ? theme.colors.forest : '#76552f')} !important;
  display: inline-flex !important;
  font-size: 0.7rem !important;
  font-weight: 900 !important;
  gap: 4px;
  line-height: 1 !important;
  padding: 6px 8px;
`;

const TranslationStatus = styled.div`
  align-items: center;
  background: #e8f2ef;
  border: 1px solid #bad3ca;
  border-radius: ${theme.radii.small};
  color: #183f35;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  margin-bottom: 18px;
  padding: 12px 14px;

  strong {
    font-size: 0.86rem;
  }

  span {
    font-size: 0.82rem;
    font-weight: 750;
  }
`;

export { Page, Header, Eyebrow, AdminStats, AdminLayout, WorkspaceTabs, Panel, ModerationPanel, GuidePanel, EditorPanel, ToolRow, GuideTools, GuideStatus, SearchField, GuideFilterRow, GuideList, GuideButton, GuideMeta, EmptyState, EditorHeader, SectionNav, Form, Fieldset, SectionIntro, Grid, Field, FullField, RadiusControls, ButtonRow, Button, SecondaryButton, DangerButton, DangerZone, SaveBar, SaveSummary, IconButton, Message, EditorStatus, AccountLink, UploadNote, UploadControls, SmallTextarea, GalleryManager, GalleryItem, GalleryThumb, GalleryFields, GalleryActions, HeroChoice, GalleryFileName, SavedAsset, HeroPreview, HeroPreviewImage, ToggleField, StatusPill, TranslationPill, TranslationStatus };
