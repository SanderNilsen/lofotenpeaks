import styled from 'styled-components';
import { getDifficultyDefinition } from '../../lib/difficulty.js';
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
  const definition = getDifficultyDefinition(difficulty);

  return (
    <BadgeBase $tone={definition.badgeTone}>
      {definition.label}
    </BadgeBase>
  );
}
