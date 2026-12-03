/**
 * Parses the numbered questions in docs/survey-questions.md for the survey preview
 * shown on /aptauja/ until config.surveyUrl is set.
 *
 * Format per question:  N. **Question** details *(kind)*
 * Indented lines continue the question; "- [ ] **text**" is a consent checkbox.
 */
export interface SurveyQuestion {
  n: number;
  question: string;
  details: string;
  /** Answer type in parentheses, e.g. "viena izvēle". */
  kind?: string;
  consent?: string;
}

const KIND = /\s*\*\(([^)]*)\)\*\s*$/;

export function parseSurveyQuestions(md: string): SurveyQuestion[] {
  const out: SurveyQuestion[] = [];
  let current: SurveyQuestion | null = null;

  for (const raw of md.split(/\r?\n/)) {
    const q = /^(\d+)\.\s+\*\*(.+?)\*\*\s*(.*)$/.exec(raw);
    if (q) {
      current = { n: Number(q[1]), question: q[2].trim(), details: q[3].trim() };
      const kind = KIND.exec(current.details);
      if (kind) {
        current.kind = kind[1];
        current.details = current.details.replace(KIND, '').trim();
      }
      out.push(current);
      continue;
    }
    if (!current) continue;
    if (!/^\s{2,}\S/.test(raw)) {
      // A non-indented line ends the list.
      if (raw.trim()) current = null;
      continue;
    }
    const line = raw.trim();
    const consent = /^- \[ \]\s+\*\*(.+?)\*\*/.exec(line);
    if (consent) {
      current.consent = consent[1].trim();
      continue;
    }
    const kind = KIND.exec(line);
    if (kind) current.kind = kind[1];
    const text = line.replace(KIND, '').trim();
    if (text) current.details = [current.details, text].filter(Boolean).join(' ');
  }
  return out;
}
