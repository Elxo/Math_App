import { describe, it, expect } from 'vitest';
import { masteryFor, levelOf, levelLabel, recommend, topMisconception, stripMath, diagnosticLevels, type SkillInfo } from '../src/lib/mastery';
import type { Attempt } from '../src/lib/storage';

let ts = 0;
const att = (skillId: string, correct: boolean, opts: Partial<Attempt> = {}): Attempt => ({
  exerciseId: `${skillId}-${ts}`,
  skillId,
  correct,
  misconception: null,
  first: true,
  source: 'practice',
  ts: ++ts,
  ...opts,
});

describe('levelOf', () => {
  it.each([
    [null, 'none'],
    [0, 'review'],
    [0.49, 'review'],
    [0.5, 'almost'],
    [0.79, 'almost'],
    [0.8, 'mastered'],
    [1, 'mastered'],
  ] as const)('%s → %s', (ratio, level) => expect(levelOf(ratio)).toBe(level));
});

describe('masteryFor', () => {
  it('needs at least 2 first attempts', () => {
    expect(masteryFor([att('s', true)], 's').ratio).toBeNull();
    expect(masteryFor([], 's').level).toBe('none');
  });
  it('ignores retries', () => {
    const m = masteryFor([att('s', false), att('s', true, { first: false }), att('s', true)], 's');
    expect(m).toMatchObject({ correct: 1, total: 2, ratio: 0.5, level: 'almost' });
  });
  it('uses only the last 6 first attempts', () => {
    const a = [att('s', false), att('s', false), ...Array.from({ length: 6 }, () => att('s', true))];
    expect(masteryFor(a, 's')).toMatchObject({ correct: 6, total: 6, ratio: 1, level: 'mastered' });
  });
  it('counts only the given skill', () => {
    expect(masteryFor([att('a', true), att('b', false), att('a', true)], 'a').ratio).toBe(1);
  });
});

describe('topMisconception', () => {
  it('picks the most frequent, ties go to the most recent', () => {
    const a = [
      att('s', false, { misconception: 'x' }),
      att('s', false, { misconception: 'y' }),
      att('s', false, { misconception: 'x' }),
      att('s', false, { misconception: 'y' }),
    ];
    expect(topMisconception(a)).toEqual({ id: 'y', count: 2 });
    expect(topMisconception([att('s', true)])).toBeNull();
  });
});

describe('recommend', () => {
  const skills: Record<string, SkillInfo> = {
    log: { id: 'log', title: 'Logaritmi', kind: 'subtopic', prerequisites: ['def', 'neg', 'soon'], url: '/log/' },
    soon: { id: 'soon', title: 'Drīzumā', kind: 'subtopic', prerequisites: ['def'] },
    def: { id: 'def', title: 'Pakāpes definīcija', kind: 'prerequisite', prerequisites: [], url: '/def/' },
    neg: { id: 'neg', title: 'Negatīva pakāpe', kind: 'prerequisite', prerequisites: [], url: '/neg/' },
  };
  const misc = { 'negative-exponent': { label: 'pazūd mīnuss', suggestPrerequisite: 'neg' } };

  it('recommends nothing without data', () => {
    expect(recommend([], skills, misc)).toEqual([]);
  });

  it('recommends weak or unknown prerequisites before the skill', () => {
    const a = [att('log', true), att('log', false), att('log', false), att('def', true), att('def', true)];
    const recs = recommend(a, skills, misc);
    expect(recs.map((r) => r.skillId)).toEqual(['neg', 'log']);
    expect(recs[0].reason).toContain('Logaritmi: 1 no 3 pareizi');
    expect(recs[0].reason).toContain('Negatīva pakāpe');
  });

  it('skips skills without a page ("coming soon")', () => {
    const a = [att('log', false), att('log', false)];
    expect(recommend(a, skills, misc).map((r) => r.skillId)).not.toContain('soon');
  });

  it('does not recommend mastered skills', () => {
    const a = [att('log', true), att('log', true), att('log', true), att('log', true)];
    expect(recommend(a, skills, misc)).toEqual([]);
  });

  it('adds the misconception reason to the linked prerequisite', () => {
    const a = [
      att('log', false, { misconception: 'negative-exponent' }),
      att('log', false, { misconception: 'negative-exponent' }),
      att('log', true),
    ];
    const recs = recommend(a, skills, misc);
    const neg = recs.find((r) => r.skillId === 'neg')!;
    expect(neg.reason).toContain('pazūd mīnuss (2×)');
  });

  it('recommends the misconception prerequisite even if the skill is fine', () => {
    const a = [
      att('def', true),
      att('def', true),
      att('log', false, { misconception: 'negative-exponent', first: false }),
      att('log', false, { misconception: 'negative-exponent', first: false }),
    ];
    const recs = recommend(a, skills, misc);
    expect(recs.map((r) => r.skillId)).toEqual(['neg']);
  });

  it('respects focus', () => {
    const a = [att('def', false), att('def', false), att('log', true), att('log', true)];
    expect(recommend(a, skills, misc, ['log'])).toEqual([]);
    expect(recommend(a, skills, misc).map((r) => r.skillId)).toEqual(['def']);
  });
});

