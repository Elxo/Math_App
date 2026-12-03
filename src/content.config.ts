import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import {
  TopicSchema,
  SubtopicSchema,
  ExplanationSchema,
  PrerequisiteBlockSchema,
  ExerciseSetSchema,
  MisconceptionSchema,
} from './content/schemas';

const byId = ({ data }: { data: Record<string, unknown> }) => String(data.id);

const topics = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/topics', generateId: byId }),
  schema: TopicSchema,
});

const subtopics = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/subtopics', generateId: byId }),
  schema: SubtopicSchema,
});

const explanations = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/explanations' }),
  schema: ExplanationSchema,
});

const prerequisites = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/prerequisites' }),
  schema: PrerequisiteBlockSchema,
});

const exercises = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/exercises', generateId: byId }),
  schema: ExerciseSetSchema,
});

const misconceptions = defineCollection({
  loader: file('./src/content/misconceptions.yaml'),
  schema: MisconceptionSchema,
});

export const collections = { topics, subtopics, explanations, prerequisites, exercises, misconceptions };
