import styled from 'styled-components';
import { Link } from 'react-router-dom';
import { theme } from '../../styles/theme.js';

const Page = styled.section`
  margin: 0 auto;
  max-width: ${theme.pageWidth};
  padding: 48px 24px 80px;

  @media (max-width: 640px) {
    padding: 34px 16px 56px;
  }
`;

const PageIntro = styled.header`
  display: grid;
  gap: 11px;
  margin-bottom: 24px;

  h1 {
    font-size: 3rem;
    line-height: 1.08;
    margin: 0;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.65;
    margin: 0;
    max-width: 680px;
  }

  @media (max-width: 640px) {
    h1 {
      font-size: 2.25rem;
    }
  }
`;

const Dashboard = styled.div`
  display: grid;
  gap: 28px;
`;

const ProfileHeader = styled.section`
  align-items: center;
  background: #e7eef3;
  border: 1px solid #cad9e3;
  border-radius: ${theme.radii.medium};
  display: flex;
  gap: 20px;
  justify-content: space-between;
  padding: 22px;

  @media (max-width: 720px) {
    align-items: stretch;
    flex-direction: column;
  }
`;

const ProfileIdentity = styled.div`
  align-items: center;
  display: flex;
  gap: 17px;
  min-width: 0;

  @media (max-width: 440px) {
    align-items: start;
  }
`;

const IdentityCopy = styled.div`
  min-width: 0;

  h2 {
    font-size: 1.65rem;
    line-height: 1.2;
    margin: 0;
    overflow-wrap: anywhere;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.5;
    margin: 5px 0 0;
    max-width: 620px;
    overflow-wrap: anywhere;
  }
`;

const IdentityMeta = styled.div`
  align-items: center;
  color: ${theme.colors.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 0.84rem;
  font-weight: 700;
  gap: 6px 14px;
  margin-top: 8px;

  span {
    align-items: center;
    display: inline-flex;
    gap: 5px;
  }
`;

const HeaderActions = styled.div`
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  gap: 9px;

  @media (max-width: 520px) {
    > * {
      flex: 1 1 auto;
    }
  }
`;

const ButtonBase = styled.button`
  align-items: center;
  border: 1px solid transparent;
  border-radius: ${theme.radii.small};
  cursor: pointer;
  display: inline-flex;
  font-weight: 800;
  gap: 8px;
  justify-content: center;
  min-height: 46px;
  padding: 10px 15px;
  text-decoration: none;

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.62;
  }
`;

const PrimaryButton = styled(ButtonBase)`
  background: ${theme.colors.forest};
  color: ${theme.colors.surface};

  &:hover:not(:disabled) {
    background: #245a4c;
  }
`;

const SecondaryButton = styled(ButtonBase)`
  background: ${theme.colors.surface};
  border-color: ${theme.colors.line};
  color: ${theme.colors.ink};

  &:hover:not(:disabled) {
    border-color: #aaa69d;
  }
`;

const SignOutButton = styled(SecondaryButton)`
  --sign-out-red: #b42332;
  background-image: linear-gradient(var(--sign-out-red), var(--sign-out-red));
  background-position: left center;
  background-repeat: no-repeat;
  background-size: 0% 100%;

  &:hover:not(:disabled),
  &:focus-visible:not(:disabled) {
    background-size: 100% 100%;
    border-color: var(--sign-out-red);
    color: ${theme.colors.surface};
  }

  @media (prefers-reduced-motion: no-preference) {
    transition: background-size 320ms ease-in-out, border-color 180ms ease, color 120ms ease 100ms;
  }
`;

const TextAction = styled(Link)`
  align-items: center;
  color: ${theme.colors.forest};
  display: inline-flex;
  font-weight: 800;
  gap: 7px;
  min-height: 44px;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  &:focus-visible {
    border-radius: ${theme.radii.small};
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }
`;

const AccountNav = styled.div`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  display: grid;
  gap: 5px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding: 5px;
`;

const AccountNavButton = styled.button`
  background: ${({ $active }) => ($active ? theme.colors.background : 'transparent')};
  border: 0;
  border-radius: ${theme.radii.small};
  box-shadow: ${({ $active }) => ($active ? 'inset 0 0 0 1px #cbc7bd' : 'none')};
  color: ${theme.colors.ink};
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 800;
  min-height: 46px;
  padding: 8px;

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 2px;
  }
`;

const TabPanel = styled.div`
  display: grid;
  gap: 52px;

  @media (max-width: 640px) {
    gap: 42px;
  }
`;

const Section = styled.section`
  display: grid;
  gap: 20px;
`;