describe('recommend: too few attempts → diagnostic (issue 3)', () => {
  const skills: Record<string, SkillInfo> = {
    log: { id: 'log', title: 'Logaritmi', kind: 'subtopic', prerequisites: ['def', 'neg', 'props'], url: '/log/', diagnosticUrl: '/diag/' },
    def: { id: 'def', title: 'Pakāpes definīcija', kind: 'prerequisite', prerequisites: [], url: '/def/' },
    neg: { id: 'neg', title: 'Negatīva pakāpe', kind: 'prerequisite', prerequisites: [], url: '/neg/' },
    props: { id: 'props', title: 'Pakāpju īpašības', kind: 'prerequisite', prerequisites: [], url: '/props/' },
  };

  it('with 2–3 attempts, replaces untested prerequisites with one "Pildi diagnostiku"', () => {
    for (const n of [2, 3]) {
      const a = Array.from({ length: n }, () => att('log', false));
      const recs = recommend(a, skills, {});
      expect(recs.map((r) => r.title)).toEqual(['Pildi diagnostiku', 'Logaritmi']);
      expect(recs[0].url).toBe('/diag/');
      expect(recs[0].reason).toContain(`Logaritmi: 0 no ${n} pareizi`);
      expect(recs[0].reason).toContain('diagnostika');
    }
  });

  it('still lists tested weak prerequisites individually', () => {
    const a = [att('def', false), att('def', false), att('log', false), att('log', true)];
    const recs = recommend(a, skills, {});
    expect(recs.map((r) => r.skillId)).toEqual(['def', 'diagnostic:/diag/', 'log']);
  });

  it('does not suggest the diagnostic when all prerequisites are tested', () => {
    const a = [...['def', 'neg', 'props'].flatMap((p) => [att(p, true), att(p, true)]), att('log', false), att('log', false)];
    expect(recommend(a, skills, {}).map((r) => r.skillId)).toEqual(['log']);
  });

  it('from 4 attempts on, lists untested prerequisites individually (current logic)', () => {
    const a = [att('log', false), att('log', false), att('log', true), att('log', false)];
    const recs = recommend(a, skills, {});
    expect(recs.map((r) => r.skillId)).toEqual(['def', 'neg', 'props', 'log']);
    expect(recs.some((r) => r.title === 'Pildi diagnostiku')).toBe(false);
  });

  it('suggests the diagnostic only once for several weak skills of the same topic', () => {
    const two = { ...skills, log2: { ...skills.log, id: 'log2', title: 'Logaritmi 2', url: '/log2/' } };
    const a = [att('log', false), att('log', false), att('log2', false), att('log2', false)];
    expect(recommend(a, two, {}).filter((r) => r.title === 'Pildi diagnostiku')).toHaveLength(1);
  });
});

describe('diagnosticLevels (issue 4)', () => {
  it('uses the mastery thresholds', () => {
    const levels = diagnosticLevels({ a: [2, 2], b: [1, 2], c: [0, 2], d: [0, 1], e: [1, 1] });
    expect(levels.map((l) => [l.skillId, l.level, levelLabel(l.level)])).toEqual([
      ['a', 'mastered', 'Apgūts'],
      ['b', 'almost', 'Gandrīz'],
      ['c', 'review', 'Jāatkārto'],
      ['d', 'review', 'Jāatkārto'],
      ['e', 'mastered', 'Apgūts'],
    ]);
  });
});

describe('stripMath', () => {
  it('makes simple LaTeX readable', () => {
    expect(stripMath('tiek aizmirsts, ka $\\log_a 1 = 0$')).toBe('tiek aizmirsts, ka log_a 1 = 0');
  });
});
