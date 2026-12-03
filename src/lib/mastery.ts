/**
 * Mastery and recommendations. Deterministic and transparent:
 * mastery = share of correct first attempts over the last 6 first attempts of a skill.
 */
import type { Attempt } from './storage';
import { prerequisitesOf, type Graph } from './graph';
import { lv } from '../i18n/lv';

export const MASTERY_WINDOW = 6;
export const MIN_ATTEMPTS = 2;
export const MASTERED = 0.8;
export const ALMOST = 0.5;
/**
 * Below this many first attempts on a skill, untested prerequisites are not listed one
 * by one; the topic diagnostic is recommended instead (it tests them all in 6 items).
 */
export const MIN_ATTEMPTS_FOR_PREREQS = 4;
/** A misconception must occur at least this often to count as "frequent". */
export const FREQUENT_MISCONCEPTION = 2;

export type Level = 'none' | 'review' | 'almost' | 'mastered';

export interface Mastery {
  skillId: string;
  correct: number;
  total: number;
  /** null when there are fewer than MIN_ATTEMPTS first attempts. */
  ratio: number | null;
  level: Level;
}

export interface SkillInfo {
  id: string;
  title: string;
  kind: 'subtopic' | 'prerequisite';
  prerequisites: string[];
  /** Page to study the skill; absent for "coming soon" subtopics. */
  url?: string;
  /** The topic diagnostic that tests this subtopic's prerequisites. */
  diagnosticUrl?: string;
}

export interface MisconceptionInfo {
  label: string;
  suggestPrerequisite?: string;
}

export interface Recommendation {
  skillId: string;
  title: string;
  url: string;
  reason: string;
}

export function levelOf(ratio: number | null): Level {
  if (ratio === null) return 'none';
  if (ratio >= MASTERED) return 'mastered';
  if (ratio >= ALMOST) return 'almost';
  return 'review';
}

export function levelLabel(level: Level): string {
  return { none: lv.mastery.noData, review: lv.mastery.review, almost: lv.mastery.almost, mastered: lv.mastery.mastered }[level];
}

export function masteryFor(attempts: Attempt[], skillId: string): Mastery {
  const firsts = attempts
    .filter((a) => a.skillId === skillId && a.first)
    .sort((a, b) => a.ts - b.ts)
    .slice(-MASTERY_WINDOW);
  const total = firsts.length;
  const correct = firsts.filter((a) => a.correct).length;
  const ratio = total >= MIN_ATTEMPTS ? correct / total : null;
  return { skillId, correct, total, ratio, level: levelOf(ratio) };
}

/** Levels for one diagnostic result (skillId -> [correct, total]), same thresholds as mastery. */
export function diagnosticLevels(perSkill: Record<string, [number, number]>): Mastery[] {
  return Object.entries(perSkill).map(([skillId, [correct, total]]) => {
    const ratio = total > 0 ? correct / total : null;
    return { skillId, correct, total, ratio, level: levelOf(ratio) };
  });
}

export function graphFromSkills(skills: Record<string, SkillInfo>): Graph {
  return Object.fromEntries(Object.values(skills).map((s) => [s.id, s.prerequisites]));
}

/** The most frequent misconception among the given attempts (ties: most recent wins). */
export function topMisconception(attempts: Attempt[]): { id: string; count: number } | null {
  const counts = new Map<string, { count: number; last: number }>();
  for (const a of attempts) {
    if (!a.misconception) continue;
    const c = counts.get(a.misconception) ?? { count: 0, last: 0 };
    c.count += 1;
    c.last = Math.max(c.last, a.ts);
    counts.set(a.misconception, c);
  }
  let best: { id: string; count: number; last: number } | null = null;
  for (const [id, c] of counts) {
    if (!best || c.count > best.count || (c.count === best.count && c.last > best.last)) best = { id, ...c };
  }
  return best ? { id: best.id, count: best.count } : null;
}

