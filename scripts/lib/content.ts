/**
 * Node-side content loading and validation (used by `npm run validate-content`
 * and the Vitest suite). Reads the same files Astro does and applies the same schemas.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import type { z } from 'astro/zod';
import {
  TopicSchema,
  SubtopicSchema,
  ExplanationSchema,
  PrerequisiteBlockSchema,
  ExerciseSetSchema,
  MisconceptionSchema,
  type Topic,
  type Subtopic,
  type Explanation,
  type PrerequisiteBlock,
  type ExerciseSet,
  type Misconception,
} from '../../src/content/schemas.ts';
import { check, evaluate } from '../../src/lib/checker.ts';
import { findCycle, type Graph } from '../../src/lib/graph.ts';
import { config } from '../../src/config.ts';

export const CONTENT_DIR = fileURLToPath(new URL('../../src/content/', import.meta.url));

export interface Content {
  topics: Topic[];
  subtopics: Subtopic[];
  explanations: Explanation[];
  prerequisites: PrerequisiteBlock[];
  exerciseSets: ExerciseSet[];
  misconceptions: Misconception[];
}

export interface LoadResult {
  content: Content;
  errors: string[];
}

function listFiles(dir: string, ext: string): string[] {
  return readdirSync(join(CONTENT_DIR, dir))
    .filter((f) => extname(f) === ext)
    .sort()
    .map((f) => join(CONTENT_DIR, dir, f));
}

function frontmatter(text: string): unknown {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  return m ? parseYaml(m[1]) : {};
}

export function loadContent(): LoadResult {
  const errors: string[] = [];

  function parseWith<T>(schema: z.ZodType<T>, data: unknown, where: string): T | null {
    const r = schema.safeParse(data);
    if (!r.success) {
      for (const issue of r.error.issues) errors.push(`${where}: ${issue.path.join('.') || '(root)'} — ${issue.message}`);
      return null;
    }
    return r.data;
  }

  function load<T extends { id: string }>(dir: string, ext: string, schema: z.ZodType<T>, read: (text: string) => unknown): T[] {
    const out: T[] = [];
    for (const file of listFiles(dir, ext)) {
      const where = `${dir}/${basename(file)}`;
      let data: unknown;
      try {
        data = read(readFileSync(file, 'utf8'));
      } catch (e) {
        errors.push(`${where}: cannot parse — ${(e as Error).message}`);
        continue;
      }
      const item = parseWith(schema, data, where);
      if (!item) continue;
      if (item.id !== basename(file, ext)) errors.push(`${where}: id "${item.id}" does not match the file name`);
      out.push(item);
    }
    return out;
  }

  function loadMdx<T>(dir: string, schema: z.ZodType<T>): (T & { id: string })[] {
    const out: (T & { id: string })[] = [];
    for (const file of listFiles(dir, '.mdx')) {
      const where = `${dir}/${basename(file)}`;
      try {
        const item = parseWith(schema, frontmatter(readFileSync(file, 'utf8')), where);
        if (item) out.push({ ...item, id: basename(file, '.mdx') });
      } catch (e) {
        errors.push(`${where}: cannot parse frontmatter — ${(e as Error).message}`);
      }
    }
    return out;
  }

  const topics = load('topics', '.yaml', TopicSchema, parseYaml);
  const subtopics = load('subtopics', '.yaml', SubtopicSchema, parseYaml);
  const exerciseSets = load('exercises', '.json', ExerciseSetSchema, JSON.parse);
  const explanations = loadMdx('explanations', ExplanationSchema);
  const prerequisites = loadMdx('prerequisites', PrerequisiteBlockSchema);

  let misconceptions: Misconception[] = [];
  try {
    const raw = parseYaml(readFileSync(join(CONTENT_DIR, 'misconceptions.yaml'), 'utf8'));
    if (!Array.isArray(raw)) errors.push('misconceptions.yaml: expected a list');
    else
      misconceptions = raw
        .map((m, i) => parseWith(MisconceptionSchema, m, `misconceptions.yaml[${i}]`))
        .filter((m): m is Misconception => m !== null);
  } catch (e) {
    errors.push(`misconceptions.yaml: cannot parse — ${(e as Error).message}`);
  }

  return { content: { topics, subtopics, explanations, prerequisites, exerciseSets, misconceptions }, errors };
}

/** The prerequisite graph: subtopic → its prerequisites; blocks have no outgoing edges. */
export function buildGraph(c: Content): Graph {
  const g: Graph = {};
  for (const b of c.prerequisites) g[b.id] = [];
  for (const s of c.subtopics) g[s.id] = [...s.prerequisites];
  return g;
}

