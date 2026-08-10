import {
  AlertTriangle,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  ExternalLink,
  RefreshCw,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import styled from 'styled-components';
import { weatherLocations } from '../../data/weatherLocations.js';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { theme } from '../../styles/theme.js';

const Section = styled.section`
  margin: ${({ $compact }) => ($compact ? '0' : '0 0 34px')};
`;

const Header = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  justify-content: flex-start;
  margin-bottom: 14px;

  h2 {
    font-size: ${({ $compact }) => ($compact ? '1.2rem' : 'clamp(1.45rem, 3vw, 2rem)')};
    line-height: 1.1;
    margin: 0;
  }

  @media (max-width: 680px) {
    align-items: start;
    flex-direction: column;
    gap: 8px;
  }
`;

const SourceLink = styled.a`
  align-items: center;
  color: ${theme.colors.forest};
  display: inline-flex;
  font-size: ${({ $compact }) => ($compact ? '0.82rem' : '0.92rem')};
  font-weight: 800;
  gap: 6px;
  line-height: 1;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    border-radius: ${theme.radii.small};
    outline: 3px solid ${theme.colors.fjord};
    outline-offset: 3px;
  }
`;

const Description = styled.p`
  color: ${theme.colors.muted};
  line-height: 1.6;
  margin: -2px 0 18px;
  max-width: 720px;
`;

const Grid = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: ${({ $compact }) => ($compact ? '1fr' : 'repeat(3, minmax(0, 1fr))')};

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const Card = styled.article`
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  display: grid;
  gap: 16px;
  padding: 16px;
`;

const CardTop = styled.div`
  align-items: start;
  display: flex;
  gap: 14px;
  justify-content: space-between;
`;

const Location = styled.div`
  display: grid;
  gap: 4px;

  h3 {
    font-size: 1.2rem;
    margin: 0;
  }

  span {
    color: ${theme.colors.muted};
    font-weight: 700;
  }
`;

const Condition = styled.div`
  align-items: center;
  display: inline-flex;
  font-weight: 800;
  gap: 8px;
`;

const Temperature = styled.strong`
  font-size: 2rem;
  line-height: 1;
`;

const Metrics = styled.div`
  display: grid;
  gap: 10px;
  grid-template-columns: ${({ $compact }) => ($compact ? '1fr' : 'repeat(2, minmax(0, 1fr))')};

  div {
    align-items: start;
    display: grid;
    gap: 8px;
    grid-template-columns: 18px minmax(0, 1fr);
  }

  small {
    color: ${theme.colors.muted};
    display: block;
    font-size: 0.74rem;
    font-weight: 800;
    text-transform: uppercase;
  }

  strong {
    display: block;
    font-weight: 800;
    margin-top: 2px;
  }
`;

const Notice = styled.div`
  align-items: center;
  background: #f2e6dc;
  border: 1px solid #dfc4af;
  border-radius: ${theme.radii.medium};
  color: ${theme.colors.warning};
  display: flex;
  font-weight: 800;
  font-size: ${({ $compact }) => ($compact ? '0.92rem' : '1rem')};
  gap: 8px;
  margin-top: 12px;
  padding: 12px 14px;
`;

const Status = styled.div`
  align-items: center;
  background: ${theme.colors.surface};
  border: 1px solid ${theme.colors.line};
  border-radius: ${theme.radii.medium};
  color: ${theme.colors.muted};
  display: flex;
  font-weight: 800;
  gap: 8px;
  padding: 16px;
`;

const LastUpdated = styled.p`
  color: ${theme.colors.muted};
  font-size: 0.92rem;
  margin: 12px 0 0;
