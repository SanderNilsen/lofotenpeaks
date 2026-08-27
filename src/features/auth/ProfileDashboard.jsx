import {
  Activity,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Compass,
  FileText,
  LogOut,
  Map as MapIcon,
  MessageSquare,
  MessagesSquare,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  Unlink,
  UserCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import styled from 'styled-components';
import { Seo } from '../../components/common/Seo.jsx';
import { AchievementsPanel } from '../../components/community/AchievementsPanel.jsx';
import { LeaderboardPanel } from '../../components/community/LeaderboardPanel.jsx';
import { MountainCard } from '../../components/mountains/MountainCard.jsx';
import { ProfileAvatar } from '../../components/profile/ProfileAvatar.jsx';
import { ProfileSummitCard } from '../../components/profile/ProfileSummitCard.jsx';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { getSafePublicDisplayName, isEmailLike } from '../../lib/profile.js';
import { isCurrentLegalAcceptance } from '../../lib/legal.js';
import { STRAVA_SYNC_WINDOW_DAYS } from '../../lib/strava.js';
import { getGuidePath, getSafeHttpUrl } from '../../lib/urlSafety.js';
import { getMyCommunityActivity } from '../../lib/supabase/communityApi.js';
import {
  acceptCurrentLegalDocuments,
  confirmStravaCheckInSuggestion,
  createUserHike,
  deleteMyAccount,
  deleteOwnComment,
  disconnectStrava,
  dismissStravaCheckInSuggestion,
  getMyLegalAcceptanceStatus,
  getMyStravaConnection,
  getPendingStravaSuggestions,
  getProfile,
  getRemoteMountainGuides,
  getUserCheckIns,
  getUserComments,
  getUserHikes,
  signOut,
  startStravaConnection,
  syncStravaActivities,
  updateProfile,
  withdrawHikeRecommendation,
} from '../../lib/supabase/api.js';
import { theme } from '../../styles/theme.js';
import { useAuth } from './AuthProvider.jsx';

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

const initialProfileForm = {
  displayName: '',
  bio: '',
};

const initialHikeForm = {
  title: '',
  body: '',
  difficulty: 'moderate',
};

function createInitialAccountData() {
  return {
    profile: null,
    profileLoaded: false,
    checkIns: [],
    comments: [],
    hikes: [],
    communityActivity: [],
    guides: { mountains: [], trails: [] },
    legalStatus: null,
    isLoading: false,
    errors: {},
  };
}

function createInitialStravaData() {
  return {
    connection: null,
    suggestions: [],
    isLoading: true,
    error: '',
  };
}

function profileFormFromProfile(profile) {
  return {
    displayName: profile?.display_name ?? '',
    bio: profile?.bio ?? '',
  };
}

function formatStatus(value, t) {
  const status = value || 'pending';
  return t(`profile.statuses.${status}`, {
    defaultValue: status.charAt(0).toUpperCase() + status.slice(1).replaceAll('_', ' '),
  });
}

function relationValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function friendlyMutationError(error, fallback, t) {
  const message = String(error?.message ?? '').toLowerCase();

  if (message.includes('network') || message.includes('fetch')) {
    return t('profile.errors.network');
  }

  if (message.includes('accept the current terms')) {
    return t('profile.errors.acceptTerms');
  }

  return fallback;
}

function validateProfile(form, t) {
  const errors = {};
  const displayName = form.displayName.trim();

  if (displayName.length < 2 || displayName.length > 60) {
    errors.displayName = t('profile.validation.displayNameLength');
  } else if (isEmailLike(displayName)) {
    errors.displayName = t('profile.validation.displayNameEmail');
  }

  return errors;
}

export function ProfileDashboard() {
  const { user } = useAuth();
  const { formatDate, formatNumber, locale, t } = useI18n();
  const userId = user?.id;
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSection = ['overview', 'profile', 'contribute'].includes(searchParams.get('section'))
    ? searchParams.get('section')
    : 'overview';
  const [accountSection, setAccountSection] = useState(requestedSection);
  const [reloadKey, setReloadKey] = useState(0);
  const [showAllSummits, setShowAllSummits] = useState(false);
  const [accountData, setAccountData] = useState(createInitialAccountData);
  const [profileForm, setProfileForm] = useState(initialProfileForm);
  const [profileTouched, setProfileTouched] = useState({});
  const [profileStatus, setProfileStatus] = useState({ type: 'idle', message: '' });
  const [hikeForm, setHikeForm] = useState(initialHikeForm);
  const [hikeStatus, setHikeStatus] = useState({ type: 'idle', message: '' });
  const [sessionStatus, setSessionStatus] = useState({ type: 'idle', message: '' });
  const [legalStatus, setLegalStatus] = useState({ type: 'idle', message: '' });
  const [managementStatus, setManagementStatus] = useState({ type: 'idle', message: '' });
  const [stravaData, setStravaData] = useState(createInitialStravaData);
  const [stravaStatus, setStravaStatus] = useState({ type: 'idle', message: '' });
  const [activeSuggestionId, setActiveSuggestionId] = useState(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');

  useEffect(() => {
    setAccountData(createInitialAccountData());
    setProfileForm(initialProfileForm);
    setProfileTouched({});
    setHikeForm(initialHikeForm);
    setProfileStatus({ type: 'idle', message: '' });
    setHikeStatus({ type: 'idle', message: '' });
    setSessionStatus({ type: 'idle', message: '' });
    setLegalStatus({ type: 'idle', message: '' });
    setManagementStatus({ type: 'idle', message: '' });
    setStravaData(createInitialStravaData());
    setStravaStatus({ type: 'idle', message: '' });
    setActiveSuggestionId(null);
    setDeleteConfirmation('');
    setAccountSection('overview');
  }, [userId]);

  useEffect(() => {
    setAccountSection(requestedSection);
  }, [requestedSection]);

  useEffect(() => {
    if (!userId) {
      return undefined;
    }

    let isMounted = true;
    setAccountData((current) => ({ ...current, isLoading: true, errors: {} }));

    Promise.allSettled([
      getProfile(userId),
      getUserCheckIns(userId),
      getUserHikes(userId),
      getUserComments(userId, { limit: 100 }),
      getRemoteMountainGuides(locale),
      getMyLegalAcceptanceStatus(),
      getMyCommunityActivity(12),
    ]).then(([
      profileResult,
      checkInsResult,
      hikesResult,
      commentsResult,
      guidesResult,
      legalResult,
      communityResult,
    ]) => {
      if (!isMounted) {
        return;
      }

      const errors = {};

      if (profileResult.status === 'rejected') {
        errors.profile = t('profile.errors.loadProfile');
      }
      if (checkInsResult.status === 'rejected') {
        errors.checkIns = t('profile.errors.loadSummits');
      }
      if (hikesResult.status === 'rejected') {
        errors.hikes = t('profile.errors.loadRecommendations');
      }
      if (commentsResult.status === 'rejected') {
        errors.comments = t('profile.errors.loadComments');
      }
      if (guidesResult.status === 'rejected') {
        errors.guides = t('profile.errors.loadGuides');
      }
      if (legalResult.status === 'rejected') {
        errors.legal = t('profile.errors.loadLegal');
      }
      if (communityResult.status === 'rejected') {
        errors.community = t('profile.errors.loadCommunity');
      }

      if (profileResult.status === 'fulfilled') {
        setProfileForm(profileFormFromProfile(profileResult.value));
      }

      setAccountData((current) => ({
        profile: profileResult.status === 'fulfilled' ? profileResult.value : current.profile,
        profileLoaded: profileResult.status === 'fulfilled',
        checkIns: checkInsResult.status === 'fulfilled' ? checkInsResult.value : [],
        hikes: hikesResult.status === 'fulfilled' ? hikesResult.value : [],
        comments: commentsResult.status === 'fulfilled' ? commentsResult.value : [],
        communityActivity: communityResult.status === 'fulfilled' ? communityResult.value : [],
        guides: guidesResult.status === 'fulfilled' ? guidesResult.value : current.guides,
        legalStatus: legalResult.status === 'fulfilled' ? legalResult.value : null,
        isLoading: false,
        errors,
      }));
    });

    return () => {
      isMounted = false;
    };
  }, [locale, reloadKey, t, userId]);

  useEffect(() => {
    if (!userId) {
      return undefined;
    }

    let isMounted = true;
    setStravaData((current) => ({ ...current, isLoading: true, error: '' }));

    Promise.all([getMyStravaConnection(), getPendingStravaSuggestions()])
      .then(([connection, suggestions]) => {
        if (isMounted) {
          setStravaData({ connection, suggestions, isLoading: false, error: '' });
        }
      })
      .catch(() => {
        if (isMounted) {
          setStravaData((current) => ({
            ...current,
            isLoading: false,
            error: t('profile.errors.loadStrava'),
          }));
        }
      });

    return () => {
      isMounted = false;
    };
  }, [reloadKey, t, userId]);

  useEffect(() => {
    const oauthResult = searchParams.get('strava');

    if (oauthResult === 'connected') {
      setStravaStatus({ type: 'success', message: t('profile.strava.connected') });
    } else if (oauthResult === 'denied') {
      setStravaStatus({ type: 'idle', message: t('profile.strava.cancelled') });
    } else if (oauthResult === 'error') {
      setStravaStatus({
        type: 'error',
        message: t('profile.strava.connectionError'),
      });
    }
  }, [searchParams, t]);

  const profileValidation = useMemo(() => validateProfile(profileForm, t), [profileForm, t]);
  const profileHasChanges = useMemo(
    () => JSON.stringify(profileForm) !== JSON.stringify(profileFormFromProfile(accountData.profile)),
    [accountData.profile, profileForm],
  );
  const hikeHasChanges = useMemo(
    () => JSON.stringify(hikeForm) !== JSON.stringify(initialHikeForm),
    [hikeForm],
  );

  useEffect(() => {
    if (!profileHasChanges && !hikeHasChanges) {
      return undefined;
    }

    function warnBeforeLeaving(event) {
      event.preventDefault();
      event.returnValue = '';
    }

    window.addEventListener('beforeunload', warnBeforeLeaving);
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving);
  }, [hikeHasChanges, profileHasChanges]);

  const metadataDisplayName = String(user?.user_metadata?.display_name ?? '').trim();
  const publicDisplayName = getSafePublicDisplayName(
    accountData.profile?.display_name,
    metadataDisplayName,
  );
  const personalName = [accountData.profile?.display_name, metadataDisplayName]
    .map((value) => String(value ?? '').trim())
    .find((value) => value && !isEmailLike(value));
  const firstName = personalName?.split(/\s+/)[0];
  const avatarUrl = accountData.profile?.avatar_url ?? user?.user_metadata?.avatar_url ?? null;

  const approvedCheckIns = useMemo(
    () => accountData.checkIns.filter((checkIn) => checkIn.status === 'approved'),
    [accountData.checkIns],
  );

  const accountStats = useMemo(
    () => ({
      summits: new Set(approvedCheckIns.map((checkIn) => checkIn.mountain_id).filter(Boolean)).size,
      checkIns: approvedCheckIns.length,
      points: approvedCheckIns.reduce((total, checkIn) => total + (Number(checkIn.points) || 0), 0),
      recommendations: accountData.hikes.length,
    }),
    [accountData.hikes.length, approvedCheckIns],
  );

  const summitCollection = useMemo(() => {
    const guidesById = new Map(accountData.guides.mountains.map((mountain) => [mountain.id, mountain]));
    const collection = new Map();

    approvedCheckIns.forEach((checkIn) => {
      const mountainRelation = relationValue(checkIn.mountains);
      const guide = guidesById.get(checkIn.mountain_id);
      const key = checkIn.mountain_id ?? mountainRelation?.slug;

      if (!key) {
        return;
      }

      const existing = collection.get(key);
      const checkedInAt = checkIn.checked_in_at;
      const latestCheckInAt =
        !existing || new Date(checkedInAt) > new Date(existing.latestCheckInAt)
          ? checkedInAt
          : existing.latestCheckInAt;

      collection.set(key, {
        name: mountainRelation?.name ?? guide?.name ?? t('profile.fallbackSummit'),
        slug: mountainRelation?.slug ?? guide?.slug,
        region: mountainRelation?.region ?? guide?.region,
        heightMeters: mountainRelation?.height_meters ?? guide?.heightMeters,
        difficulty: mountainRelation?.difficulty ?? guide?.difficulty,
        imageSrc: mountainRelation?.hero_image_path ?? guide?.heroImage?.src,
        imageAlt: guide?.heroImage?.alt,
        latestCheckInAt,
        checkInCount: (existing?.checkInCount ?? 0) + 1,
        points: (existing?.points ?? 0) + (Number(checkIn.points) || 0),
      });
    });

    return [...collection.values()]
      .filter((summit) => summit.slug)
      .sort((a, b) => new Date(b.latestCheckInAt) - new Date(a.latestCheckInAt));
  }, [accountData.guides.mountains, approvedCheckIns, t]);

  const recentActivity = useMemo(() => {
    const checkIns = accountData.checkIns.map((checkIn) => {
      const mountain = relationValue(checkIn.mountains);
      const trail = relationValue(checkIn.trails);
      const name = mountain?.name ?? trail?.name ?? t('profile.fallbackSummitLower');
      const slug = mountain?.slug;

      return {
        id: `check-in-${checkIn.id}`,
        type: 'check-in',
        title: t('profile.activity.checkedInAt', { name }),
        date: checkIn.checked_in_at,
        detail:
          checkIn.status === 'approved'
            ? t('profile.activity.pointsEarned', { points: formatNumber(Number(checkIn.points) || 0) })
            : t('profile.activity.checkInStatus', { status: formatStatus(checkIn.status, t) }),
        to: slug ? getGuidePath(slug) : null,
      };
    });
    const comments = accountData.comments.map((comment) => {
      const mountain = relationValue(comment.mountains);
      const trail = relationValue(comment.trails);
      const subject = mountain?.name ?? trail?.name ?? t('profile.fallbackGuideLower');
      const slug = mountain?.slug;

      return {
        id: `comment-${comment.id}`,
        type: 'comment',
        title: t('profile.activity.commentedOn', { subject }),
        date: comment.created_at,
        detail: t('profile.activity.commentStatus', { status: formatStatus(comment.status, t) }),
        to: slug ? getGuidePath(slug) : null,
      };
    });
    const recommendations = accountData.hikes.map((hike) => ({
      id: `recommendation-${hike.id}`,
      type: 'recommendation',
      title: t('profile.activity.recommended', { title: hike.title }),
      date: hike.created_at,
      detail: t('profile.activity.recommendationStatus', { status: formatStatus(hike.status, t) }),
      to: '/account?section=contribute',
    }));
    const communityPosts = accountData.communityActivity.map((activity) => ({
      id: `community-${activity.activityType}-${activity.contentId}`,
      type: `community-${activity.activityType}`,
      title:
        activity.activityType === 'discussion'
          ? t('profile.activity.startedDiscussion', { title: activity.title })
          : t('profile.activity.repliedTo', { title: activity.title }),
      date: activity.createdAt,
      detail:
        activity.activityType === 'discussion'
          ? t('profile.activity.discussionStatus', { status: formatStatus(activity.status, t) })
          : t('profile.activity.replyStatus', { status: formatStatus(activity.status, t) }),
      to: activity.discussionId ? `/community/discussions/${activity.discussionId}` : '/community',
    }));

    return [...checkIns, ...comments, ...recommendations, ...communityPosts]
      .filter((activity) => activity.date)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 8);
  }, [accountData.checkIns, accountData.comments, accountData.communityActivity, accountData.hikes, formatNumber, t]);

  const contributionPreview = useMemo(() => {
    const comments = accountData.comments.map((comment) => {
      const mountain = relationValue(comment.mountains);
      const trail = relationValue(comment.trails);
      const subject = mountain?.name ?? trail?.name ?? t('profile.fallbackGuideLower');

      return {
        id: `comment-${comment.id}`,
        title: t('profile.activity.commentedOn', { subject }),
        date: comment.created_at,
        status: comment.status,
        label: t('profile.activity.commentStatus', { status: formatStatus(comment.status, t) }),
      };
    });
    const recommendations = accountData.hikes.map((hike) => ({
      id: `recommendation-${hike.id}`,
      title: t('profile.activity.recommended', { title: hike.title }),
      date: hike.created_at,
      status: hike.status,
      label: t('profile.activity.recommendationStatus', { status: formatStatus(hike.status, t) }),
    }));

    return [...comments, ...recommendations]
      .filter((activity) => activity.date)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 3);
  }, [accountData.comments, accountData.hikes, t]);

  const exploreGuides = useMemo(() => {
    const completedMountainIds = new Set(approvedCheckIns.map((checkIn) => checkIn.mountain_id));

    return accountData.guides.mountains
      .filter((mountain) => mountain.published !== false && !completedMountainIds.has(mountain.id))
      .map((mountain) => ({
        mountain,
        trail: accountData.guides.trails.find(
          (trail) => trail.mountainId === mountain.id && trail.published !== false,
        ),
      }))
      .slice(0, 3);
  }, [accountData.guides, approvedCheckIns]);

  function updateProfileForm(field, value) {
    setProfileForm((current) => ({ ...current, [field]: value }));
    setProfileStatus({ type: 'idle', message: '' });
  }

  function updateHikeForm(field, value) {
    setHikeForm((current) => ({ ...current, [field]: value }));
    setHikeStatus({ type: 'idle', message: '' });
  }

  function selectSection(nextSection) {
    if (nextSection === accountSection) {
      return;
    }

    if (
      ((accountSection === 'profile' && profileHasChanges) ||
        (accountSection === 'contribute' && hikeHasChanges)) &&
      !window.confirm(t('profile.confirmDiscard'))
    ) {
      return;
    }

    if (accountSection === 'profile' && profileHasChanges) {
      setProfileForm(profileFormFromProfile(accountData.profile));
      setProfileTouched({});
    }
    if (accountSection === 'contribute' && hikeHasChanges) {
      setHikeForm(initialHikeForm);
    }

    setAccountSection(nextSection);
    setSearchParams(nextSection === 'overview' ? {} : { section: nextSection }, { replace: true });
  }

  async function handleProfileUpdate(event) {
    event.preventDefault();
    setProfileTouched({ displayName: true, bio: true });

    if (Object.keys(profileValidation).length > 0) {
      setProfileStatus({ type: 'error', message: t('profile.validation.reviewFields') });
      return;
    }

    setProfileStatus({ type: 'loading', message: '' });

    try {
      const updatedProfile = await updateProfile(userId, {
        display_name: profileForm.displayName.trim(),
        bio: profileForm.bio.trim() || null,
      });
      setProfileForm(profileFormFromProfile(updatedProfile));
      setProfileTouched({});
      setAccountData((current) => ({
        ...current,
        profile: updatedProfile,
      }));
      setProfileStatus({ type: 'success', message: t('profile.messages.profileUpdated') });
    } catch (error) {
      setProfileStatus({
        type: 'error',
        message: friendlyMutationError(error, t('profile.errors.saveProfile'), t),
      });
    }
  }

  async function handleHikeSubmit(event) {
    event.preventDefault();
    const title = hikeForm.title.trim();

    if (title.length < 4) {
      setHikeStatus({ type: 'error', message: t('profile.validation.recommendationTitle') });
      return;
    }

    setHikeStatus({ type: 'loading', message: '' });

    try {
      const createdHike = await createUserHike({
        title,
        body: hikeForm.body.trim() || null,
        difficulty: hikeForm.difficulty,
      });
      setAccountData((current) => ({ ...current, hikes: [createdHike, ...current.hikes] }));
      setHikeForm(initialHikeForm);
      setHikeStatus({
        type: 'success',
        message: t('profile.messages.recommendationSent'),
      });
    } catch (error) {
      setHikeStatus({
        type: 'error',
        message: friendlyMutationError(error, t('profile.errors.sendRecommendation'), t),
      });
    }
  }

  async function handleAcceptLegal() {
    setLegalStatus({ type: 'loading', message: '' });

    try {
      const nextStatus = await acceptCurrentLegalDocuments();
      setAccountData((current) => ({ ...current, legalStatus: nextStatus, errors: { ...current.errors, legal: null } }));
      setLegalStatus({ type: 'success', message: t('profile.messages.legalRecorded') });
    } catch (error) {
      setLegalStatus({
        type: 'error',
        message: friendlyMutationError(error, t('profile.errors.recordLegal'), t),
      });
    }
  }

  async function handleDeleteComment(comment) {
    if (!window.confirm(t('profile.confirmDeleteComment'))) {
      return;
    }

    setManagementStatus({ type: 'loading', message: '' });

    try {
      await deleteOwnComment(comment.id);
      setAccountData((current) => ({
        ...current,
        comments: current.comments.filter((item) => item.id !== comment.id),
      }));
      setManagementStatus({ type: 'success', message: t('profile.messages.commentDeleted') });
    } catch (error) {
      setManagementStatus({ type: 'error', message: t('profile.errors.deleteComment') });
    }
  }

  async function handleWithdrawHike(hike) {
    const wording = hike.status === 'approved'
      ? t('profile.confirmRemovePublishedRecommendation')
      : t('profile.confirmDeleteRecommendation');

    if (!window.confirm(wording)) {
      return;
    }

    setHikeStatus({ type: 'loading', message: '' });

    try {
      await withdrawHikeRecommendation(hike.id);
      setAccountData((current) => ({ ...current, hikes: current.hikes.filter((item) => item.id !== hike.id) }));
      setHikeStatus({ type: 'success', message: t('profile.messages.recommendationRemoved') });
    } catch (error) {
      setHikeStatus({ type: 'error', message: t('profile.errors.removeRecommendation') });
    }
  }

  async function handleDeleteAccount(event) {
    event.preventDefault();

    if (deleteConfirmation !== 'DELETE') {
      setSessionStatus({ type: 'error', message: t('profile.validation.deleteConfirmation') });
      return;
    }

    if (!window.confirm(t('profile.confirmDeleteAccount'))) {
      return;
    }

    setSessionStatus({ type: 'loading', message: '' });

    try {
      if (stravaData.connection?.connected) {
        await disconnectStrava();
      }

      await deleteMyAccount(deleteConfirmation);
      await signOut().catch(() => undefined);
      window.location.assign('/');
    } catch (error) {
      const recentSignInRequired = error?.message?.includes('Recent sign-in required');
      setSessionStatus({
        type: 'error',
        message: recentSignInRequired
          ? t('profile.errors.recentSignIn')
          : t('profile.errors.deleteAccount'),
      });
    }
  }

  async function handleSignOut() {
    if ((profileHasChanges || hikeHasChanges) && !window.confirm(t('profile.confirmSignOut'))) {
      return;
    }

    setSessionStatus({ type: 'loading', message: '' });

    try {
      await signOut();
    } catch (error) {
      setSessionStatus({
        type: 'error',
        message: friendlyMutationError(error, t('profile.errors.signOut'), t),
      });
    }
  }

  async function handleConnectStrava() {
    setStravaStatus({ type: 'loading', message: '' });

    try {
      const result = await startStravaConnection();

      const authorizationUrl = getSafeHttpUrl(result?.authorizationUrl, 2000);
      const parsedAuthorizationUrl = authorizationUrl ? new URL(authorizationUrl) : null;

      if (
        !parsedAuthorizationUrl
        || parsedAuthorizationUrl.origin !== 'https://www.strava.com'
        || parsedAuthorizationUrl.pathname !== '/oauth/authorize'
      ) {
        throw new Error('Missing Strava authorization URL.');
      }

      window.location.assign(parsedAuthorizationUrl.href);
    } catch (error) {
      setStravaStatus({
        type: 'error',
        message: friendlyMutationError(error, t('profile.errors.startStrava'), t),
      });
    }
  }

  async function handleSyncStrava() {
    setStravaStatus({ type: 'loading', message: t('profile.strava.syncing') });

    try {
      const result = await syncStravaActivities();
      const summary = result?.summary;
      setStravaStatus({
        type: 'success',
        message: summary?.newSuggestions
          ? t(summary.newSuggestions === 1 ? 'profile.strava.newSuggestionOne' : 'profile.strava.newSuggestionMany', {
              count: formatNumber(summary.newSuggestions),
            })
          : t('profile.strava.noNewSuggestions'),
      });
      setReloadKey((current) => current + 1);
    } catch (error) {
      setStravaStatus({
        type: 'error',
        message: friendlyMutationError(error, t('profile.errors.syncStrava'), t),
      });
    }
  }

  async function handleDisconnectStrava() {
    if (!window.confirm(t('profile.strava.disconnectConfirm'))) {
      return;
    }

    setStravaStatus({ type: 'loading', message: t('profile.strava.disconnecting') });

    try {
      const result = await disconnectStrava();
      setStravaData({ connection: { connected: false }, suggestions: [], isLoading: false, error: '' });
      setStravaStatus({
        type: result?.warning ? 'error' : 'success',
        message: result?.warning || t('profile.strava.disconnected'),
      });
    } catch (error) {
      setStravaStatus({
        type: 'error',
        message: friendlyMutationError(error, t('profile.errors.disconnectStrava'), t),
      });
    }
  }

  async function handleConfirmStravaSuggestion(suggestion) {
    setActiveSuggestionId(suggestion.id);
    setStravaStatus({ type: 'loading', message: '' });

    try {
      const result = await confirmStravaCheckInSuggestion(suggestion.id);
      setStravaData((current) => ({
        ...current,
        suggestions: current.suggestions.filter((item) => item.id !== suggestion.id),
      }));
      setStravaStatus({
        type: result?.status === 'already_checked_in' ? 'idle' : 'success',
        message:
          result?.status === 'already_checked_in'
            ? t('profile.strava.alreadyCheckedIn')
            : t('profile.strava.checkInConfirmed', {
                name: suggestion.mountain?.name ?? t('profile.fallbackSummitLower'),
              }),
      });
      setReloadKey((current) => current + 1);
    } catch (error) {
      setStravaStatus({
        type: 'error',
        message: friendlyMutationError(error, t('profile.errors.confirmSuggestion'), t),
      });
    } finally {
      setActiveSuggestionId(null);
    }
  }

  async function handleDismissStravaSuggestion(suggestion) {
    setActiveSuggestionId(suggestion.id);
    setStravaStatus({ type: 'loading', message: '' });

    try {
      await dismissStravaCheckInSuggestion(suggestion.id);
      setStravaData((current) => ({
        ...current,
        suggestions: current.suggestions.filter((item) => item.id !== suggestion.id),
      }));
      setStravaStatus({ type: 'success', message: t('profile.strava.suggestionDismissed') });
    } catch (error) {
      setStravaStatus({
        type: 'error',
        message: friendlyMutationError(error, t('profile.errors.dismissSuggestion'), t),
      });
    } finally {
      setActiveSuggestionId(null);
    }
  }

  function reloadAccount() {
    if (profileHasChanges || hikeHasChanges) {
      return;
    }
    setReloadKey((current) => current + 1);
  }

  const activityErrors =
    accountData.errors.checkIns ||
    accountData.errors.comments ||
    accountData.errors.hikes ||
    accountData.errors.community;
  const visibleSummits = showAllSummits ? summitCollection : summitCollection.slice(0, 6);

  return (
    <Page>
      <Seo
        title={t('profile.seoTitle')}
        description={t('profile.seoDescription')}
        canonicalPath="/account"
        noIndex
      />
      <PageIntro>
        <h1>{firstName ? t('profile.welcomeBack', { name: firstName }) : t('profile.pageTitle')}</h1>
        <p>{t('profile.intro')}</p>
      </PageIntro>

      <Dashboard>
        <ProfileHeader aria-labelledby="profile-identity-heading">
          <ProfileIdentity>
            <ProfileAvatar name={publicDisplayName} src={avatarUrl} />
            <IdentityCopy>
              <h2 id="profile-identity-heading">{publicDisplayName}</h2>
              {accountData.profile?.bio && <p>{accountData.profile.bio}</p>}
              <IdentityMeta>
                {accountData.profile?.created_at && (
                  <span>
                    <CalendarDays size={15} aria-hidden="true" /> {t('profile.memberSince')}{' '}
                    {formatDate(accountData.profile.created_at)}
                  </span>
                )}
                <span>
                  <ShieldCheck size={15} aria-hidden="true" /> {t('profile.privateDashboard')}
                </span>
              </IdentityMeta>
            </IdentityCopy>
          </ProfileIdentity>
          <HeaderActions>
            <PrimaryButton type="button" onClick={() => selectSection('profile')}>
              <UserCircle size={18} aria-hidden="true" /> {t('profile.editProfile')}
            </PrimaryButton>
            <SecondaryButton
              type="button"
              disabled={accountData.isLoading || profileHasChanges || hikeHasChanges}
              title={profileHasChanges || hikeHasChanges ? t('profile.refreshBlocked') : undefined}
              onClick={reloadAccount}
            >
              <RefreshCw size={18} aria-hidden="true" /> {t('profile.refresh')}
            </SecondaryButton>
          </HeaderActions>
        </ProfileHeader>

        {sessionStatus.message && (
          <Message $error={sessionStatus.type === 'error'} role="alert" aria-live="assertive">
            {sessionStatus.message}
          </Message>
        )}

        <AccountNav role="tablist" aria-label={t('profile.accountSections')}>
          <AccountNavButton
            id="account-tab-overview"
            role="tab"
            type="button"
            $active={accountSection === 'overview'}
            aria-selected={accountSection === 'overview'}
            aria-controls="account-panel-overview"
            onClick={() => selectSection('overview')}
          >
            {t('profile.tabs.overview')}
          </AccountNavButton>
          <AccountNavButton
            id="account-tab-profile"
            role="tab"
            type="button"
            $active={accountSection === 'profile'}
            aria-selected={accountSection === 'profile'}
            aria-controls="account-panel-profile"
            onClick={() => selectSection('profile')}
          >
            {t('profile.tabs.settings')}
          </AccountNavButton>
          <AccountNavButton
            id="account-tab-contribute"
            role="tab"
            type="button"
            $active={accountSection === 'contribute'}
            aria-selected={accountSection === 'contribute'}
            aria-controls="account-panel-contribute"
            onClick={() => selectSection('contribute')}
          >
            {t('profile.tabs.recommend')}
          </AccountNavButton>
        </AccountNav>

        {accountSection === 'overview' && (
          <TabPanel
            id="account-panel-overview"
            role="tabpanel"
            aria-labelledby="account-tab-overview"
            tabIndex="0"
          >
            <Section aria-labelledby="progress-heading">
              <SectionHeader>
                <div>
                  <h2 id="progress-heading">{t('profile.progress.title')}</h2>
                  <p>{t('profile.progress.intro')}</p>
                </div>
              </SectionHeader>
              <Stats>
                <div>
                  <dt>{t('profile.progress.summitsReached')}</dt>
                  <dd>{accountData.isLoading ? '-' : formatNumber(accountStats.summits)}</dd>
                </div>
                <div>
                  <dt>{t('profile.progress.totalCheckIns')}</dt>
                  <dd>{accountData.isLoading ? '-' : formatNumber(accountStats.checkIns)}</dd>
                </div>
                <div>
                  <dt>{t('common.points')}</dt>
                  <dd>{accountData.isLoading ? '-' : formatNumber(accountStats.points)}</dd>
                  <small>{t('profile.progress.pointsHint')}</small>
                </div>
                <div>
                  <dt>{t('profile.progress.recommendations')}</dt>
                  <dd>{accountData.isLoading ? '-' : formatNumber(accountStats.recommendations)}</dd>
                  <small>{t('profile.progress.recommendationsHint')}</small>
                </div>
              </Stats>
            </Section>

            <Section aria-labelledby="summits-heading">
              <SectionHeader>
                <div>
                  <h2 id="summits-heading">{t('profile.summitCollection.title')}</h2>
                  <p>{t('profile.summitCollection.intro')}</p>
                </div>
              </SectionHeader>
              {accountData.isLoading && (
                <LoadingGrid aria-label={t('profile.summitCollection.loading')} role="status">
                  <LoadingBlock aria-hidden="true" />
                  <LoadingBlock aria-hidden="true" />
                  <LoadingBlock aria-hidden="true" />
                </LoadingGrid>
              )}
              {!accountData.isLoading && accountData.errors.checkIns && (
                <LoadError $error role="alert">
                  <span>{accountData.errors.checkIns}</span>
                  <SecondaryButton type="button" onClick={reloadAccount}>
                    <RefreshCw size={17} aria-hidden="true" /> {t('common.retry')}
                  </SecondaryButton>
                </LoadError>
              )}
              {!accountData.isLoading && !accountData.errors.checkIns && summitCollection.length === 0 && (
                <EmptyState>
                  <h3>{t('profile.summitCollection.emptyTitle')}</h3>
                  <p>{t('profile.summitCollection.emptyText')}</p>
                  <PrimaryButton as={Link} to="/mountains">
                    <Compass size={18} aria-hidden="true" /> {t('profile.findHike')}
                  </PrimaryButton>
                </EmptyState>
              )}
              {!accountData.isLoading && !accountData.errors.checkIns && summitCollection.length > 0 && (
                <>
                  <SummitGrid>
                    {visibleSummits.map((summit) => (
                      <ProfileSummitCard key={summit.slug} summit={summit} />
                    ))}
                  </SummitGrid>
                  {summitCollection.length > 6 && (
                    <SecondaryButton type="button" onClick={() => setShowAllSummits((current) => !current)}>
                      {showAllSummits ? t('profile.summitCollection.showFewer') : t('profile.summitCollection.viewAll')}
                    </SecondaryButton>
                  )}
                </>
              )}
            </Section>

            <Section aria-labelledby="achievements-heading">
              <SectionHeader>
                <div>
                  <h2 id="achievements-heading">{t('profile.achievementsTitle')}</h2>
                  <p>{t('profile.achievementsIntro')}</p>
                </div>
              </SectionHeader>
              <AchievementsPanel currentUserId={userId} />
            </Section>

            <Section aria-labelledby="activity-heading">
              <SectionHeader>
                <div>
                  <h2 id="activity-heading">{t('profile.recent.title')}</h2>
                  <p>{t('profile.recent.intro')}</p>
                </div>
              </SectionHeader>
              <TwoColumnLayout>
                <ActivityPanel>
                  <h3>{t('profile.recent.latest')}</h3>
                  {accountData.isLoading && <p role="status">{t('profile.recent.loading')}</p>}
                  {!accountData.isLoading && activityErrors && (
                    <Message $error role="alert">{t('profile.recent.loadError')}</Message>
                  )}
                  {!accountData.isLoading && recentActivity.length === 0 && (
                    <EmptyState>
                      <h3>{t('profile.recent.emptyTitle')}</h3>
                      <p>{t('profile.recent.emptyText')}</p>
                      <TextAction to="/mountains">
                        {t('profile.exploreHikes')} <ArrowRight size={17} aria-hidden="true" />
                      </TextAction>
                    </EmptyState>
                  )}
                  {!accountData.isLoading && recentActivity.length > 0 && (
                    <ActivityList>
                      {recentActivity.map((activity) => (
                        <ActivityItem key={activity.id}>
                          <ActivityIcon $type={activity.type} aria-hidden="true">
                            {activity.type === 'check-in' ? (
                              <CheckCircle2 size={19} />
                            ) : activity.type.startsWith('community-') ? (
                              <MessagesSquare size={18} />
                            ) : activity.type === 'comment' ? (
                              <MessageSquare size={18} />
                            ) : (
                              <FileText size={18} />
                            )}
                          </ActivityIcon>
                          <ActivityCopy>
                            {activity.to ? <Link to={activity.to}>{activity.title}</Link> : <strong>{activity.title}</strong>}
                            <p>{formatDate(activity.date)} | {activity.detail}</p>
                          </ActivityCopy>
                        </ActivityItem>
                      ))}
                    </ActivityList>
                  )}
                </ActivityPanel>
                <LeaderboardPanel key={accountData.profile?.updated_at ?? userId} currentUserId={userId} />
              </TwoColumnLayout>
            </Section>

            <Section aria-labelledby="contributions-heading">
              <SectionHeader>
                <div>
                  <h2 id="contributions-heading">{t('profile.contributions.title')}</h2>
                  <p>{t('profile.contributions.intro')}</p>
                </div>
                {accountData.hikes.length > 0 && (
                  <SecondaryButton type="button" onClick={() => selectSection('contribute')}>
                    {t('profile.contributions.viewRecommendations')}
                  </SecondaryButton>
                )}
              </SectionHeader>
              {!accountData.isLoading && (accountData.errors.comments || accountData.errors.hikes) && (
                <Message $error role="alert">
                  {t('profile.contributions.loadError')}
                </Message>
              )}
              {!accountData.isLoading && !accountData.errors.comments && !accountData.errors.hikes && contributionPreview.length === 0 && (
                <EmptyState>
                  <h3>{t('profile.contributions.emptyTitle')}</h3>
                  <p>{t('profile.contributions.emptyText')}</p>
                  <PrimaryButton type="button" onClick={() => selectSection('contribute')}>
                    <MapIcon size={18} aria-hidden="true" /> {t('profile.recommendHike')}
                  </PrimaryButton>
                </EmptyState>
              )}
              {!accountData.isLoading && contributionPreview.length > 0 && (
                <ContributionGrid>
                  {contributionPreview.map((activity) => (
                    <ContributionCard key={activity.id}>
                      <StatusBadge $status={activity.status}>
                        {activity.label}
                      </StatusBadge>
                      <h3>{activity.title}</h3>
                      <p>{formatDate(activity.date)}</p>
                    </ContributionCard>
                  ))}
                </ContributionGrid>
              )}
            </Section>

            <Section aria-labelledby="explore-heading">
              <SectionHeader>
                <div>
                  <h2 id="explore-heading">{t('profile.explore.title')}</h2>
                  <p>{t('profile.explore.intro')}</p>
                </div>
                <TextAction to="/mountains">
                  {t('profile.explore.more')} <ArrowRight size={17} aria-hidden="true" />
                </TextAction>
              </SectionHeader>
              {accountData.errors.guides ? (
                <Message $error role="alert">{accountData.errors.guides}</Message>
              ) : exploreGuides.length > 0 ? (
                <ExploreGrid>
                  {exploreGuides.map(({ mountain, trail }) => (
                    <MountainCard key={mountain.id} mountain={mountain} trail={trail} headingLevel={3} />
                  ))}
                </ExploreGrid>
              ) : (
                <EmptyState>
                  <h3>{t('profile.explore.emptyTitle')}</h3>
                  <p>{t('profile.explore.emptyText')}</p>
                  <PrimaryButton as={Link} to="/mountains">
                    <Compass size={18} aria-hidden="true" /> {t('profile.exploreHikes')}
                  </PrimaryButton>
                </EmptyState>
              )}
            </Section>
          </TabPanel>
        )}

        {accountSection === 'profile' && (
          <TabPanel
            id="account-panel-profile"
            role="tabpanel"
            aria-labelledby="account-tab-profile"
            tabIndex="0"
          >
            <ProfileSettingsGrid>
              <ProfileColumn>
                <ProfileEditCard>
                <ToolIntro>
                  <h2>{t('profile.settings.editTitle')}</h2>
                  <p>{t('profile.settings.editIntro')}</p>
                </ToolIntro>
                {!accountData.isLoading && accountData.errors.profile && (
                  <Message $error role="alert">{accountData.errors.profile} {t('profile.settings.refreshBeforeEditing')}</Message>
                )}
                <Form onSubmit={handleProfileUpdate} noValidate>
                  <FormFields>
                    <FullField $invalid={profileTouched.displayName && profileValidation.displayName}>
                      <label htmlFor="profile-display-name">{t('profile.settings.displayName')}</label>
                      <input
                        id="profile-display-name"
                        type="text"
                        required
                        minLength="2"
                        maxLength="60"
                        autoComplete="name"
                        value={profileForm.displayName}
                        disabled={
                          accountData.isLoading || !accountData.profileLoaded || profileStatus.type === 'loading'
                        }
                        aria-invalid={Boolean(profileTouched.displayName && profileValidation.displayName)}
                        aria-describedby="profile-display-name-help profile-display-name-error"
                        onBlur={() => setProfileTouched((current) => ({ ...current, displayName: true }))}
                        onChange={(event) => updateProfileForm('displayName', event.target.value)}
                      />
                      <small id="profile-display-name-help">{t('profile.settings.displayNameHint')}</small>
                      {profileTouched.displayName && profileValidation.displayName && (
                        <FieldError id="profile-display-name-error">{profileValidation.displayName}</FieldError>
                      )}
                    </FullField>
                    <FullField>
                      <label htmlFor="profile-bio">{t('profile.settings.biography')}</label>
                      <textarea
                        id="profile-bio"
                        maxLength="280"
                        value={profileForm.bio}
                        disabled={
                          accountData.isLoading || !accountData.profileLoaded || profileStatus.type === 'loading'
                        }
                        aria-describedby="profile-bio-help"
                        onChange={(event) => updateProfileForm('bio', event.target.value)}
                      />
                      <small id="profile-bio-help">
                        {t('profile.settings.biographyHint', { count: formatNumber(profileForm.bio.length) })}
                      </small>
                    </FullField>
                  </FormFields>
                  <ButtonRow>
                    <PrimaryButton
                      type="submit"
                      disabled={
                        accountData.isLoading ||
                        !accountData.profileLoaded ||
                        !profileHasChanges ||
                        profileStatus.type === 'loading'
                      }
                    >
                      <Save size={18} aria-hidden="true" />
                      {profileStatus.type === 'loading' ? t('profile.settings.saving') : t('profile.settings.saveProfile')}
                    </PrimaryButton>
                    <SecondaryButton
                      type="button"
                      disabled={!profileHasChanges || profileStatus.type === 'loading'}
                      onClick={() => {
                        setProfileForm(profileFormFromProfile(accountData.profile));
                        setProfileTouched({});
                        setProfileStatus({ type: 'idle', message: '' });
                      }}
                    >
                      {t('common.cancel')}
                    </SecondaryButton>
                  </ButtonRow>
                  {profileStatus.message && (
                    <Message
                      $error={profileStatus.type === 'error'}
                      role={profileStatus.type === 'error' ? 'alert' : 'status'}
                      aria-live="polite"
                    >
                      {profileStatus.message}
                    </Message>
                  )}
                </Form>
                </ProfileEditCard>

                <ProfileCommentsCard aria-label={t('profile.settings.manageComments')}>
                  <ToolIntro>
                    <h2>{t('profile.settings.manageComments')}</h2>
                    <p>{t('profile.settings.commentsIntro')}</p>
                  </ToolIntro>
                  {accountData.comments.length === 0 ? (
                    <EmptyState>
                      <h3>{t('profile.settings.noComments')}</h3>
                      <p>{t('profile.settings.noCommentsText')}</p>
                    </EmptyState>
                  ) : (
                    <ManagementList>
                      {accountData.comments.map((comment) => {
                        const mountain = relationValue(comment.mountains);
                        const trail = relationValue(comment.trails);
                        return (
                          <li key={comment.id}>
                            <div>
                              <strong>{mountain?.name ?? trail?.name ?? t('profile.fallbackGuide')}</strong>
                              <span>{formatDate(comment.created_at)} | {comment.body}</span>
                            </div>
                            <DangerButton type="button" onClick={() => handleDeleteComment(comment)}>
                              <Trash2 size={16} aria-hidden="true" /> {t('common.delete')}
                            </DangerButton>
                          </li>
                        );
                      })}
                    </ManagementList>
                  )}
                </ProfileCommentsCard>
              </ProfileColumn>

              <ProfileColumn>
                <ProfileAccountCard>
                  <ToolIntro>
                    <h2>{t('profile.settings.accountTitle')}</h2>
                    <p>{t('profile.settings.accountIntro')}</p>
                  </ToolIntro>
                  <AccountDetails>
                    <div>
                      <dt>{t('profile.settings.emailAddress')}</dt>
                      <dd>{user.email}</dd>
                    </div>
                    <div>
                      <dt>{t('profile.settings.emailStatus')}</dt>
                      <dd>{user.email_confirmed_at ? t('profile.settings.verified') : t('profile.settings.confirmationPending')}</dd>
                    </div>
                  </AccountDetails>
                  <Message>
                    <ShieldCheck size={18} aria-hidden="true" /> {t('profile.settings.emailPrivate')}
                  </Message>
                  <SecondaryButton
                    type="button"
                    disabled={sessionStatus.type === 'loading'}
                    onClick={handleSignOut}
                  >
                    <LogOut size={18} aria-hidden="true" />
                    {sessionStatus.type === 'loading' ? t('profile.settings.signingOut') : t('profile.settings.signOut')}
                  </SecondaryButton>
                </ProfileAccountCard>

                <ProfileStravaCard aria-labelledby="strava-settings-heading">
                  <ToolIntro>
                    <h2 id="strava-settings-heading">Strava</h2>
                    <p>
                      {t('profile.strava.intro', { days: STRAVA_SYNC_WINDOW_DAYS })}
                    </p>
                    <p><strong>{t('profile.strava.subscription')}</strong></p>
                  </ToolIntro>

                  {stravaData.isLoading && <p role="status">{t('profile.strava.loading')}</p>}
                  {!stravaData.isLoading && stravaData.error && (
                    <Message $error role="alert">
                      {stravaData.error}
                    </Message>
                  )}

                  {!stravaData.isLoading && !stravaData.error && !stravaData.connection?.connected && (
                    <StravaConnectButton
                      type="button"
                      aria-busy={stravaStatus.type === 'loading'}
                      aria-label={stravaStatus.type === 'loading' ? t('profile.strava.connecting') : t('profile.strava.connect')}
                      disabled={stravaStatus.type === 'loading'}
                      onClick={handleConnectStrava}
                    >
                      <img
                        src="/images/strava/connect-with-strava-orange.svg"
                        alt=""
                        width="237"
                        height="48"
                      />
                    </StravaConnectButton>
                  )}

                  {!stravaData.isLoading && !stravaData.error && stravaData.connection?.connected && (
                    <>
                      <StravaIdentity>
                        <span aria-hidden="true"><Activity size={21} /></span>
                        <div>
                          <strong>{stravaData.connection.athleteName || t('profile.strava.connectedAthlete')}</strong>
                          <small>
                            {stravaData.connection.lastSyncedAt
                              ? t('profile.strava.lastSynced', { date: formatDate(stravaData.connection.lastSyncedAt) })
                              : t('profile.strava.notSynced')}
                          </small>
                        </div>
                      </StravaIdentity>
                      <ButtonRow>
                        <PrimaryButton
                          type="button"
                          disabled={stravaStatus.type === 'loading'}
                          onClick={handleSyncStrava}
                        >
                          <RefreshCw size={18} aria-hidden="true" /> {t('profile.strava.sync')}
                        </PrimaryButton>
                        <SecondaryButton
                          type="button"
                          disabled={stravaStatus.type === 'loading'}
                          onClick={handleDisconnectStrava}
                        >
                          <Unlink size={18} aria-hidden="true" /> {t('profile.strava.disconnect')}
                        </SecondaryButton>
                      </ButtonRow>
                    </>
                  )}

                  {stravaStatus.message && (
                    <Message
                      $error={stravaStatus.type === 'error'}
                      role={stravaStatus.type === 'error' ? 'alert' : 'status'}
                      aria-live="polite"
                    >
                      {stravaStatus.message}
                    </Message>
                  )}

                  {stravaData.connection?.connected && stravaData.suggestions.length > 0 && (
                    <div>
                      <ToolIntro>
                        <h3>{t('profile.strava.suggestionsTitle')}</h3>
                        <p>{t('profile.strava.suggestionsIntro')}</p>
                      </ToolIntro>
                      <SuggestionList>
                        {stravaData.suggestions.map((suggestion) => (
                          <li key={suggestion.id}>
                            <div>
                              <h3>{suggestion.mountain?.name ?? t('profile.fallbackSummit')}</h3>
                              <p>
                                {t('profile.strava.suggestionDetail', {
                                  activity: suggestion.activity?.activityName ?? t('profile.strava.activity'),
                                  date: formatDate(suggestion.activityStartedAt),
                                  distance: formatNumber(Math.round(suggestion.minimumDistanceMeters)),
                                })}
                              </p>
                            </div>
                            <SuggestionActions>
                              <PrimaryButton
                                type="button"
                                disabled={Boolean(activeSuggestionId)}
                                onClick={() => handleConfirmStravaSuggestion(suggestion)}
                              >
                                <CheckCircle2 size={17} aria-hidden="true" />
                                {activeSuggestionId === suggestion.id ? t('profile.strava.confirming') : t('profile.strava.confirmCheckIn')}
                              </PrimaryButton>
                              <SecondaryButton
                                type="button"
                                disabled={Boolean(activeSuggestionId)}
                                onClick={() => handleDismissStravaSuggestion(suggestion)}
                              >
                                {t('profile.strava.dismiss')}
                              </SecondaryButton>
                            </SuggestionActions>
                          </li>
                        ))}
                      </SuggestionList>
                    </div>
                  )}
                </ProfileStravaCard>

                <ProfileLegalCard>
                  <ToolIntro>
                    <h2>{t('profile.legal.title')}</h2>
                    <p>{t('profile.legal.intro')}</p>
                  </ToolIntro>
                  {accountData.errors.legal && <Message $error role="alert">{accountData.errors.legal}</Message>}
                  {!accountData.errors.legal && isCurrentLegalAcceptance(accountData.legalStatus) ? (
                    <Message>
                      <ShieldCheck size={18} aria-hidden="true" />{' '}
                      {t('profile.legal.recordedOn', { date: formatDate(accountData.legalStatus.termsAcceptedAt) })}
                    </Message>
                  ) : (
                    <>
                      <p>
                        {t('profile.legal.reviewBefore')}{' '}
                        <Link to="/terms">{t('navigation.terms')}</Link> {t('profile.legal.and')}{' '}
                        <Link to="/privacy">{t('navigation.privacy')}</Link>. {t('profile.legal.reviewAfter')}
                      </p>
                      <PrimaryButton
                        type="button"
                        disabled={accountData.isLoading || legalStatus.type === 'loading'}
                        onClick={handleAcceptLegal}
                      >
                        <ShieldCheck size={18} aria-hidden="true" />
                        {legalStatus.type === 'loading' ? t('profile.legal.recording') : t('profile.legal.record')}
                      </PrimaryButton>
                    </>
                  )}
                  {legalStatus.message && (
                    <Message $error={legalStatus.type === 'error'} role={legalStatus.type === 'error' ? 'alert' : 'status'}>
                      {legalStatus.message}
                    </Message>
                  )}
                </ProfileLegalCard>

                <ProfileDangerCard>
                  <ToolIntro>
                    <h3>{t('profile.danger.title')}</h3>
                    <p>{t('profile.danger.intro')}</p>
                  </ToolIntro>
                  <Form onSubmit={handleDeleteAccount}>
                    <ConfirmationField>
                      <label htmlFor="delete-account-confirmation">{t('profile.danger.confirmLabel')}</label>
                      <input
                        id="delete-account-confirmation"
                        maxLength="6"
                        value={deleteConfirmation}
                        autoComplete="off"
                        disabled={sessionStatus.type === 'loading'}
                        onChange={(event) => setDeleteConfirmation(event.target.value)}
                      />
                    </ConfirmationField>
                    <DangerButton
                      type="submit"
                      disabled={deleteConfirmation !== 'DELETE' || sessionStatus.type === 'loading'}
                    >
                      <Trash2 size={18} aria-hidden="true" /> {t('profile.danger.deleteAction')}
                    </DangerButton>
                  </Form>
                </ProfileDangerCard>
              </ProfileColumn>
            </ProfileSettingsGrid>
            {managementStatus.message && (
              <Message
                $error={managementStatus.type === 'error'}
                role={managementStatus.type === 'error' ? 'alert' : 'status'}
                aria-live="polite"
              >
                {managementStatus.message}
              </Message>
            )}
          </TabPanel>
        )}

        {accountSection === 'contribute' && (
          <TabPanel
            id="account-panel-contribute"
            role="tabpanel"
            aria-labelledby="account-tab-contribute"
            tabIndex="0"
          >
            <ToolGrid>
              <ToolCard>
                <ToolIntro>
                  <h2>{t('profile.recommend.title')}</h2>
                  <p>{t('profile.recommend.intro')}</p>
                </ToolIntro>
                <Form onSubmit={handleHikeSubmit}>
                  <Field>
                    <label htmlFor="hike-title">{t('profile.recommend.hikeTitle')}</label>
                    <input
                      id="hike-title"
                      type="text"
                      required
                      minLength="4"
                      maxLength="80"
                      value={hikeForm.title}
                      disabled={accountData.isLoading || hikeStatus.type === 'loading'}
                      aria-describedby="hike-title-help"
                      onChange={(event) => updateHikeForm('title', event.target.value)}
                    />
                    <small id="hike-title-help">{t('profile.recommend.titleHint')}</small>
                  </Field>
                  <Field>
                    <label htmlFor="hike-difficulty">{t('profile.recommend.difficulty')}</label>
                    <select
                      id="hike-difficulty"
                      value={hikeForm.difficulty}
                      disabled={accountData.isLoading || hikeStatus.type === 'loading'}
                      onChange={(event) => updateHikeForm('difficulty', event.target.value)}
                    >
                      <option value="easy">{t('difficulty.easy.label')}</option>
                      <option value="moderate">{t('difficulty.moderate.label')}</option>
                      <option value="hard">{t('difficulty.hard.label')}</option>
                      <option value="expert">{t('difficulty.expert.label')}</option>
                    </select>
                  </Field>
                  <Field>
                    <label htmlFor="hike-description">{t('profile.recommend.description')}</label>
                    <textarea
                      id="hike-description"
                      maxLength="1200"
                      value={hikeForm.body}
                      disabled={accountData.isLoading || hikeStatus.type === 'loading'}
                      aria-describedby="hike-description-help"
                      onChange={(event) => updateHikeForm('body', event.target.value)}
                    />
                    <small id="hike-description-help">
                      {t('profile.recommend.descriptionHint', { count: formatNumber(hikeForm.body.length) })}
                    </small>
                  </Field>
                  <PrimaryButton
                    type="submit"
                    disabled={accountData.isLoading || hikeStatus.type === 'loading'}
                  >
                    <Send size={18} aria-hidden="true" />
                    {hikeStatus.type === 'loading' ? t('profile.recommend.sending') : t('profile.recommend.send')}
                  </PrimaryButton>
                  {hikeStatus.message && (
                    <Message
                      $error={hikeStatus.type === 'error'}
                      role={hikeStatus.type === 'error' ? 'alert' : 'status'}
                      aria-live="polite"
                    >
                      {hikeStatus.message}
                    </Message>
                  )}
                </Form>
              </ToolCard>

              <ToolCard>
                <ToolIntro>
                  <h2>{t('profile.recommend.yoursTitle')}</h2>
                  <p>{t('profile.recommend.yoursIntro')}</p>
                </ToolIntro>
                {accountData.isLoading && <p role="status">{t('profile.recommend.loading')}</p>}
                {!accountData.isLoading && accountData.errors.hikes && (
                  <Message $error role="alert">{accountData.errors.hikes}</Message>
                )}
                {!accountData.isLoading && !accountData.errors.hikes && accountData.hikes.length === 0 && (
                  <EmptyState>
                    <h3>{t('profile.recommend.emptyTitle')}</h3>
                    <p>{t('profile.recommend.emptyText')}</p>
                  </EmptyState>
                )}
                {!accountData.isLoading && accountData.hikes.length > 0 && (
                  <SubmissionList>
                    {accountData.hikes.map((hike) => (
                      <li key={hike.id}>
                        <strong>{hike.title}</strong>
                        <SubmissionMeta>
                          <span>{t(`difficulty.${hike.difficulty}.label`, { defaultValue: formatStatus(hike.difficulty, t) })} | {formatDate(hike.created_at)}</span>
                          <StatusBadge $status={hike.status}>{formatStatus(hike.status, t)}</StatusBadge>
                        </SubmissionMeta>
                        {hike.body && <p>{hike.body}</p>}
                        <DangerButton type="button" onClick={() => handleWithdrawHike(hike)}>
                          <Trash2 size={16} aria-hidden="true" />
                          {hike.status === 'approved' ? t('profile.recommend.remove') : t('common.delete')}
                        </DangerButton>
                      </li>
                    ))}
                  </SubmissionList>
                )}
              </ToolCard>
            </ToolGrid>
          </TabPanel>
        )}
      </Dashboard>
    </Page>
  );
}
