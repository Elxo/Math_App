/** Serializable data passed from Astro pages to Preact islands. */
import type { ExplanationStyle } from './storage';
import type { SkillInfo, MisconceptionInfo } from './mastery';

export interface PreparedExercise {
  id: string;
  skillId: string;
  type: 'numeric' | 'expression' | 'choice';
  answer: string;
  wrongAnswers?: { value: string; misconception: string }[];
  choices?: { id: string; labelHtml: string; misconception?: string }[];
  promptHtml: string;
  hintHtml: string;
  solutionHtml: string[];
  /** For choice items: the correct option's label, for result screens. */
  answerHtml: string;
}

export interface PreparedMisconception extends MisconceptionInfo {
  id: string;
  messageHtml: string;
  suggestExplanationStyle?: ExplanationStyle;
  /** Resolved prerequisite link, if any. */
  prereq?: { id: string; title: string; url: string };
}

export interface LearningData {
  skills: Record<string, SkillInfo>;
  misconceptions: Record<string, PreparedMisconception>;
}
