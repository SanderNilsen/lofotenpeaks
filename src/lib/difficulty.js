export const DIFFICULTY_LEVELS = Object.freeze(['easy', 'moderate', 'hard', 'expert']);

export const DIFFICULTY_DEFINITIONS = Object.freeze({
  easy: Object.freeze({
    label: 'Easy',
    summary: 'Suitable for most hikers with basic fitness.',
    description:
      'Typically follows clear paths or trails with limited technical difficulty. The hike may still include uneven ground, steps, or some uphill sections.',
    advice: 'Wear appropriate footwear and check current weather and trail conditions.',
    badgeTone: Object.freeze({ background: '#e4efe5', color: '#24513b' }),
    markerColor: '#2f6f5e',
  }),
  moderate: Object.freeze({
    label: 'Moderate',
    summary: 'Suitable for hikers with reasonable fitness and some hiking experience.',
    description:
      'May involve sustained uphill walking, steeper terrain, uneven or rocky sections, and a longer time on the trail.',
    advice: 'Some sections may require more careful footing, especially in wet or windy conditions.',
    badgeTone: Object.freeze({ background: '#e7eef3', color: '#245f82' }),
    markerColor: '#245f82',
  }),
  hard: Object.freeze({
    label: 'Hard',
    summary: 'Suitable for experienced hikers with good fitness.',
    description:
      'Usually involves significant elevation gain, steep or demanding terrain, long sections of sustained climbing, or areas where careful route-finding and confident movement are important.',
    advice: 'Rain, wind, snow, or ice can make these hikes considerably more difficult.',
    badgeTone: Object.freeze({ background: '#f2e6dc', color: '#9b5d2e' }),
    markerColor: '#9b5d2e',
  }),
  expert: Object.freeze({
    label: 'Expert',
    summary:
      'For highly experienced hikers with strong fitness, mountain experience, and good judgement.',
    description:
      'May involve very steep terrain, scrambling, significant exposure, difficult route-finding, or sections where a fall could have serious consequences.',
    advice:
      'These routes may require advanced navigation skills, specialised equipment, or experience with changing mountain conditions. If you are uncertain about your ability or the conditions, choose an easier route or seek advice from a qualified local guide.',
    badgeTone: Object.freeze({ background: '#ebe4e4', color: '#743737' }),
    markerColor: '#743737',
  }),
});

export const DIFFICULTY_GUIDANCE_NOTE =
  'Difficulty ratings are intended as general guidance. Weather, trail conditions, snow, ice, visibility, and individual experience can significantly affect how difficult a hike feels.';

export const DIFFICULTY_RATING_METHOD =
  'Ratings are editorial guidance rather than an automatic formula. They consider the route as a whole, including its distance, elevation gain, expected duration, and any steepness, terrain, exposure, scrambling, or route-finding demands documented in the guide.';

export function getDifficultyDefinition(value) {
  const normalizedValue = String(value ?? '').trim().toLowerCase();

  return DIFFICULTY_DEFINITIONS[normalizedValue] ?? DIFFICULTY_DEFINITIONS.moderate;
}