const SectionHeader = styled.header`
  align-items: end;
  display: flex;
  gap: 20px;
  justify-content: space-between;

  h2 {
    font-size: 2rem;
    line-height: 1.18;
    margin: 0;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.6;
    margin: 7px 0 0;
    max-width: 680px;
  }

  @media (max-width: 680px) {
    align-items: start;
    flex-direction: column;
    gap: 10px;

    h2 {
      font-size: 1.7rem;
    }
  }
`;

const Stats = styled.dl`
  border-bottom: 1px solid ${theme.colors.line};
  border-top: 1px solid ${theme.colors.line};
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 0;

  div {
    border-right: 1px solid ${theme.colors.line};
    min-width: 0;
    padding: 19px 20px;
  }

  div:last-child {
    border-right: 0;
  }

  dt {
    color: ${theme.colors.muted};
    font-size: 0.8rem;
    font-weight: 800;
    line-height: 1.35;
  }

  dd {
    font-size: 1.85rem;
    font-weight: 900;
    line-height: 1.1;
    margin: 7px 0 0;
  }

  small {
    color: ${theme.colors.muted};
    display: block;
    font-size: 0.75rem;
    line-height: 1.4;
    margin-top: 5px;
  }

  @media (max-width: 760px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));

    div:nth-child(2) {
      border-right: 0;
    }

    div:nth-child(-n + 2) {
      border-bottom: 1px solid ${theme.colors.line};
    }
  }

  @media (max-width: 420px) {
    div {
      padding: 16px 12px;
    }

    dd {
      font-size: 1.55rem;
    }
  }
`;

const SummitGrid = styled.div`
  display: grid;
  gap: 18px;
  grid-template-columns: repeat(3, minmax(0, 1fr));

  @media (max-width: 920px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 580px) {
    grid-template-columns: 1fr;
  }
`;

const TwoColumnLayout = styled.div`
  align-items: start;
  display: grid;
  gap: 20px;
  grid-template-columns: minmax(0, 1.35fr) minmax(280px, 0.75fr);

  @media (max-width: 880px) {
    grid-template-columns: 1fr;
  }
`;

const ActivityPanel = styled.section`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  display: grid;
  gap: 15px;
  padding: 18px;

  h3 {
    font-size: 1.2rem;
    margin: 0;
  }
`;

const ActivityList = styled.ul`
  display: grid;
  list-style: none;
  margin: 0;
  padding: 0;
`;

const ActivityItem = styled.li`
  align-items: start;
  border-bottom: 1px solid ${theme.colors.line};
  display: grid;
  gap: 12px;
  grid-template-columns: 38px minmax(0, 1fr);
  padding: 14px 0;

  &:first-child {
    padding-top: 2px;
  }

  &:last-child {
    border-bottom: 0;
    padding-bottom: 2px;
  }
`;

const ActivityIcon = styled.span`
  align-items: center;
  background: ${({ $type }) => ($type === 'check-in' ? '#e4eee6' : '#e7eef3')};
  border-radius: 50%;
  color: ${({ $type }) => ($type === 'check-in' ? theme.colors.forest : theme.colors.fjord)};
  display: inline-flex;
  height: 38px;
  justify-content: center;
  width: 38px;
`;

const ActivityCopy = styled.div`
  min-width: 0;

  a,
  strong {
    color: ${theme.colors.ink};
    font-weight: 850;
    line-height: 1.4;
    overflow-wrap: anywhere;
    text-decoration: none;
  }

  a:hover {
    color: ${theme.colors.forest};
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  a:focus-visible {
    border-radius: 2px;
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }

  p {
    color: ${theme.colors.muted};
    font-size: 0.86rem;
    line-height: 1.5;
    margin: 4px 0 0;
  }
`;

const ContributionGrid = styled.div`
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(3, minmax(0, 1fr));

  @media (max-width: 820px) {
    grid-template-columns: 1fr;
  }
`;

const ContributionCard = styled.article`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  display: grid;
  gap: 10px;
  padding: 16px;

  h3 {
    font-size: 1.05rem;
    line-height: 1.35;
    margin: 0;
    overflow-wrap: anywhere;
  }

  p {
    color: ${theme.colors.muted};
    font-size: 0.88rem;
    line-height: 1.5;
    margin: 0;
  }
`;

const StatusBadge = styled.span`
  background: ${({ $status }) =>
    $status === 'approved' ? '#e4eee6' : $status === 'rejected' ? '#f2e6dc' : '#f2ead8'};
  border-radius: 999px;
  color: ${({ $status }) =>
    $status === 'approved' ? theme.colors.forest : $status === 'rejected' ? theme.colors.warning : '#735716'};
  font-size: 0.72rem;
  font-weight: 900;
  justify-self: start;
  padding: 5px 8px;
  text-transform: uppercase;
`;

