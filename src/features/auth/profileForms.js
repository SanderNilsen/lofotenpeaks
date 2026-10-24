import { isEmailLike } from '../../lib/profile.js';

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

export { initialProfileForm, initialHikeForm, createInitialAccountData, createInitialStravaData, profileFormFromProfile, formatStatus, relationValue, friendlyMutationError, validateProfile };
