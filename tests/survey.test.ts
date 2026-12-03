import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseSurveyQuestions } from '../src/lib/survey';

describe('parseSurveyQuestions', () => {
  const md = readFileSync(new URL('../docs/survey-questions.md', import.meta.url), 'utf8');
  const qs = parseSurveyQuestions(md);

  it('reads all 7 questions from docs/survey-questions.md', () => {
    expect(qs.map((q) => q.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('splits question, details and answer type', () => {
    expect(qs[0]).toMatchObject({ question: 'Es esmu:', details: 'skolēns / vecāks / skolotājs / cits', kind: 'viena izvēle' });
    expect(qs[4]).toMatchObject({ question: 'Kādas tēmas tev vajag nākamās?', details: '', kind: 'brīvs teksts' });
  });

  it('joins continuation lines', () => {
    expect(qs[5].details).toContain('5 € / 10 €');
    expect(qs[5].details).toContain('„par dārgu”');
    expect(qs[5].kind).toBe('matricas jautājums');
  });

  it('reads the consent checkbox', () => {
    expect(qs[6].consent).toBe('Piekrītu, ka ar mani sazinās par platformas agrīno piekļuvi.');
    expect(qs[6].kind).toBe('nav obligāts');
  });

  it('ignores text after the list', () => {
    expect(qs.some((q) => q.details.includes('Form settings'))).toBe(false);
  });
});
