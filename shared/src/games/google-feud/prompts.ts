import { CULTURE_PROMPTS } from './prompts/culture.ts';
import { EVERYDAY_PROMPTS } from './prompts/everyday.ts';
import { PEOPLE_PROMPTS } from './prompts/people.ts';
import { QUESTIONS_PROMPTS } from './prompts/questions.ts';

export type FeudCategory = 'Questions' | 'Everyday' | 'Culture' | 'People';

export interface FeudAnswer {
  text: string;
  aliases?: string[];
}

export interface FeudPrompt {
  id: string;
  category: FeudCategory;
  prefix: string;
  answers: FeudAnswer[]; // 10 answers ranked #1 (10000) to #10 (1000)
  plausibleMisses?: string[]; // realistic near-miss guesses for the bot
}

export const FEUD_PROMPTS: FeudPrompt[] = [
  ...QUESTIONS_PROMPTS,
  ...EVERYDAY_PROMPTS,
  ...CULTURE_PROMPTS,
  ...PEOPLE_PROMPTS,
];

export const BOT_WRONG_GUESSES = [
  'best option nearby',
  'youtube tutorial',
  'reddit advice',
  'cheap alternative',
  'quick checklist',
  'home remedy',
  'beginner tips',
  'expert guide',
];
