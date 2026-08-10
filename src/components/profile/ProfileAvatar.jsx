import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { theme } from '../../styles/theme.js';

const AvatarImage = styled.img`
  background: ${theme.colors.background};
  border: 2px solid ${theme.colors.surface};
  border-radius: 50%;
  box-shadow: 0 0 0 1px ${theme.colors.line};
  flex: 0 0 auto;
  height: ${({ $size }) => ($size === 'small' ? '34px' : '76px')};
  object-fit: cover;
  width: ${({ $size }) => ($size === 'small' ? '34px' : '76px')};
`;

const AvatarFallback = styled.div`
  align-items: center;
  background: ${theme.colors.forest};
  border: 2px solid ${theme.colors.surface};
  border-radius: 50%;
  box-shadow: 0 0 0 1px ${theme.colors.line};
  color: ${theme.colors.surface};
  display: flex;
  flex: 0 0 auto;
  font-size: ${({ $size }) => ($size === 'small' ? '0.78rem' : '1.3rem')};
  font-weight: 900;
  height: ${({ $size }) => ($size === 'small' ? '34px' : '76px')};
  justify-content: center;
  text-transform: uppercase;
  width: ${({ $size }) => ($size === 'small' ? '34px' : '76px')};
`;

function getInitials(name) {
  return String(name || 'Hiker')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('');
}

export function ProfileAvatar({ name, size = 'default', src }) {
  const { t } = useI18n();
  const [imageFailed, setImageFailed] = useState(false);
  const accessibleName = name || t('profile.avatar.hiker');

  useEffect(() => {
    setImageFailed(false);
  }, [src]);

  if (src && !imageFailed) {
    return (
      <AvatarImage
        $size={size}
        src={src}
        alt={t('profile.avatar.imageAlt', { name: accessibleName })}
        width={size === 'small' ? '34' : '76'}
        height={size === 'small' ? '34' : '76'}
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setImageFailed(true)}
      />
    );
  }

  return (
    <AvatarFallback $size={size} role="img" aria-label={t('profile.avatar.fallbackLabel', { name: accessibleName })}>
      {getInitials(accessibleName)}
    </AvatarFallback>
  );
}
