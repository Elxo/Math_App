/** Build-time content accessors (Astro only). */
import { getCollection, getEntry } from 'astro:content';
import { renderMath } from './render-math';
import { routes } from './url';
import type { Exercise, ExerciseSet } from '../content/schemas';
import { lv } from '../i18n/lv';
import type { LearningData, PreparedExercise, PreparedMisconception } from './types';
import type { SkillInfo } from './mastery';

export async function getTopics() {
  const topics = await getCollection('topics');
  return topics.map((t) => t.data).sort((a, b) => a.order - b.order);
}

export async function getSubtopics() {
  return (await getCollection('subtopics')).map((s) => s.data);
}

export async function getBlocks() {
  return await getCollection('prerequisites');
}

export async function getExerciseSet(id: string) {
  const entry = await getEntry('exercises', id);
  if (!entry) throw new Error(`Unknown exercise set ${id}`);
  return entry.data;
}

/** The source line shown under an exercise set. */
export function setSource(set: ExerciseSet): string {
  if (set.source) return set.source;
  const viaaBased = set.exercises.every((e) => e.meta?.origin === 'original' && e.meta.anchor.startsWith('viaa-'));
  return viaaBased ? lv.exercise.sourceViaa : lv.exercise.sourceOriginal;
}

/** True if any item in the sets has not been reviewed yet (meta.reviewed: false). */
export function hasUnreviewedItems(...sets: ExerciseSet[]): boolean {
  return sets.some((s) => s.exercises.some((e) => e.meta?.reviewed === false));
}

export function prepareExercise(e: Exercise): PreparedExercise {
  const correct = e.choices?.find((c) => c.id === e.answer);
  return {
    id: e.id,
    skillId: e.skillId,
    type: e.type,
    answer: e.answer,
    wrongAnswers: e.wrongAnswers,
    choices: e.choices?.map((c) => ({ id: c.id, labelHtml: renderMath(c.label), misconception: c.misconception })),
    promptHtml: renderMath(e.prompt),
    hintHtml: renderMath(e.hint),
    solutionHtml: e.solution.map((line) => renderMath(line)),
    answerHtml: correct ? renderMath(correct.label) : renderMath(answerToTex(e.answer)),
  };
}

/** Display a mathjs answer as LaTeX with a decimal comma, e.g. "-4/5" → $-\frac{4}{5}$. */
export function answerToTex(answer: string): string {
  let tex = answer
    .replace(/sqrt\(([^)]+)\)/g, '\\sqrt{$1}')
    .replace(/(\d)\.(\d)/g, '$1{,}$2');
  const frac = /^(-?)([^/]+)\/([^/]+)$/.exec(tex);
  if (frac) tex = `${frac[1]}\\frac{${frac[2]}}{${frac[3]}}`;
  return `$${tex}$`;
}

/** Everything islands need for mastery and recommendations. */
export async function getLearningData(): Promise<LearningData> {
  const [subtopics, blocks, miscs] = await Promise.all([getSubtopics(), getBlocks(), getCollection('misconceptions')]);
  const skills: Record<string, SkillInfo> = {};
  for (const s of subtopics) {
    skills[s.id] = {
      id: s.id,
      title: s.title,
      kind: 'subtopic',
      prerequisites: s.prerequisites,
      url: s.status === 'pilot' ? routes.subtopic(s.topicId, s.id) : undefined,
      diagnosticUrl: routes.diagnostic(s.topicId),
    };
  }
  for (const b of blocks) {
    skills[b.id] = { id: b.id, title: b.data.title, kind: 'prerequisite', prerequisites: [], url: routes.prereq(b.id) };
  }
  const misconceptions: Record<string, PreparedMisconception> = {};
  for (const { data: m } of miscs) {
    const p = m.suggestPrerequisite ? skills[m.suggestPrerequisite] : undefined;
    misconceptions[m.id] = {
      id: m.id,
      label: m.label,
      messageHtml: renderMath(m.message),
      suggestExplanationStyle: m.suggestExplanationStyle,
      suggestPrerequisite: m.suggestPrerequisite,
      prereq: p?.url ? { id: p.id, title: p.title, url: p.url } : undefined,
    };
  }
  return { skills, misconceptions };
}
