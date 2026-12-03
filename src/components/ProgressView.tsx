/** /mans-progress/: mastery per skill, recommendations, explanation feedback, diagnostics, reset. */
import { useEffect, useState } from 'preact/hooks';
import { load, clearAll, isPersistent, subscribe, type StoreData } from '../lib/storage';
import { masteryFor, recommend, levelLabel, diagnosticLevels } from '../lib/mastery';
import type { LearningData } from '../lib/types';
import { lv } from '../i18n/lv';
import Recommendations from './Recommendations';

interface Link {
  id: string;
  title: string;
  url: string;
}

interface Group {
  topicId: string;
  topicTitle: string;
  topicUrl: string;
  subtopic: Link;
  prereqs: Link[];
  diagnosticSetId: string;
  diagnosticUrl: string;
}

interface Props {
  data: LearningData;
  groups: Group[];
  styleTitles: Record<string, string>;
}

const date = (ts: number) => new Date(ts).toLocaleDateString('lv-LV');

export default function ProgressView({ data, groups, styleTitles }: Props) {
  const [store, setStore] = useState<StoreData>(() => load());
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => subscribe(() => setStore({ ...load() })), []);

  const attempts = store.attempts;
  const recs = recommend(attempts, data.skills, data.misconceptions);

  const reset = () => {
    if (!window.confirm(lv.progress.resetConfirm)) return;
    clearAll();
    setStore(load());
    setMessage(lv.progress.resetDone);
  };

  const SkillRow = ({ skill }: { skill: Link }) => {
    const m = masteryFor(attempts, skill.id);
    return (
      <li class="skill-row">
        <div class="skill-head">
          <a href={skill.url}>{skill.title}</a>
          <span>
            {m.ratio !== null && <span class="muted small">{lv.mastery.detail(m.correct, m.total)} </span>}
            <span class={`badge badge-level-${m.level}`}>{levelLabel(m.level)}</span>
          </span>
        </div>
        <div class="bar" role="presentation">
          <span style={{ width: `${m.ratio === null ? 0 : Math.round(m.ratio * 100)}%` }} />
        </div>
      </li>
    );
  };

  // Aggregate explanation feedback per subtopic and style.
  const feedback = new Map<string, Map<string, { yes: number; no: number }>>();
  for (const f of store.feedback) {
    const bySub = feedback.get(f.subtopicId) ?? new Map();
    const c = bySub.get(f.style) ?? { yes: 0, no: 0 };
    if (f.helped) c.yes++;
    else c.no++;
    bySub.set(f.style, c);
    feedback.set(f.subtopicId, bySub);
  }

  return (
    <div>
      {!isPersistent() && <p class="banner banner-info">{lv.storageNotice}</p>}

      <section class="card" aria-labelledby="recs-h">
        <h2 id="recs-h">{lv.progress.recommendationsHeading}</h2>
        <Recommendations recs={recs} empty={lv.progress.noRecommendations} />
      </section>

      <h2>{lv.progress.skillsHeading}</h2>
      <p class="small muted">{lv.progress.explanationMethod}</p>
      {groups.map((g) => (
        <section class="card card-accent" data-accent={g.topicId} key={g.topicId} aria-labelledby={`g-${g.topicId}`}>
          <h3 id={`g-${g.topicId}`}>
            <a href={g.topicUrl}>{g.topicTitle}</a>
          </h3>
          <h4 class="small muted">{lv.progress.subtopicsHeading}</h4>
          <ul class="list-plain">
            <SkillRow skill={g.subtopic} />
          </ul>
          <h4 class="small muted">{lv.progress.prereqsHeading}</h4>
          <ul class="list-plain">
            {g.prereqs.map((p) => (
              <SkillRow skill={p} key={p.id} />
            ))}
          </ul>
        </section>
      ))}

      <section class="card" aria-labelledby="fb-h">
        <h2 id="fb-h">{lv.progress.feedbackHeading}</h2>
        {feedback.size === 0 ? (
          <p class="muted">{lv.progress.noFeedback}</p>
        ) : (
          <ul class="list-plain feedback-list">
            {[...feedback.entries()].map(([subId, byStyle]) => (
              <li key={subId}>
                <strong>{data.skills[subId]?.title ?? subId}</strong>
                <ul>
                  {[...byStyle.entries()].map(([style, c]) => (
                    <li key={style}>
                      {styleTitles[style] ?? style}: {c.yes}× {lv.progress.helped}, {c.no}× {lv.progress.notHelped}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section class="card" aria-labelledby="diag-h">
        <h2 id="diag-h">{lv.progress.diagnosticsHeading}</h2>
        {groups.every((g) => !store.diagnostics[g.diagnosticSetId]) ? (
          <p class="muted">{lv.progress.noDiagnostics}</p>
        ) : (
          <ul class="list-plain">
            {groups.map((g) => {
              const d = store.diagnostics[g.diagnosticSetId];
              if (!d) return null;
              return (
                <li key={g.topicId} class="skill-row">
                  <div class="skill-head">
                    <a href={g.diagnosticUrl}>{g.topicTitle}</a>
                    <span class="muted small">{date(d.ts)}</span>
                  </div>
                  <ul class="list-plain small">
                    {diagnosticLevels(d.perSkill).map((m) => (
                      <li key={m.skillId} class="diag-row">
                        <span>
                          {data.skills[m.skillId]?.title ?? m.skillId} <span class="muted">({lv.mastery.detail(m.correct, m.total)})</span>
                        </span>
                        <span class={`badge badge-level-${m.level}`}>{levelLabel(m.level)}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div class="btn-row">
        <button type="button" class="btn btn-secondary" onClick={reset}>
          {lv.progress.reset}
        </button>
      </div>
      <p aria-live="polite">{message}</p>
    </div>
  );
}