const ExploreGrid = styled.div`
  display: grid;
  gap: 18px;
  grid-template-columns: repeat(3, minmax(0, 1fr));

  @media (max-width: 900px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 580px) {
    grid-template-columns: 1fr;
  }
`;

const EmptyState = styled.div`
  align-items: start;
  background: ${theme.colors.surface};
  border: 1px dashed #bcb8ae;
  border-radius: ${theme.radii.medium};
  display: grid;
  gap: 10px;
  justify-items: start;
  padding: 22px;

  h3 {
    font-size: 1.2rem;
    margin: 0;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.55;
    margin: 0;
    max-width: 620px;
  }
`;

const LoadingGrid = styled.div`
  display: grid;
  gap: 18px;
  grid-template-columns: repeat(3, minmax(0, 1fr));

  @media (max-width: 800px) {
    grid-template-columns: 1fr;
  }
`;

const LoadingBlock = styled.div`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  min-height: 190px;
`;

const Message = styled.p`
  align-items: center;
  background: ${({ $error }) => ($error ? '#f7ece4' : '#e8f2ef')};
  border: 1px solid ${({ $error }) => ($error ? '#dfc4af' : '#bfd6cf')};
  border-radius: ${theme.radii.small};
  color: ${({ $error }) => ($error ? '#713d1f' : '#214e43')};
  display: flex;
  gap: 8px;
  line-height: 1.55;
  margin: 0;
  padding: 12px;
`;

const LoadError = styled(Message)`
  justify-content: space-between;

  button {
    flex: 0 0 auto;
  }

  @media (max-width: 620px) {
    align-items: start;
    flex-direction: column;
  }
`;

const ToolGrid = styled.div`
  align-items: start;
  display: grid;
  gap: 20px;
  grid-template-columns: minmax(0, 1.25fr) minmax(300px, 0.75fr);

  > :only-child {
    grid-column: 1 / -1;
  }

  @media (max-width: 820px) {
    grid-template-columns: 1fr;
  }
`;

const ToolCard = styled.section`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  display: grid;
  gap: 18px;
  padding: 20px;

  h2,
  h3,
  p {
    margin: 0;
  }

  h2 {
    font-size: 1.45rem;
  }

  h3 {
    font-size: 1.15rem;
  }

  > p {
    color: ${theme.colors.muted};
    line-height: 1.6;
  }

  @media (max-width: 480px) {
    padding: 17px 15px;
  }
`;

const ToolIntro = styled.div`
  display: grid;
  gap: 6px;

  p {
    color: ${theme.colors.muted};
    line-height: 1.6;
  }
`;

const Form = styled.form`
  display: grid;
  gap: 16px;
`;

const FormFields = styled.div`
  display: grid;
  gap: 15px;
  grid-template-columns: repeat(2, minmax(0, 1fr));

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const Field = styled.div`
  display: grid;
  gap: 7px;

  label {
    color: ${theme.colors.ink};
    font-size: 0.86rem;
    font-weight: 800;
  }

  input,
  select,
  textarea {
    background: ${theme.colors.background};
    border: 1px solid ${({ $invalid }) => ($invalid ? '#a55232' : theme.colors.line)};
    border-radius: ${theme.radii.small};
    color: ${theme.colors.ink};
    min-height: 46px;
    padding: 10px 12px;
    width: 100%;
  }

  textarea {
    min-height: 120px;
    resize: vertical;
  }

  input:focus-visible,
  select:focus-visible,
  textarea:focus-visible {
    border-color: ${theme.colors.forest};
    outline: 3px solid rgba(36, 95, 130, 0.2);
    outline-offset: 1px;
  }

  small {
    color: ${theme.colors.muted};
    font-size: 0.8rem;
    line-height: 1.45;
  }
`;

const FullField = styled(Field)`
  grid-column: 1 / -1;
`;

const FieldError = styled.span`
  color: #713d1f;
  font-size: 0.8rem;
  font-weight: 750;
`;

const ButtonRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;

const AccountDetails = styled.dl`
  display: grid;
  gap: 13px;
  margin: 0;

  div {
    border-bottom: 1px solid ${theme.colors.line};
    display: grid;
    gap: 4px;
    padding-bottom: 13px;
  }

  div:last-child {
    border-bottom: 0;
    padding-bottom: 0;
  }

  dt {
    color: ${theme.colors.muted};
    font-size: 0.78rem;
    font-weight: 800;
  }

  dd {
    font-weight: 800;
    margin: 0;
    overflow-wrap: anywhere;
  }
`;

const DangerCard = styled(ToolCard)`
  border-color: #dfc4af;
