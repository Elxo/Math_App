/** Topic diagnostic: 6 prerequisite items, no hints until the end, then a per-skill report. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { check } from '../lib/checker';
import { load, recordAttempt, recordDiagnostic } from '../lib/storage';
import { diagnosticLevels, levelLabel } from '../lib/mastery';
import type { PreparedExercise } from '../lib/types';
import { lv } from '../i18n/lv';
import AnswerField, { readAnswer, useHydrated } from './AnswerField';

interface SkillLink {
  id: string;
  title: string;
  url: string;
}

interface Props {
  setId: string;
  exercises: PreparedExercise[];
  /** Prerequisite blocks tested, in display order. */
  skills: SkillLink[];
  subtopic: { title: string; url: string };
}

interface Answer {
  value: string;
  display: string;
  correct: boolean;
}

export default function Diagnostic({ setId, exercises, skills, subtopic }: Props) {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [valueState, setValue] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [lastTs, setLastTs] = useState<number | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const hydrated = useHydrated();

  useEffect(() => {
    setLastTs(load().diagnostics[setId]?.ts ?? null);
  }, [setId]);

  useEffect(() => {
    if (started) headingRef.current?.focus();
  }, [index, started, answers.length === exercises.length]);

  const finished = answers.length === exercises.length;

  /** skillId -> [correct, total] for the current answers. */
  const tally = (list: Answer[]) => {
    const perSkill: Record<string, [number, number]> = {};
    exercises.forEach((x, i) => {
      if (!list[i]) return;
      const [c, n] = perSkill[x.skillId] ?? [0, 0];
      perSkill[x.skillId] = [c + (list[i].correct ? 1 : 0), n + 1];
    });
    return perSkill;
  };

  const submit = (e?: Event) => {
    e?.preventDefault();
    const ex = exercises[index];
    const value = readAnswer(formRef.current, ex, valueState);
    if (!value.trim()) {
      setNotice(ex.type === 'choice' ? lv.exercise.chooseOne : lv.exercise.empty);
      return;
    }
    const r = check(ex, value);
    if (r.status === 'invalid') {
      setNotice(lv.exercise.invalid);
      return;
    }
    const correct = r.status === 'correct';
    recordAttempt({ exerciseId: ex.id, skillId: ex.skillId, correct, misconception: r.misconception ?? null, first: true, source: 'diagnostic' });
    const display = ex.type === 'choice' ? (ex.choices!.find((c) => c.id === value)?.labelHtml ?? value) : escapeHtml(value);
    const nextAnswers = [...answers, { value, display, correct }];
    setAnswers(nextAnswers);
    setValue('');
    setNotice(null);
    if (nextAnswers.length === exercises.length) {
      recordDiagnostic({ setId, perSkill: tally(nextAnswers) });
    } else {
      setIndex(index + 1);
    }
  };

  const restart = () => {
    setAnswers([]);
    setIndex(0);
    setValue('');
    setNotice(null);
    setStarted(true);
  };

  if (!started) {
    return (
      <div class="card">
        <p>{lv.diagnostic.lead}</p>
        {lastTs && <p class="muted small">{lv.diagnostic.lastResult(new Date(lastTs).toLocaleDateString('lv-LV'))}</p>}
        <button type="button" class="btn" onClick={() => setStarted(true)} disabled={!hydrated}>
          {lv.diagnostic.start}
        </button>
      </div>
    );
  }

  if (finished) {
    const levels = new Map(diagnosticLevels(tally(answers)).map((m) => [m.skillId, m]));
    const perSkill = skills.filter((s) => levels.has(s.id)).map((s) => ({ ...s, ...levels.get(s.id)! }));
    const weak = perSkill.filter((s) => s.level !== 'mastered');
    return (
      <div class="card" aria-live="polite">
        <h2 ref={headingRef} tabIndex={-1}>
          {lv.diagnostic.resultHeading}
        </h2>
        <ul class="list-plain diag-results">
          {perSkill.map((s) => (
            <li key={s.id} class="diag-row">
              <span>
                {s.title} <span class="muted small">({lv.mastery.detail(s.correct, s.total)})</span>
              </span>
              <span class={`badge badge-level-${s.level}`}>{levelLabel(s.level)}</span>
            </li>
          ))}
        </ul>
        <h3>{lv.diagnostic.recommendHeading}</h3>
        {weak.length ? (
          <ul>
            {weak.map((s) => (
              <li key={s.id}>
                <a href={s.url}>{s.title}</a>
              </li>
            ))}
          </ul>
        ) : (
          <p>{lv.diagnostic.allGood}</p>
        )}
        <div class="btn-row">
          <a class="btn" href={subtopic.url}>
            {lv.diagnostic.toSubtopic(subtopic.title)}
          </a>
          <button type="button" class="btn btn-secondary" onClick={restart}>
            {lv.diagnostic.retry}
          </button>
        </div>
        <details class="diag-solutions">
          <summary>{lv.diagnostic.solutionsHeading}</summary>
          <ol>
            {exercises.map((x, i) => (
              <li key={x.id}>
                <div dangerouslySetInnerHTML={{ __html: x.promptHtml }} />
                <p class={answers[i].correct ? 'ok' : 'bad'}>
                  {lv.diagnostic.yourAnswer}: <span dangerouslySetInnerHTML={{ __html: answers[i].display }} /> {answers[i].correct ? '✓' : '✗'}
                </p>
                {!answers[i].correct && (
                  <p>
                    {lv.diagnostic.correctAnswer}: <span dangerouslySetInnerHTML={{ __html: x.answerHtml }} />
                  </p>
                )}
                <ol class="solution">
                  {x.solutionHtml.map((l, j) => (
                    <li key={j} dangerouslySetInnerHTML={{ __html: l }} />
                  ))}
                </ol>
              </li>
            ))}
          </ol>
        </details>
      </div>
    );
  }

  const ex = exercises[index];
  const idPrefix = `${setId}-${ex.id}`;
  return (
    <div class="runner card">
      <ol class="dots" aria-hidden="true">
        {exercises.map((e, i) => (
          <li key={e.id} class={`dot${i === index ? ' is-current' : ''}${i < index ? ' is-done' : ''}`} />
        ))}
      </ol>
      <h2 class="runner-progress" ref={headingRef} tabIndex={-1}>
        {lv.exercise.progress(index + 1, exercises.length)}
      </h2>
      <div class="prompt" id={`${idPrefix}-prompt`} dangerouslySetInnerHTML={{ __html: ex.promptHtml }} />
      <form class="answer-form" ref={formRef} onSubmit={submit} noValidate>
        <AnswerField
          key={ex.id}
          exercise={ex}
          value={valueState}
          onInput={(v) => {
            setValue(v);
            setNotice(null);
          }}
          idPrefix={idPrefix}
          describedBy={`${idPrefix}-prompt`}
        />
        <div aria-live="polite">{notice && <p class="fb fb-info">{notice}</p>}</div>
        <div class="btn-row">
          <button type="submit" class="btn" disabled={!hydrated}>
            {index + 1 >= exercises.length ? lv.diagnostic.finish : lv.diagnostic.next}
          </button>
        </div>
      </form>
    </div>
  );
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
