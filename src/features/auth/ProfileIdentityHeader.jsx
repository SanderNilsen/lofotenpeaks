import { CalendarDays, ShieldCheck, UserCircle, RefreshCw } from 'lucide-react';
import { ProfileAvatar } from '../../components/profile/ProfileAvatar.jsx';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { ProfileHeader, ProfileIdentity, IdentityCopy, IdentityMeta, HeaderActions, PrimaryButton, SecondaryButton } from './profileStyles.js';

export function ProfileIdentityHeader({ publicDisplayName, avatarUrl, accountData, profileHasChanges, hikeHasChanges, selectSection, reloadAccount }) {
  const { t, formatDate } = useI18n();
  return (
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
  );
}
