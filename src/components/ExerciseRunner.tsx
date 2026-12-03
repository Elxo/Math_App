/** Practice exercises with instant checking and misconception-based feedback. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { check } from '../lib/checker';
import { load, recordAttempt } from '../lib/storage';
import { masteryFor, recommend, levelLabel, type Recommendation, type Mastery } from '../lib/mastery';
import type { LearningData, PreparedExercise } from '../lib/types';
import { lv } from '../i18n/lv';
import AnswerField, { readAnswer, useHydrated } from './AnswerField';
import Recommendations from './Recommendations';

interface Props {
  setId: string;
  exercises: PreparedExercise[];
  data: LearningData;
  /** "practice" on subtopic pages, "check" on prerequisite pages. */
  mode: 'practice' | 'check';
  /** Skill measured by this set (subtopic or prerequisite block id). */
  skillId: string;
  surveyUrl?: string;
  progressUrl: string;
  /** Explanation tab titles by style; enables "Skatīt citu skaidrojumu". */
  explanationTitles?: Record<string, string>;
}

type Status = 'idle' | 'correct' | 'wrong' | 'revealed';

export default function ExerciseRunner({ setId, exercises, data, mode, skillId, surveyUrl, progressUrl, explanationTitles }: Props) {
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [tries, setTries] = useState(0);
  const [misconception, setMisconception] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [results, setResults] = useState<(boolean | null)[]>(() => exercises.map(() => null));
  const [finished, setFinished] = useState(false);
  const [end, setEnd] = useState<{ mastery: Mastery; recs: Recommendation[] } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const firstRender = useRef(true);
  const hydrated = useHydrated();

  const ex = exercises[index];
  const idPrefix = `${setId}-${ex?.id ?? 'end'}`;
  const done = status === 'correct' || status === 'revealed';

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [index, finished]);

  // The input is disabled once an item is done; keep keyboard focus on "Nākamais".
  const actionRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (done) actionRef.current?.focus();
  }, [done]);

  const submit = (e?: Event) => {
    e?.preventDefault();
    if (done) return next();
    const answer = readAnswer(formRef.current, ex, value);
    if (answer !== value) setValue(answer);
    if (!answer.trim()) {
      setNotice(ex.type === 'choice' ? lv.exercise.chooseOne : lv.exercise.empty);
      return;
    }
    const r = check(ex, answer);
    if (r.status === 'invalid') {
      setNotice(lv.exercise.invalid);
      return;
    }
    setNotice(null);
    const correct = r.status === 'correct';
    const first = tries === 0;
    recordAttempt({
      exerciseId: ex.id,
      skillId: ex.skillId,
      correct,
      misconception: r.misconception ?? null,
      first,
      source: mode === 'check' ? 'check' : 'practice',
    });
    if (first) setResults((prev) => prev.map((v, i) => (i === index ? correct : v)));
    if (correct) {
      setStatus('correct');
      setMisconception(null);
      return;
    }
    const t = tries + 1;
    setTries(t);
    setMisconception(r.misconception ?? null);
    setStatus(t >= 3 ? 'revealed' : 'wrong');
  };

  const next = () => {
    if (index + 1 >= exercises.length) {
      const attempts = load().attempts;
      setEnd({
        mastery: masteryFor(attempts, skillId),
        recs: recommend(attempts, data.skills, data.misconceptions, [skillId]),
      });
      setFinished(true);
      return;
    }
    setIndex(index + 1);
    setValue('');
    setStatus('idle');
    setTries(0);
    setMisconception(null);
    setNotice(null);
  };

  const restart = () => {
    setIndex(0);
    setValue('');
    setStatus('idle');
    setTries(0);
    setMisconception(null);
    setNotice(null);
    setResults(exercises.map(() => null));
    setFinished(false);
    setEnd(null);
  };

  const showExplanation = (style: string) => {
    window.dispatchEvent(new CustomEvent('msk:show-explanation', { detail: { style } }));
  };

  if (finished && end) {
    const score = results.filter((r) => r === true).length;
    const ratio = end.mastery.ratio;
    return (
      <div class="runner card">
        <h3 ref={headingRef} tabIndex={-1}>
          {lv.exercise.endHeading}
        </h3>
        <p class="score">{lv.exercise.score(score, exercises.length)}</p>
        <div class="mastery-row">
          <span>{lv.exercise.masteryLabel}:</span>
          <span class={`badge badge-level-${end.mastery.level}`}>{levelLabel(end.mastery.level)}</span>
          {ratio !== null && <span class="muted small">{lv.mastery.detail(end.mastery.correct, end.mastery.total)}</span>}
        </div>
        {ratio !== null && (
          <div class="bar" role="presentation">
            <span style={{ width: `${Math.round(ratio * 100)}%` }} />
          </div>
        )}
        <h4>{lv.exercise.recommendationsHeading}</h4>
        <Recommendations recs={end.recs} empty={lv.exercise.noRecommendations} />
        <div class="btn-row">
          <button type="button" class="btn btn-secondary" onClick={restart}>
            {lv.exercise.restart}
          </button>
          <a class="btn btn-secondary" href={progressUrl}>
            {lv.exercise.toProgress}
          </a>
        </div>
        {mode === 'practice' && surveyUrl && (
          <p class="survey-cta">
            <a class="btn" href={surveyUrl}>
              {lv.surveyCta.text}
            </a>
          </p>
        )}
      </div>
    );
  }

  const misc = misconception ? data.misconceptions[misconception] : undefined;
  const showHint = status === 'wrong' && (!misc || tries >= 2);
  const otherStyle = misc?.suggestExplanationStyle;

  return (
    <div class="runner card">
      <ol class="dots" aria-label={lv.exercise.progress(index + 1, exercises.length)}>
        {exercises.map((e, i) => (
          <li
            key={e.id}
            class={`dot${i === index ? ' is-current' : ''}${results[i] === true ? ' is-ok' : ''}${results[i] === false ? ' is-bad' : ''}`}
            aria-hidden="true"
          />
        ))}
      </ol>
      <h3 class="runner-progress" ref={headingRef} tabIndex={-1}>
        {lv.exercise.progress(index + 1, exercises.length)}
      </h3>
      <div class="prompt" id={`${idPrefix}-prompt`} dangerouslySetInnerHTML={{ __html: ex.promptHtml }} />
      <form class="answer-form" ref={formRef} onSubmit={submit} noValidate>
        <AnswerField
          key={ex.id}
          exercise={ex}
          value={value}
          onInput={(v) => {
            setValue(v);
            setNotice(null);
          }}
          disabled={done}
          idPrefix={idPrefix}
          describedBy={`${idPrefix}-prompt ${idPrefix}-help`}
        />
        {ex.type !== 'choice' && (
          <p class="muted small" id={`${idPrefix}-help`}>
            {lv.exercise.formatHelp}
          </p>
        )}
        <div aria-live="polite" class="feedback">
          {notice && <p class="fb fb-info">{notice}</p>}
          {status === 'correct' && (
            <div class="fb fb-ok">
              <p>
                <strong>{lv.exercise.correct}</strong>
              </p>
              <Solution lines={ex.solutionHtml} />
            </div>
          )}
          {(status === 'wrong' || status === 'revealed') && (
            <div class="fb fb-bad">
              {misc ? <p dangerouslySetInnerHTML={{ __html: misc.messageHtml }} /> : <p>{lv.exercise.wrongGeneric}</p>}
              {status === 'revealed' && <p>{lv.exercise.solutionRevealed}</p>}
              {misc && (
                <div class="btn-row">
                  {mode === 'practice' && otherStyle && explanationTitles?.[otherStyle] && (
                    <button type="button" class="btn btn-secondary btn-small" onClick={() => showExplanation(otherStyle)}>
                      {lv.exercise.showOtherExplanation}: {explanationTitles[otherStyle]}
                    </button>
                  )}
                  {misc.prereq && (
                    <a class="btn btn-secondary btn-small" href={misc.prereq.url}>
                      {lv.exercise.reviewPrereq(misc.prereq.title)}
                    </a>
                  )}
                </div>
              )}
              {showHint && (
                <p class="hint">
                  <strong>{lv.exercise.hint}: </strong>
                  <span dangerouslySetInnerHTML={{ __html: ex.hintHtml }} />
                </p>
              )}
              {status === 'revealed' && <Solution lines={ex.solutionHtml} />}
            </div>
          )}
        </div>
        <div class="btn-row">
          {done ? (
            <button type="submit" class="btn" ref={actionRef} key="next">
              {index + 1 >= exercises.length ? lv.exercise.finish : lv.exercise.next}
            </button>
          ) : (
            <button type="submit" class="btn" key="check" disabled={!hydrated}>
              {lv.exercise.check}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function Solution({ lines }: { lines: string[] }) {
  return (
    <div class="solution">
      <p>
        <strong>{lv.exercise.solution}:</strong>
      </p>
      <ol>
        {lines.map((l, i) => (
          <li key={i} dangerouslySetInnerHTML={{ __html: l }} />
        ))}
      </ol>
    </div>
  );
}
