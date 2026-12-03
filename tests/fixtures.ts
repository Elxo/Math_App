/** Small hand-made island props for component tests (plain-text "HTML"). */
import type { LearningData, PreparedExercise } from '../src/lib/types';

export const numeric = (id: string, skillId: string, answer: string, wrong: [string, string][] = []): PreparedExercise => ({
  id,
  skillId,
  type: 'numeric',
  answer,
  wrongAnswers: wrong.map(([value, misconception]) => ({ value, misconception })),
  promptHtml: `Prompt ${id}`,
  hintHtml: `Hint ${id}`,
  solutionHtml: [`Solution ${id}`],
  answerHtml: answer,
});

export const choice = (id: string, skillId: string, answer: string, ids: string[]): PreparedExercise => ({
  id,
  skillId,
  type: 'choice',
  answer,
  choices: ids.map((c) => ({ id: c, labelHtml: `Option ${c}` })),
  promptHtml: `Prompt ${id}`,
  hintHtml: `Hint ${id}`,
  solutionHtml: [`Solution ${id}`],
  answerHtml: answer,
});

export const learningData: LearningData = {
  skills: {
    sub: { id: 'sub', title: 'Apakštēma', kind: 'subtopic', prerequisites: ['pre'], url: '/sub/', diagnosticUrl: '/diag/' },
    pre: { id: 'pre', title: 'Priekšzināšana', kind: 'prerequisite', prerequisites: [], url: '/pre/' },
  },
  misconceptions: {
    'quadrant-sign': {
      id: 'quadrant-sign',
      label: 'zīme',
      messageHtml: 'Skaitlis ir pareizs, bet zīme — nē.',
      suggestExplanationStyle: 'step_by_step',
    },
  },
};