/**
 * Recommendations, prerequisites first:
 * 1. for each skill below MASTERED, its (transitive) prerequisites that are also
 *    below MASTERED or have no data, then the skill itself. While the skill has fewer
 *    than MIN_ATTEMPTS_FOR_PREREQS first attempts, prerequisites with no data are
 *    replaced by a single "Pildi diagnostiku" recommendation;
 * 2. the prerequisite linked to the most frequent misconception.
 * `focus` limits step 1 and the misconception count to these skills.
 */
export function recommend(
  attempts: Attempt[],
  skills: Record<string, SkillInfo>,
  misconceptions: Record<string, MisconceptionInfo>,
  focus?: string[],
): Recommendation[] {
  const graph = graphFromSkills(skills);
  const recs: Recommendation[] = [];
  const byId = new Map<string, Recommendation>();
  const m = (id: string) => masteryFor(attempts, id);

  const push = (rec: Recommendation, atStart = false) => {
    if (byId.has(rec.skillId)) return;
    byId.set(rec.skillId, rec);
    if (atStart) recs.unshift(rec);
    else recs.push(rec);
  };
  const add = (skillId: string, reason: string, atStart = false) => {
    const skill = skills[skillId];
    if (skill?.url) push({ skillId, title: skill.title, url: skill.url, reason }, atStart);
  };

  const candidates = (focus ?? Object.keys(skills)).filter((id) => skills[id]);
  for (const id of candidates) {
    const sm = m(id);
    if (sm.ratio === null || sm.ratio >= MASTERED) continue;
    const skill = skills[id];
    const fewAttempts = sm.total < MIN_ATTEMPTS_FOR_PREREQS && Boolean(skill.diagnosticUrl);
    let untested = false;
    for (const p of prerequisitesOf(graph, id)) {
      const pSkill = skills[p];
      if (!pSkill?.url) continue;
      const pm = m(p);
      if (pm.ratio === null) {
        if (fewAttempts) untested = true;
        else add(p, lv.reasons.prereqUnknown(skill.title, sm.correct, sm.total, pSkill.title));
      } else if (pm.ratio < MASTERED) {
        add(p, lv.reasons.prereqWeak(skill.title, sm.correct, sm.total, pSkill.title, pm.correct, pm.total));
      }
    }
    if (untested) {
      push({
        skillId: `diagnostic:${skill.diagnosticUrl}`,
        title: lv.reasons.diagnosticTitle,
        url: skill.diagnosticUrl!,
        reason: lv.reasons.diagnostic(skill.title, sm.correct, sm.total),
      });
    }
    add(id, lv.reasons.skillWeak(skill.title, sm.correct, sm.total));
  }

  const focusSet = focus ? new Set(focus) : null;
  const relevant = focusSet ? attempts.filter((a) => focusSet.has(a.skillId)) : attempts;
  const top = topMisconception(relevant);
  if (top && top.count >= FREQUENT_MISCONCEPTION) {
    const info = misconceptions[top.id];
    const target = info?.suggestPrerequisite;
    if (info && target && skills[target]?.url) {
      const existing = byId.get(target);
      const label = stripMath(info.label);
      if (existing) {
        existing.reason += ' ' + lv.reasons.misconception(label, top.count, skills[target].title);
      } else if (m(target).level !== 'mastered') {
        add(target, lv.reasons.misconception(label, top.count, skills[target].title), true);
      }
    }
  }

  return recs;
}

/** Recommendation reasons are plain text; turn simple inline LaTeX into readable text. */
export function stripMath(s: string): string {
  return s
    .replace(/\$([^$]*)\$/g, (_, tex: string) =>
      tex
        .replace(/\\log_\{?(\w+)\}?/g, 'log_$1')
        .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2')
        .replace(/\\(sin|cos)/g, '$1')
        .replace(/\\alpha/g, 'α')
        .replace(/\{,\}/g, ',')
        .replace(/[{}\\]/g, ''),
    )
    .trim();
}
