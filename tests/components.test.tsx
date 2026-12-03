// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import { hydrate } from 'preact';
import { renderToString } from 'preact-render-to-string';
import ExerciseRunner from '../src/components/ExerciseRunner';
import Diagnostic from '../src/components/Diagnostic';
import { load } from '../src/lib/storage';
import { learningData, numeric, choice } from './fixtures';

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

const runnerProps = {
  setId: 'set',
  exercises: [numeric('e1', 'sub', '-1', [['1', 'quadrant-sign']]), numeric('e2', 'sub', '1/2')],
  data: learningData,
  mode: 'practice' as const,
  skillId: 'sub',
  progressUrl: '/progress/',
  explanationTitles: { step_by_step: 'Soli pa solim' },
};

const diagnosticProps = {
  setId: 'diag',
  // Skill a: 2 items, b: 2 items, c: 1 item (choice)
  exercises: [
    numeric('d1', 'a', '10'),
    numeric('d2', 'a', '12'),
    numeric('d3', 'b', '1/9'),
    numeric('d4', 'b', '1'),
    choice('d5', 'c', 'II', ['I', 'II', 'III', 'IV']),
  ],
  skills: [
    { id: 'a', title: 'Pitagora teorēma', url: '/a/' },
    { id: 'b', title: 'Negatīva pakāpe', url: '/b/' },
    { id: 'c', title: 'Koordinātu plakne', url: '/c/' },
  ],
  subtopic: { title: 'Pilots', url: '/pilot/' },
};

describe('ExerciseRunner: Enter submits (issue 1)', () => {
  it('checks the answer when Enter is pressed in the field', async () => {
    const user = userEvent.setup();
    render(<ExerciseRunner {...runnerProps} />);
    await user.type(screen.getByLabelText('Tava atbilde'), '-1{Enter}');
    expect(screen.getByText('Pareizi!')).toBeTruthy();
    expect(load().attempts).toHaveLength(1);
  });

  it('shows the misconception after a wrong answer submitted with Enter', async () => {
    const user = userEvent.setup();
    render(<ExerciseRunner {...runnerProps} />);
    await user.type(screen.getByLabelText('Tava atbilde'), '1{Enter}');
    expect(screen.getByText('Skaitlis ir pareizs, bet zīme — nē.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Skatīt citu skaidrojumu/ })).toBeTruthy();
  });

  it('Enter on "Nākamais" moves to the next item', async () => {
    const user = userEvent.setup();
    render(<ExerciseRunner {...runnerProps} />);
    await user.type(screen.getByLabelText('Tava atbilde'), '-1{Enter}');
    // Focus moves to "Nākamais"; Enter activates it.
    expect(document.activeElement?.textContent).toBe('Nākamais');
    await user.keyboard('{Enter}');
    expect(screen.getByText('Prompt e2')).toBeTruthy();
  });

  it('Enter with an empty field asks for an answer and records nothing', async () => {
    const user = userEvent.setup();
    render(<ExerciseRunner {...runnerProps} />);
    await user.type(screen.getByLabelText('Tava atbilde'), '{Enter}');
    expect(screen.getByText('Ieraksti atbildi.')).toBeTruthy();
    expect(load().attempts).toHaveLength(0);
  });
});

describe('Diagnostic: Enter submits (issue 1)', () => {
  it('advances with Enter', async () => {
    const user = userEvent.setup();
    render(<Diagnostic {...diagnosticProps} />);
    await user.click(screen.getByRole('button', { name: 'Sākt' }));
    await user.type(screen.getByLabelText('Tava atbilde'), '10{Enter}');
    expect(screen.getByText('Uzdevums 2 no 5')).toBeTruthy();
    expect(load().attempts[0]).toMatchObject({ exerciseId: 'd1', correct: true, source: 'diagnostic' });
  });
});

describe('hydration race (issue 2)', () => {
  it('keeps text typed into the server-rendered field before hydration', async () => {
    const container = document.createElement('div');
    container.innerHTML = renderToString(<ExerciseRunner {...runnerProps} />);
    document.body.append(container);
    // Before hydration the submit button is disabled, so Enter cannot reload the page.
    expect(container.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled).toBe(true);
    container.querySelector<HTMLInputElement>('.answer-input')!.value = '-1';

    try {
      hydrate(<ExerciseRunner {...runnerProps} />, container);
      // Effects run after paint; wait until the island is interactive.
      const button = () => container.querySelector<HTMLButtonElement>('button[type=submit]')!;
      await vi.waitFor(() => expect(button().disabled).toBe(false));
      expect(container.querySelector<HTMLInputElement>('.answer-input')!.value).toBe('-1');
      button().click();
      await vi.waitFor(() => expect(container.textContent).toContain('Pareizi!'));
    } finally {
      container.remove();
    }
  });
});

describe('Diagnostic results use mastery labels (issue 4)', () => {
  it('shows Apgūts / Gandrīz / Jāatkārto and recommends the non-mastered skills', async () => {
    const user = userEvent.setup();
    render(<Diagnostic {...diagnosticProps} />);
    await user.click(screen.getByRole('button', { name: 'Sākt' }));
    const field = () => screen.getByLabelText('Tava atbilde');
    await user.type(field(), '10{Enter}'); // a ✓
    await user.type(field(), '12{Enter}'); // a ✓  → 2/2 Apgūts
    await user.type(field(), '1/9{Enter}'); // b ✓
    await user.type(field(), '5{Enter}'); // b ✗   → 1/2 Gandrīz
    await user.click(screen.getByLabelText('Option I')); // c ✗ → 0/1 Jāatkārto
    await user.click(screen.getByRole('button', { name: 'Rezultāti' }));

    const rows = Array.from(document.querySelectorAll('.diag-results li')).map((li) => li.textContent);
    expect(rows[0]).toContain('Pitagora teorēma');
    expect(rows[0]).toContain('Apgūts');
    expect(rows[1]).toContain('Gandrīz');
    expect(rows[2]).toContain('Jāatkārto');
    expect(rows.join('')).not.toMatch(/[✓✗]/);

    const recommended = screen.getByText('Ieteicams atkārtot').nextElementSibling!.textContent;
    expect(recommended).toContain('Negatīva pakāpe');
    expect(recommended).toContain('Koordinātu plakne');
    expect(recommended).not.toContain('Pitagora teorēma');

    expect(load().diagnostics.diag.perSkill).toEqual({ a: [2, 2], b: [1, 2], c: [0, 1] });
  });
});