`;

const weatherCodeMap = {
  0: { key: 'clear', icon: Sun },
  1: { key: 'mostlyClear', icon: CloudSun },
  2: { key: 'partlyCloudy', icon: CloudSun },
  3: { key: 'overcast', icon: Cloud },
  45: { key: 'fog', icon: CloudFog },
  48: { key: 'rimeFog', icon: CloudFog },
  51: { key: 'lightDrizzle', icon: CloudRain },
  53: { key: 'drizzle', icon: CloudRain },
  55: { key: 'heavyDrizzle', icon: CloudRain },
  56: { key: 'freezingDrizzle', icon: CloudSnow },
  57: { key: 'freezingDrizzle', icon: CloudSnow },
  61: { key: 'lightRain', icon: CloudRain },
  63: { key: 'rain', icon: CloudRain },
  65: { key: 'heavyRain', icon: CloudRain },
  66: { key: 'freezingRain', icon: CloudSnow },
  67: { key: 'freezingRain', icon: CloudSnow },
  71: { key: 'lightSnow', icon: CloudSnow },
  73: { key: 'snow', icon: CloudSnow },
  75: { key: 'heavySnow', icon: CloudSnow },
  77: { key: 'snowGrains', icon: CloudSnow },
  80: { key: 'rainShowers', icon: CloudRain },
  81: { key: 'rainShowers', icon: CloudRain },
  82: { key: 'heavyShowers', icon: CloudRain },
  85: { key: 'snowShowers', icon: CloudSnow },
  86: { key: 'snowShowers', icon: CloudSnow },
  95: { key: 'thunderstorm', icon: CloudLightning },
  96: { key: 'thunderstorm', icon: CloudLightning },
  99: { key: 'thunderstorm', icon: CloudLightning },
};

function formatNumber(value, locale, maximumFractionDigits = 0) {
  if (typeof value !== 'number') {
    return '-';
  }

  return value.toLocaleString(locale, { maximumFractionDigits });
}

function getWeatherDescription(code, t) {
  const condition = weatherCodeMap[code] ?? { key: 'update', icon: Cloud };

  return {
    ...condition,
    label: t(`weather.conditions.${condition.key}`),
  };
}

function buildWeatherUrl(location) {
  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: 'temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_gusts_10m',
    timezone: 'Europe/Oslo',
    wind_speed_unit: 'ms',
  });

  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

async function fetchLocationWeather(location, signal) {
  const response = await fetch(buildWeatherUrl(location), { signal });

  if (!response.ok) {
    throw new Error(`Weather request failed for ${location.name}`);
  }

  const data = await response.json();

  return {
    ...location,
    current: data.current,
    currentUnits: data.current_units,
  };
}

export function MountainWeatherPanel({
  title,
  description,
  locationIds,
  locations,
  compact = false,
  showNotice = true,
}) {
  const { localeTag, t } = useI18n();
  const [weather, setWeather] = useState([]);
  const [status, setStatus] = useState('loading');
  const [updatedAt, setUpdatedAt] = useState(null);
  const headingId = useId();
  const locationIdsKey = (locationIds ?? []).join('|');
  const customLocationsKey = (locations ?? [])
    .map((location) => `${location.id}:${location.latitude}:${location.longitude}`)
    .join('|');
  const selectedLocations = useMemo(() => {
    if (locations?.length) {
      return locations;
    }

    if (!locationIdsKey) {
      return weatherLocations;
    }

    const selectedIds = new Set(locationIdsKey.split('|'));
    return weatherLocations.filter((location) => selectedIds.has(location.id));
  }, [customLocationsKey, locationIdsKey, locations]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadWeather() {
      if (selectedLocations.length === 0) {
        setWeather([]);
        setUpdatedAt(null);
        setStatus('empty');
        return;
      }

      setStatus('loading');

      try {
        const weatherData = await Promise.all(
          selectedLocations.map((location) => fetchLocationWeather(location, controller.signal)),
        );

        setWeather(weatherData);
        setUpdatedAt(new Date());
        setStatus('ready');
      } catch (error) {
        if (error.name !== 'AbortError') {
          setStatus('error');
        }
      }
    }

    loadWeather();

    return () => controller.abort();
  }, [selectedLocations]);

  const updatedLabel = useMemo(() => {
    if (!updatedAt) {
      return null;
    }

    return updatedAt.toLocaleTimeString(localeTag, {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Oslo',
    });
  }, [localeTag, updatedAt]);

  return (
    <Section $compact={compact} aria-labelledby={headingId}>
      <Header $compact={compact}>
        <h2 id={headingId}>{title ?? t('weather.defaultTitle')}</h2>
        <SourceLink $compact={compact} href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Open-Meteo <ExternalLink size={14} aria-hidden="true" />
        </SourceLink>
      </Header>

      {description && <Description>{description}</Description>}

      {status === 'loading' && (
        <Status>
          <RefreshCw size={18} aria-hidden="true" /> {t('weather.loading')}
        </Status>
      )}

      {status === 'error' && (
        <Status>
          <AlertTriangle size={18} aria-hidden="true" /> {t('weather.unavailable')}
        </Status>
      )}

      {status === 'empty' && (
        <Status>
          <AlertTriangle size={18} aria-hidden="true" /> {t('weather.locationMissing')}
        </Status>
      )}

      {status === 'ready' && (
        <>
          <Grid $compact={compact}>
            {weather.map((location) => {
              const condition = getWeatherDescription(location.current.weather_code, t);
              const ConditionIcon = condition.icon;
              const currentUnit = location.currentUnits.temperature_2m;
              const windUnit = location.currentUnits.wind_speed_10m;
              const precipitationUnit = location.currentUnits.precipitation;

              return (
                <Card key={location.id}>
                  <CardTop>
                    <Location>
                      <h3>{location.name}</h3>
                      {location.area && <span>{location.area}</span>}
                    </Location>
                    <Temperature>
                      {formatNumber(location.current.temperature_2m, localeTag)}
                      {currentUnit}
                    </Temperature>
                  </CardTop>

                  <Condition>
                    <ConditionIcon size={20} aria-hidden="true" /> {condition.label}
                  </Condition>

                  <Metrics $compact={compact}>
                    <div>
                      <Thermometer size={17} aria-hidden="true" />
                      <span>
                        <small>{t('weather.feelsLike')}</small>
                        <strong>
                          {formatNumber(location.current.apparent_temperature, localeTag)}
                          {currentUnit}
                        </strong>
                      </span>
                    </div>
                    <div>
                      <Wind size={17} aria-hidden="true" />
                      <span>
                        <small>{t('weather.wind')}</small>
                        <strong>
                          {formatNumber(location.current.wind_speed_10m, localeTag, 1)} {windUnit}
                        </strong>
                      </span>
                    </div>
                    <div>
                      <Wind size={17} aria-hidden="true" />
                      <span>
                        <small>{t('weather.gusts')}</small>
                        <strong>
                          {formatNumber(location.current.wind_gusts_10m, localeTag, 1)} {windUnit}
                        </strong>
                      </span>
                    </div>
                    <div>
                      <Droplets size={17} aria-hidden="true" />
                      <span>
                        <small>{t('weather.precipitation')}</small>
                        <strong>
                          {formatNumber(location.current.precipitation, localeTag, 1)} {precipitationUnit}
                        </strong>
                      </span>
                    </div>
                  </Metrics>
                </Card>
              );
            })}
          </Grid>
          {showNotice && (
            <Notice $compact={compact}>
              <AlertTriangle size={18} aria-hidden="true" /> {t('weather.notice')}
            </Notice>
          )}
          {updatedLabel && <LastUpdated>{t('weather.updated', { time: updatedLabel })}</LastUpdated>}
        </>
      )}
    </Section>
  );
}
