export const DIFFICULTY_LEVELS = Object.freeze(['easy', 'moderate', 'hard', 'expert']);

export const DIFFICULTY_DEFINITIONS = Object.freeze({
  easy: Object.freeze({
    badgeTone: Object.freeze({ background: '#e4efe5', color: '#24513b' }),
    markerColor: '#2f6f5e',
  }),
  moderate: Object.freeze({
    badgeTone: Object.freeze({ background: '#e7eef3', color: '#245f82' }),
    markerColor: '#245f82',
  }),
  hard: Object.freeze({
    badgeTone: Object.freeze({ background: '#f2e6dc', color: '#9b5d2e' }),
    markerColor: '#9b5d2e',
  }),
  expert: Object.freeze({
    badgeTone: Object.freeze({ background: '#ebe4e4', color: '#743737' }),
    markerColor: '#743737',
  }),
});

export function getDifficultyDefinition(value) {
  const normalizedValue = String(value ?? '').trim().toLowerCase();

  return DIFFICULTY_DEFINITIONS[normalizedValue] ?? DIFFICULTY_DEFINITIONS.moderate;
}

export function getLocalizedDifficultyDefinition(value, t) {
  const normalizedValue = String(value ?? '').trim().toLowerCase();
  const level = DIFFICULTY_LEVELS.includes(normalizedValue) ? normalizedValue : 'moderate';

  return {
    ...DIFFICULTY_DEFINITIONS[level],
    label: t(`difficulty.${level}.label`),
    summary: t(`difficulty.${level}.summary`),
    description: t(`difficulty.${level}.description`),
    advice: t(`difficulty.${level}.advice`),
  };
}
