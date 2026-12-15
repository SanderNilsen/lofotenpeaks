import styled from 'styled-components';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { DIFFICULTY_LEVELS, getLocalizedDifficultyDefinition } from '../../lib/difficulty.js';
import { theme } from '../../styles/theme.js';

const BadgeBase = styled.span`
  display: inline-flex;
  align-items: center;
  width: fit-content;
  border-radius: ${theme.radii.small};
  background: ${({ $tone }) => $tone.background};
  color: ${({ $tone }) => $tone.color};
  font-size: 0.78rem;
  font-weight: 700;
  line-height: 1;
  padding: 7px 9px;
  text-transform: uppercase;
`;

export function DifficultyBadge({ difficulty }) {
  const { t } = useI18n();
  if (!DIFFICULTY_LEVELS.includes(difficulty)) return null;
  const definition = getLocalizedDifficultyDefinition(difficulty, t);

  return (
    <BadgeBase $tone={definition.badgeTone}>
      {definition.label}
    </BadgeBase>
  );
}
