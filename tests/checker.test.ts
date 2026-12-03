import { describe, it, expect } from 'vitest';
import { check, checkInput, checkChoice, evaluate, normalizeInput } from '../src/lib/checker';
import { loadContent } from '../scripts/lib/content';

const ex = (answer: string, wrongAnswers: { value: string; misconception: string }[] = []) => ({
  type: 'numeric' as const,
  answer,
  wrongAnswers,
});

describe('normalizeInput', () => {
  it.each([
    ['0,5', '0.5'],
    [' 1 / 2 ', '1/2'],
    ['√3', 'sqrt(3)'],
    ['√12/2', 'sqrt(12)/2'],
    ['√(3)/2', 'sqrt(3)/2'],
    ['−4/5', '-4/5'],
    ['2·3', '2*3'],
    ['2×3', '2*3'],
    ['π/6', 'pi/6'],
    ['37,5%', '37.5'],
    ['x = 9', '9'],
    ['SQRT(3)', 'sqrt(3)'],
    ['3:5', '3/5'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeInput(input)).toBe(expected);
  });
});

describe('evaluate', () => {
  it('evaluates whitelisted expressions', () => {
    expect(evaluate('1/2')).toBe(0.5);
    expect(evaluate('2^3')).toBe(8);
    expect(evaluate('-sqrt(3)/2')).toBeCloseTo(-Math.sqrt(3) / 2);
    expect(evaluate('2sqrt(3)')).toBeCloseTo(2 * Math.sqrt(3));
    expect(evaluate('pi')).toBeCloseTo(Math.PI);
    expect(evaluate('(1+2)*3')).toBe(9);
  });

  it.each(['', 'abc', 'x', '1/0', 'sqrt(-1)', 'sin(30)', 'a=b', '1,2,3', '2+', 'e', 'cos(0)', 'import("fs")', 'sqrt(1;2)', '3!', '1;2', '(0;1)'])(
    'rejects %j',
    (input) => {
      expect(evaluate(input)).toBeNull();
    },
  );
});

describe('checkInput', () => {
  it('accepts equivalent forms of 1/2', () => {
    for (const s of ['1/2', '0.5', '0,5', '2/4', ' 0 , 5 ', '3/6']) expect(checkInput(ex('1/2'), s).status).toBe('correct');
  });

  it('accepts root forms', () => {
    for (const s of ['sqrt(3)', '√3', '√(3)', 'sqrt(12)/2', '3^(1/2)', '1.7320508075688772']) {
      expect(checkInput(ex('sqrt(3)'), s).status).toBe('correct');
    }
    expect(checkInput(ex('sqrt(3)'), '1.73').status).toBe('wrong');
  });

  it('accepts percent with or without the sign', () => {
    expect(checkInput(ex('37.5'), '37,5').status).toBe('correct');
    expect(checkInput(ex('37.5'), '37,5%').status).toBe('correct');
  });

  it('accepts unicode minus and equation form', () => {
    expect(checkInput(ex('-4/5'), '−4/5').status).toBe('correct');
    expect(checkInput(ex('-4/5'), '-0,8').status).toBe('correct');
    expect(checkInput(ex('9'), 'x=9').status).toBe('correct');
  });

  it('matches misconceptions', () => {
    const e = ex('-1', [
      { value: '1', misconception: 'quadrant-sign' },
      { value: '0', misconception: 'swap-sin-cos' },
    ]);
    expect(checkInput(e, '1')).toEqual({ status: 'wrong', misconception: 'quadrant-sign' });
    expect(checkInput(e, '0,0')).toEqual({ status: 'wrong', misconception: 'swap-sin-cos' });
    expect(checkInput(e, '5')).toEqual({ status: 'wrong' });
    expect(checkInput(e, 'blah')).toEqual({ status: 'invalid' });
  });

  it('uses a relative tolerance', () => {
    expect(checkInput(ex('1000000'), '1000000.0000001').status).toBe('correct');
    expect(checkInput(ex('1/3'), '0.333').status).toBe('wrong');
  });
});

describe('checkChoice', () => {
  const e = {
    type: 'choice' as const,
    answer: 'b',
    choices: [{ id: 'a', misconception: 'swap-sin-cos' }, { id: 'b' }, { id: 'c' }],
  };
  it('checks by option id', () => {
    expect(checkChoice(e, 'b')).toEqual({ status: 'correct' });
    expect(checkChoice(e, 'a')).toEqual({ status: 'wrong', misconception: 'swap-sin-cos' });
    expect(checkChoice(e, 'c')).toEqual({ status: 'wrong' });
    expect(checkChoice(e, 'z')).toEqual({ status: 'invalid' });
  });
});

describe('every exercise in the content', () => {
  const { content } = loadContent();
  const all = content.exerciseSets.flatMap((s) => s.exercises.map((e) => ({ set: s.id, ...e })));

  it('has exercises', () => expect(all.length).toBeGreaterThanOrEqual(48));

  for (const e of all) {
    describe(`${e.set}/${e.id}`, () => {
      it('accepts the canonical answer', () => {
        expect(check(e, e.answer).status).toBe('correct');
      });

      if (e.type !== 'choice') {
        it('accepts an equivalent decimal-comma form', () => {
          const v = evaluate(e.answer)!;
          const decimal = String(v).replace('.', ',');
          expect(check(e, decimal).status).toBe('correct');
        });
      }

      for (const w of e.wrongAnswers ?? []) {
        it(`maps wrong answer ${w.value} to ${w.misconception}`, () => {
          expect(check(e, w.value)).toEqual({ status: 'wrong', misconception: w.misconception });
        });
      }

      for (const c of e.choices ?? []) {
        if (c.id === e.answer) continue;
        it(`rejects choice ${c.id}`, () => {
          const r = check(e, c.id);
          expect(r.status).toBe('wrong');
          expect(r.misconception).toBe(c.misconception);
        });
      }
    });
  }
});

describe('SPEC §14 examples', () => {
  const { content } = loadContent();
  const find = (id: string) => content.exerciseSets.flatMap((s) => s.exercises).find((e) => e.id === id)!;
  it('t1 accepts 0,5 and 1/2', () => {
    expect(check(find('t1'), '0,5').status).toBe('correct');
    expect(check(find('t1'), '1/2').status).toBe('correct');
  });
  it('td6 accepts sqrt(3) and √3', () => {
    expect(check(find('td6'), 'sqrt(3)').status).toBe('correct');
    expect(check(find('td6'), '√3').status).toBe('correct');
  });
});
