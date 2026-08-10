import { CheckCircle2, LogIn, MapPin, Navigation } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { createMountainCheckIn, getTodayCheckInForMountain } from '../../lib/supabase/api.js';
import { theme } from '../../styles/theme.js';
import { useAuth } from '../../features/auth/AuthProvider.jsx';
import { useI18n } from '../../i18n/I18nProvider.jsx';

const Panel = styled.section`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  display: grid;
  gap: 14px;
  padding: 18px;

  h2 {
    align-items: center;
    display: flex;
    font-size: 1.2rem;
    gap: 8px;
    margin: 0;
  }

  p {
    color: ${theme.colors.muted};
    line-height: 1.55;
    margin: 0;
  }
`;

const Action = styled.button`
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

  &:disabled {
    cursor: not-allowed;
    opacity: 0.65;
  }

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }
`;

const SecondaryAction = styled(Action)`
  background: ${theme.colors.background};
  border: 1px solid ${theme.colors.line};
  color: ${theme.colors.ink};
`;

const ActionRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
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
  min-height: 44px;
  padding: 10px 14px;
  text-decoration: none;

  &:focus-visible {
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }
`;

const Message = styled.p`
  align-items: center;
  background: ${({ $error }) => ($error ? '#f2e6dc' : theme.colors.background)};
  border: 1px solid ${({ $error }) => ($error ? '#dfc4af' : theme.colors.line)};
  border-radius: ${theme.radii.small};
  color: ${({ $error }) => ($error ? theme.colors.warning : theme.colors.muted)};
  display: flex;
  font-weight: 800;
  gap: 8px;
  padding: 11px;
