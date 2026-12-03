import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadContent, validateContent, CONTENT_DIR, type Content } from '../scripts/lib/content';

const clone = (c: Content): Content => structuredClone(c);

describe('content', () => {
  const { content, errors } = loadContent();

  it('loads without schema errors', () => {
    expect(errors).toEqual([]);
  });

  it('passes validation', () => {
    expect(validateContent(content)).toEqual([]);
  });

  it('has the pilot structure from the spec', () => {
    expect(content.topics.map((t) => t.id).sort()).toEqual(['pakapes-saknes-logaritmi', 'trigonometrija', 'varbutiba']);
    const pilots = content.subtopics.filter((s) => s.status === 'pilot').map((s) => s.id).sort();
    expect(pilots).toEqual(['klasiska-varbutiba', 'logaritma-definicija', 'vienibas-rinkis']);
    for (const id of pilots) {
      const set = content.exerciseSets.find((s) => s.id === content.subtopics.find((x) => x.id === id)!.exerciseSet)!;
      expect(set.exercises).toHaveLength(8);
    }
    for (const t of content.topics) {
      expect(content.exerciseSets.find((s) => s.id === t.diagnostic)!.exercises).toHaveLength(6);
    }
    expect(content.prerequisites).toHaveLength(10);
    expect(content.misconceptions).toHaveLength(16);
  });

  it('every explanation and prerequisite MDX file has a `reviewed` flag in its frontmatter', () => {
    const files = ['explanations', 'prerequisites'].flatMap((d) =>
      readdirSync(join(CONTENT_DIR, d))
        .filter((f) => f.endsWith('.mdx'))
        .map((f) => join(CONTENT_DIR, d, f)),
    );
    expect(files).toHaveLength(19);
    for (const f of files) {
      const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(f, 'utf8'))?.[1] ?? '';
      expect(fm, f).toMatch(/^reviewed: (true|false)\s*$/m);
    }
    for (const e of [...content.explanations, ...content.prerequisites]) expect(typeof e.reviewed).toBe('boolean');
  });

  describe('validator catches mistakes', () => {
    it('an unparsable canonical answer', () => {
      const c = clone(content);
      c.exerciseSets.find((s) => s.id === 'vienibas-rinkis')!.exercises[0].answer = '1//2';
      expect(validateContent(c).join('\n')).toMatch(/t1: canonical answer "1\/\/2" cannot be parsed/);
    });

    it('a canonical answer equal to a listed wrong answer', () => {
      const c = clone(content);
      c.exerciseSets.find((s) => s.id === 'vienibas-rinkis')!.exercises[0].answer = 'sqrt(3)/2';
      expect(validateContent(c).join('\n')).toMatch(/t1: checker does not reject wrong answer/);
    });

    it('a choice answer that is not an option', () => {
      const c = clone(content);
      c.exerciseSets.find((s) => s.id === 'vienibas-rinkis')!.exercises[3].answer = 'z';
      expect(validateContent(c).join('\n')).toMatch(/t4: answer "z" is not a choice id/);
    });

    it('a wrong answer equal to the correct one', () => {
      const c = clone(content);
      c.exerciseSets.find((s) => s.id === 'vienibas-rinkis')!.exercises[0].wrongAnswers![0].value = '0,5';
      expect(validateContent(c).join('\n')).toMatch(/does not reject wrong answer/);
    });

    it('an unknown misconception id', () => {
      const c = clone(content);
      c.exerciseSets.find((s) => s.id === 'vienibas-rinkis')!.exercises[0].wrongAnswers![0].misconception = 'nope';
      expect(validateContent(c).join('\n')).toMatch(/unknown misconception "nope"/);
    });

    it('a cycle in the prerequisite graph', () => {
      const c = clone(content);
      c.subtopics.find((s) => s.id === 'trijsturis-sin-cos-tg')!.prerequisites.push('vienibas-rinkis');
      expect(validateContent(c).join('\n')).toMatch(/cycle/);
    });

    it('a pilot subtopic without 3 distinct explanation styles', () => {
      const c = clone(content);
      c.explanations.find((e) => e.id === 'vienibas-rinkis-example')!.style = 'visual';
      expect(validateContent(c).join('\n')).toMatch(/styles must be distinct/);
    });

    it('an unknown video key', () => {
      const c = clone(content);
      c.subtopics.find((s) => s.id === 'vienibas-rinkis')!.videoKey = 'missing';
      expect(validateContent(c).join('\n')).toMatch(/unknown videoKey/);
    });

    it('an unknown prerequisite', () => {
      const c = clone(content);
      c.topics[0].prerequisites.push('missing-block');
      expect(validateContent(c).join('\n')).toMatch(/missing-block/);
    });
  });
});