export function validateContent(c: Content): string[] {
  const errors: string[] = [];
  const ids = (xs: { id: string }[]) => new Set(xs.map((x) => x.id));
  const dupes = (xs: { id: string }[], what: string) => {
    const seen = new Set<string>();
    for (const x of xs) {
      if (seen.has(x.id)) errors.push(`duplicate ${what} id "${x.id}"`);
      seen.add(x.id);
    }
  };

  dupes(c.topics, 'topic');
  dupes(c.subtopics, 'subtopic');
  dupes(c.explanations, 'explanation');
  dupes(c.prerequisites, 'prerequisite');
  dupes(c.exerciseSets, 'exercise set');
  dupes(c.misconceptions, 'misconception');
  dupes(c.exerciseSets.flatMap((s) => s.exercises), 'exercise');

  const topicIds = ids(c.topics);
  const subtopicIds = ids(c.subtopics);
  const blockIds = ids(c.prerequisites);
  const miscIds = ids(c.misconceptions);
  const skillIds = new Set([...subtopicIds, ...blockIds]);
  const explById = new Map(c.explanations.map((e) => [e.id, e]));
  const setById = new Map(c.exerciseSets.map((s) => [s.id, s]));

  for (const id of blockIds) if (subtopicIds.has(id)) errors.push(`id "${id}" is both a subtopic and a prerequisite block`);

  // Topics
  for (const t of c.topics) {
    for (const p of t.prerequisites) if (!blockIds.has(p)) errors.push(`topic ${t.id}: unknown prerequisite block "${p}"`);
    for (const s of t.subtopics) {
      if (!subtopicIds.has(s)) errors.push(`topic ${t.id}: unknown subtopic "${s}"`);
      else if (c.subtopics.find((x) => x.id === s)!.topicId !== t.id) errors.push(`topic ${t.id}: subtopic "${s}" has a different topicId`);
    }
    const diag = setById.get(t.diagnostic);
    if (!diag) errors.push(`topic ${t.id}: unknown diagnostic set "${t.diagnostic}"`);
    else
      for (const e of diag.exercises)
        if (!blockIds.has(e.skillId)) errors.push(`diagnostic ${diag.id}/${e.id}: skill "${e.skillId}" is not a prerequisite block`);
  }

  // Subtopics
  for (const s of c.subtopics) {
    if (!topicIds.has(s.topicId)) errors.push(`subtopic ${s.id}: unknown topic "${s.topicId}"`);
    else if (!c.topics.find((t) => t.id === s.topicId)!.subtopics.includes(s.id))
      errors.push(`subtopic ${s.id}: not listed in topic "${s.topicId}"`);
    for (const p of s.prerequisites) if (!skillIds.has(p)) errors.push(`subtopic ${s.id}: unknown prerequisite "${p}"`);
    if (s.videoKey !== undefined && !(s.videoKey in config.videos)) errors.push(`subtopic ${s.id}: unknown videoKey "${s.videoKey}"`);
    for (const [field, setId] of [['exerciseSet', s.exerciseSet], ['practiceSet', s.practiceSet]] as const) {
      if (setId === undefined) continue;
      const set = setById.get(setId);
      if (!set) {
        errors.push(`subtopic ${s.id}: unknown ${field} "${setId}"`);
        continue;
      }
      for (const e of set.exercises)
        if (e.skillId !== s.id) errors.push(`${field} ${setId}/${e.id}: skill "${e.skillId}" ≠ subtopic "${s.id}"`);
    }
    if (s.practiceSet !== undefined && s.status !== 'pilot') errors.push(`subtopic ${s.id}: practiceSet is only shown for pilot subtopics`);

    if (s.status === 'pilot') {
      const ex = s.explanations ?? [];
      if (ex.length !== 3) errors.push(`pilot subtopic ${s.id}: needs exactly 3 explanations, has ${ex.length}`);
      const styles = new Set<string>();
      for (const id of ex) {
        const e = explById.get(id);
        if (!e) {
          errors.push(`subtopic ${s.id}: unknown explanation "${id}"`);
          continue;
        }
        if (e.subtopicId !== s.id) errors.push(`explanation ${id}: subtopicId "${e.subtopicId}" ≠ "${s.id}"`);
        styles.add(e.style);
      }
      if (ex.length === 3 && styles.size !== 3) errors.push(`pilot subtopic ${s.id}: explanation styles must be distinct`);
      if (!s.exerciseSet) errors.push(`pilot subtopic ${s.id}: missing exerciseSet`);
    }
  }

  for (const e of c.explanations) if (!subtopicIds.has(e.subtopicId)) errors.push(`explanation ${e.id}: unknown subtopic "${e.subtopicId}"`);

  // Prerequisite blocks
  for (const b of c.prerequisites) {
    const set = setById.get(b.checkSet);
    if (!set) errors.push(`prerequisite ${b.id}: unknown check set "${b.checkSet}"`);
    else for (const e of set.exercises) if (e.skillId !== b.id) errors.push(`check set ${set.id}/${e.id}: skill "${e.skillId}" ≠ "${b.id}"`);
  }

  // Misconceptions
  for (const m of c.misconceptions)
    if (m.suggestPrerequisite && !skillIds.has(m.suggestPrerequisite))
      errors.push(`misconception ${m.id}: unknown suggestPrerequisite "${m.suggestPrerequisite}"`);

  // Every exercise set must be shown somewhere.
  const used = new Set<string>([
    ...c.topics.map((t) => t.diagnostic),
    ...c.prerequisites.map((b) => b.checkSet),
    ...c.subtopics.flatMap((s) => [s.exerciseSet, s.practiceSet].filter((x): x is string => Boolean(x))),
  ]);
  for (const set of c.exerciseSets) if (!used.has(set.id)) errors.push(`exercise set ${set.id}: not used by any topic, subtopic or prerequisite block`);

  // Exercises
  for (const set of c.exerciseSets) {
    for (const e of set.exercises) {
      const where = `exercise ${set.id}/${e.id}`;
      const choiceIds = (e.choices ?? []).map((ch) => ch.id);
      if (new Set(choiceIds).size !== choiceIds.length) errors.push(`${where}: duplicate choice ids`);
      if (!skillIds.has(e.skillId)) errors.push(`${where}: unknown skill "${e.skillId}"`);
      for (const w of e.wrongAnswers ?? []) if (!miscIds.has(w.misconception)) errors.push(`${where}: unknown misconception "${w.misconception}"`);
      for (const ch of e.choices ?? []) if (ch.misconception && !miscIds.has(ch.misconception)) errors.push(`${where}: unknown misconception "${ch.misconception}"`);

      if (e.type === 'choice') {
        if (!e.choices?.some((ch) => ch.id === e.answer)) errors.push(`${where}: answer "${e.answer}" is not a choice id`);
        if (check(e, e.answer).status !== 'correct') errors.push(`${where}: checker rejects the correct choice`);
        for (const ch of e.choices ?? [])
          if (ch.id !== e.answer && check(e, ch.id).status === 'correct') errors.push(`${where}: checker accepts wrong choice "${ch.id}"`);
        continue;
      }

      if (evaluate(e.answer) === null) {
        errors.push(`${where}: canonical answer "${e.answer}" cannot be parsed`);
        continue;
      }
      if (check(e, e.answer).status !== 'correct') errors.push(`${where}: checker rejects the canonical answer "${e.answer}"`);
      for (const w of e.wrongAnswers ?? []) {
        const r = check(e, w.value);
        if (r.status !== 'wrong') errors.push(`${where}: checker does not reject wrong answer "${w.value}" (got ${r.status})`);
        else if (r.misconception !== w.misconception)
          errors.push(`${where}: wrong answer "${w.value}" maps to "${r.misconception}", expected "${w.misconception}"`);
      }
    }
  }

  // Graph
  const cycle = findCycle(buildGraph(c));
  if (cycle) errors.push(`prerequisite graph has a cycle: ${cycle.join(' → ')}`);

  return errors;
}