`;

function getFriendlyError(error, t) {
  if (error?.code === '23505') {
    return t('checkIn.alreadyToday');
  }

  if (error?.message?.includes('Location is required')) {
    return t('checkIn.locationRequired');
  }

  if (error?.message?.includes('within') && error?.message?.includes('summit')) {
    return t('checkIn.nearSummitRequired');
  }

  if (error?.message?.includes('Accept the current Terms')) {
    return t('checkIn.acceptTerms');
  }

  return t('checkIn.saveError');
}

function formatAccuracy(value, formatNumber) {
  const accuracy = Number(value);

  if (!Number.isFinite(accuracy)) {
    return '';
  }

  return accuracy >= 1000
    ? `±${formatNumber(accuracy / 1000, { maximumFractionDigits: 1 })} km`
    : `±${formatNumber(Math.round(accuracy))} m`;
}

function formatPoints(value, t, formatNumber) {
  const points = Number(value);
  const safePoints = Number.isFinite(points) ? points : 10;

  return safePoints === 1
    ? t('checkIn.pointOne')
    : t('checkIn.pointMany', { count: formatNumber(safePoints) });
}

function getLocationErrorMessage(error, t) {
  if (error?.message?.toLowerCase().includes('secure origins')) {
    return t('checkIn.secureOrigin');
  }

  if (error?.code === 1) {
    return t('checkIn.locationPermissionDenied');
  }

  if (error?.code === 2) {
    return t('checkIn.locationPositionUnavailable');
  }

  if (error?.code === 3) {
    return t('checkIn.locationTimedOut');
  }

  return t('checkIn.locationReadError');
}

function CheckInPanelContent({ trail }) {
  const { formatNumber, t } = useI18n();
  const { isConfigured, isLoading: authIsLoading, user } = useAuth();
  const [todayCheckIn, setTodayCheckIn] = useState(null);
  const [location, setLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState({ type: 'idle', message: '' });
  const [status, setStatus] = useState({ type: 'idle', message: '' });
  const checkInPoints = trail?.checkInPoints ?? 10;

  useEffect(() => {
    if (!isConfigured || !user || !trail?.mountainId) {
      setTodayCheckIn(null);
      return undefined;
    }

    let isMounted = true;
    setStatus({ type: 'loading', message: '' });

    getTodayCheckInForMountain({ userId: user.id, mountainId: trail.mountainId })
      .then((checkIn) => {
        if (isMounted) {
          setTodayCheckIn(checkIn);
          setStatus({ type: 'idle', message: '' });
        }
      })
      .catch((error) => {
        if (isMounted) {
          setStatus({ type: 'error', message: t('checkIn.loadError') });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isConfigured, t, trail?.mountainId, user?.id]);

  async function handleCheckIn() {
    if (!location) {
      setStatus({
        type: 'error',
        message: t('checkIn.locationRequired'),
      });
      return;
    }

    setStatus({ type: 'loading', message: '' });

    try {
      const checkIn = await createMountainCheckIn({
        mountainId: trail.mountainId,
        trailId: trail.id,
        location,
      });
      setTodayCheckIn(checkIn);
      setStatus({
        type: 'success',
        message: t('checkIn.saved', { points: formatPoints(checkIn.points, t, formatNumber) }),
      });
    } catch (error) {
      setStatus({ type: 'error', message: getFriendlyError(error, t) });
    }
  }

  function handleUseLocation() {
    if (!navigator.geolocation) {
      setLocationStatus({ type: 'error', message: t('checkIn.locationUnavailable') });
      return;
    }

    setLocationStatus({ type: 'loading', message: t('checkIn.findingLocation') });

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };
        setLocation(nextLocation);
        setLocationStatus({
          type: 'success',
          message: t('checkIn.locationReady', { accuracy: formatAccuracy(nextLocation.accuracy, formatNumber) }),
        });
      },
      (error) => {
        setLocation(null);
        setLocationStatus({ type: 'error', message: getLocationErrorMessage(error, t) });
      },
      {
        enableHighAccuracy: true,
        maximumAge: 60000,
        timeout: 10000,
      },
    );
  }

  return (
    <Panel>
      <h2>
        <MapPin size={18} aria-hidden="true" /> {t('checkIn.title')}
      </h2>
      {!isConfigured && <p>{t('checkIn.notConnected')}</p>}
      {isConfigured && authIsLoading && <p>{t('checkIn.checkingAccount')}</p>}
      {isConfigured && !authIsLoading && !user && (
        <>
          <p>{t('checkIn.signInText')}</p>
          <AccountLink to="/account">
            <LogIn size={18} aria-hidden="true" /> {t('checkIn.signIn')}
          </AccountLink>
        </>
      )}
      {isConfigured && !authIsLoading && user && todayCheckIn && (
        <Message>
          <CheckCircle2 size={17} aria-hidden="true" />{' '}
          {t('checkIn.checkedInToday', { points: formatPoints(todayCheckIn.points, t, formatNumber) })}
        </Message>
      )}
      {isConfigured && !authIsLoading && user && !todayCheckIn && (
        <>
          <p>
            {t('checkIn.instructions', { points: formatPoints(checkInPoints, t, formatNumber) })}
          </p>
          <ActionRow>
            <SecondaryAction
              type="button"
              disabled={locationStatus.type === 'loading' || status.type === 'loading'}
              onClick={handleUseLocation}
            >
              <Navigation size={18} aria-hidden="true" /> {t('checkIn.useLocation')}
            </SecondaryAction>
            <Action type="button" disabled={!location || status.type === 'loading'} onClick={handleCheckIn}>
              <CheckCircle2 size={18} aria-hidden="true" /> {t('checkIn.checkIn')}
            </Action>
          </ActionRow>
        </>
      )}
      {locationStatus.message && (
        <Message role="status" aria-live="polite" $error={locationStatus.type === 'error'}>
          {locationStatus.message}
        </Message>
      )}
      {status.message && (
        <Message role="status" aria-live="polite" $error={status.type === 'error'}>
          {status.message}
        </Message>
      )}
    </Panel>
  );
}

export function CheckInPanel({ trail }) {
  return <CheckInPanelContent trail={trail} />;
}

export default CheckInPanel;
