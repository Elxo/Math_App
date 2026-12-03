/**
 * Zod schemas for all content. Shared by Astro content collections
 * (src/content.config.ts) and the validation script / tests, which run outside Astro.
 */
import { z } from 'astro/zod';

export const explanationStyles = ['visual', 'step_by_step', 'example'] as const;
export const ExplanationStyleSchema = z.enum(explanationStyles);
export type ExplanationStyle = z.infer<typeof ExplanationStyleSchema>;

export const TopicSchema = z.object({
  id: z.string(),
  title: z.string(),
  intro: z.string(),
  order: z.number().int(),
  prerequisites: z.array(z.string()),
  subtopics: z.array(z.string()).min(1),
  diagnostic: z.string(),
});
export type Topic = z.infer<typeof TopicSchema>;

export const SubtopicSchema = z.object({
  id: z.string(),
  topicId: z.string(),
  title: z.string(),
  status: z.enum(['pilot', 'coming_soon']),
  /** Prerequisite block ids or other subtopic ids. */
  prerequisites: z.array(z.string()),
  videoKey: z.string().optional(),
  explanations: z.array(z.string()).optional(),
  exerciseSet: z.string().optional(),
  /** Second set shown as "Treniņš eksāmenam" (pilot only). */
  practiceSet: z.string().optional(),
});
export type Subtopic = z.infer<typeof SubtopicSchema>;

/** Frontmatter of an explanation MDX file (the id is the file name). */
export const ExplanationSchema = z.object({
  subtopicId: z.string(),
  style: ExplanationStyleSchema,
  title: z.string(),
  reviewed: z.boolean(),
});
export type Explanation = z.infer<typeof ExplanationSchema> & { id: string };

/** Frontmatter of a prerequisite block MDX file (the id is the file name). */
export const PrerequisiteBlockSchema = z.object({
  title: z.string(),
  grade: z.string(),
  checkSet: z.string(),
  reviewed: z.boolean(),
});
export type PrerequisiteBlock = z.infer<typeof PrerequisiteBlockSchema> & { id: string };

export const ChoiceSchema = z.object({
  id: z.string(),
  label: z.string(),
  misconception: z.string().optional(),
});

export const ExerciseSchema = z
  .object({
    id: z.string(),
    /** Subtopic id or prerequisite block id this item measures. */
    skillId: z.string(),
    type: z.enum(['numeric', 'expression', 'choice']),
    prompt: z.string(),
    /** Canonical answer (mathjs-parsable); for "choice" the correct option id. */
    answer: z.string(),
    choices: z.array(ChoiceSchema).optional(),
    wrongAnswers: z.array(z.object({ value: z.string(), misconception: z.string() })).optional(),
    hint: z.string(),
    solution: z.array(z.string()).min(1),
    /** Provenance of an item (variants sets). */
    meta: z
      .object({
        /** Exam task this item is modelled on, e.g. "viaa-2026-30". */
        anchor: z.string(),
        /** "original" = written for this site. */
        origin: z.string(),
        /** false until a teacher has checked the item. */
        reviewed: z.boolean(),
      })
      .optional(),
  })
  .refine((e) => e.type !== 'choice' || (e.choices && e.choices.length >= 2), {
    message: 'choice exercises need at least 2 choices',
  });
export type Exercise = z.infer<typeof ExerciseSchema>;

export const ExerciseSetSchema = z.object({
  id: z.string(),
  title: z.string(),
  /** Source line shown under the set; derived from item meta when omitted. */
  source: z.string().optional(),
  exercises: z.array(ExerciseSchema).min(1),
});
export type ExerciseSet = z.infer<typeof ExerciseSetSchema>;

export const MisconceptionSchema = z.object({
  id: z.string(),
  /** Friendly feedback shown after a matching wrong answer. */
  message: z.string(),
  /** Short clause used in recommendation reasons: "kļūdas bieži saistītas ar to, ka <label>". */
  label: z.string(),
  suggestExplanationStyle: ExplanationStyleSchema.optional(),
  suggestPrerequisite: z.string().optional(),
});
export type Misconception = z.infer<typeof MisconceptionSchema>;
