import type { Recommendation } from '../lib/mastery';

export default function Recommendations({ recs, empty }: { recs: Recommendation[]; empty: string }) {
  if (!recs.length) return <p class="muted">{empty}</p>;
  return (
    <ul class="recs">
      {recs.map((r) => (
        <li key={r.skillId} class="rec">
          <a href={r.url} class="rec-title">
            {r.title}
          </a>
          <p class="rec-reason">{r.reason}</p>
        </li>
      ))}
    </ul>
  );
}