`;

const ProfileSettingsGrid = styled.div`
  align-items: start;
  display: grid;
  gap: 20px;
  grid-template-columns: minmax(0, 1.3fr) minmax(320px, 0.7fr);

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const ProfileColumn = styled.div`
  align-content: start;
  display: grid;
  gap: 20px;
`;

const ProfileEditCard = styled(ToolCard)``;

const ProfileAccountCard = styled(ToolCard)``;

const ProfileStravaCard = styled(ToolCard)``;

const ProfileLegalCard = styled(ToolCard)``;

const ProfileCommentsCard = styled(ToolCard)``;

const ProfileDangerCard = styled(DangerCard)``;

const StravaConnectButton = styled.button`
  align-self: start;
  background: transparent;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
  display: inline-flex;
  max-width: 100%;
  padding: 0;

  img {
    display: block;
    height: auto;
    max-width: 100%;
    width: 237px;
  }

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }

  &:disabled {
    cursor: wait;
  }
`;

const StravaIdentity = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  min-width: 0;

  span {
    align-items: center;
    background: #f1eee8;
    border: 1px solid ${theme.colors.line};
    border-radius: 50%;
    display: inline-flex;
    flex: 0 0 auto;
    height: 46px;
    justify-content: center;
    width: 46px;
  }

  div {
    min-width: 0;
  }

  strong,
  small {
    display: block;
    overflow-wrap: anywhere;
  }

  small {
    color: ${theme.colors.muted};
    line-height: 1.45;
    margin-top: 3px;
  }
`;

const SuggestionList = styled.ul`
  display: grid;
  gap: 10px;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    background: ${theme.colors.background};
    border: 1px solid ${theme.colors.line};
    border-radius: ${theme.radii.small};
    display: grid;
    gap: 10px;
    padding: 13px;
  }

  h3 {
    font-size: 1rem;
    line-height: 1.4;
    margin: 0;
  }

  p {
    color: ${theme.colors.muted};
    font-size: 0.84rem;
    line-height: 1.5;
    margin: 0;
  }
`;

const SuggestionActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  button {
    min-height: 42px;
    padding-block: 8px;
  }
`;

const DangerButton = styled(SecondaryButton)`
  border-color: #b96d43;
  color: #713d1f;
`;

const ManagementList = styled.ul`
  display: grid;
  gap: 10px;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    align-items: center;
    background: ${theme.colors.background};
    border: 1px solid ${theme.colors.line};
    border-radius: ${theme.radii.small};
    display: flex;
    gap: 12px;
    justify-content: space-between;
    padding: 12px;
  }

  div {
    min-width: 0;
  }

  strong,
  span {
    display: block;
    overflow-wrap: anywhere;
  }

  span {
    color: ${theme.colors.muted};
    font-size: 0.82rem;
    margin-top: 3px;
  }

  @media (max-width: 560px) {
    li {
      align-items: stretch;
      flex-direction: column;
    }
  }
`;

const ConfirmationField = styled(Field)`
  max-width: 360px;
`;

const SubmissionList = styled.ul`
  display: grid;
  gap: 12px;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    background: ${theme.colors.background};
    border: 1px solid ${theme.colors.line};
    border-radius: ${theme.radii.small};
    display: grid;
    gap: 8px;
    padding: 13px;
  }

  strong {
    overflow-wrap: anywhere;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.5;
    margin: 0;
  }
`;

const SubmissionMeta = styled.div`
  align-items: center;
  color: ${theme.colors.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 0.82rem;
  font-weight: 700;
  gap: 8px;
  justify-content: space-between;
`;

export { Page, PageIntro, Dashboard, ProfileHeader, ProfileIdentity, IdentityCopy, IdentityMeta, HeaderActions, ButtonBase, PrimaryButton, SecondaryButton, SignOutButton, TextAction, AccountNav, AccountNavButton, TabPanel, Section, SectionHeader, Stats, SummitGrid, TwoColumnLayout, ActivityPanel, ActivityList, ActivityItem, ActivityIcon, ActivityCopy, ContributionGrid, ContributionCard, StatusBadge, ExploreGrid, EmptyState, LoadingGrid, LoadingBlock, Message, LoadError, ToolGrid, ToolCard, ToolIntro, Form, FormFields, Field, FullField, FieldError, ButtonRow, AccountDetails, DangerCard, ProfileSettingsGrid, ProfileColumn, ProfileEditCard, ProfileAccountCard, ProfileStravaCard, ProfileLegalCard, ProfileCommentsCard, ProfileDangerCard, StravaConnectButton, StravaIdentity, SuggestionList, SuggestionActions, DangerButton, ManagementList, ConfirmationField, SubmissionList, SubmissionMeta };
