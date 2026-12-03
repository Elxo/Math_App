/**
 * Local progress storage. Everything stays in the browser (localStorage);
 * nothing is sent anywhere. If storage is unavailable, data lives in memory
 * for the current page only.
 */

export type ExplanationStyle = 'visual' | 'step_by_step' | 'example';
export type AttemptSource = 'practice' | 'diagnostic' | 'check';

export interface Attempt {
  exerciseId: string;
  skillId: string;
  correct: boolean;
  misconception: string | null;
  /** True for the first try at this item in a run; mastery uses only these. */
  first: boolean;
  source: AttemptSource;
  ts: number;
}

export interface ExplanationFeedback {
  subtopicId: string;
  style: ExplanationStyle;
  helped: boolean;
  ts: number;
}

export interface DiagnosticResult {
  setId: string;
  /** skillId -> [correct, total] */
  perSkill: Record<string, [number, number]>;
  ts: number;
}

export interface StoreData {
  version: 1;
  attempts: Attempt[];
  feedback: ExplanationFeedback[];
  lastTab: Record<string, ExplanationStyle>;
  diagnostics: Record<string, DiagnosticResult>;
}

export const STORAGE_KEY = 'msk:data';
const MAX_ATTEMPTS = 2000;
const MAX_FEEDBACK = 500;

export function emptyData(): StoreData {
  return { version: 1, attempts: [], feedback: [], lastTab: {}, diagnostics: {} };
}

/** Upgrade older documents. Unknown or broken data is replaced by an empty document. */
export function migrate(raw: unknown): StoreData {
  if (!raw || typeof raw !== 'object') return emptyData();
  const d = raw as Partial<StoreData> & { version?: number };
  if (d.version !== 1) return emptyData();
  return {
    version: 1,
    attempts: Array.isArray(d.attempts) ? d.attempts : [],
    feedback: Array.isArray(d.feedback) ? d.feedback : [],
    lastTab: d.lastTab && typeof d.lastTab === 'object' ? d.lastTab : {},
    diagnostics: d.diagnostics && typeof d.diagnostics === 'object' ? d.diagnostics : {},
  };
}

let memory: StoreData | null = null;
let persistent: boolean | null = null;

function getLocalStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const probe = 'msk:probe';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Whether progress will survive a reload. */
export function isPersistent(): boolean {
  if (persistent === null) persistent = getLocalStorage() !== null;
  return persistent;
}

export function load(): StoreData {
  const ls = getLocalStorage();
  if (!ls) {
    persistent = false;
    if (!memory) memory = emptyData();
    return memory;
  }
  persistent = true;
  try {
    const text = ls.getItem(STORAGE_KEY);
    memory = text ? migrate(JSON.parse(text)) : emptyData();
  } catch {
    memory = emptyData();
  }
  return memory;
}

function save(data: StoreData): void {
  memory = data;
  const ls = getLocalStorage();
  if (!ls) {
    persistent = false;
    return;
  }
  try {
    ls.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    persistent = false;
  }
  notify();
}

function update(fn: (d: StoreData) => void): StoreData {
  const data = load();
  fn(data);
  save(data);
  return data;
}

export function recordAttempt(a: Omit<Attempt, 'ts'> & { ts?: number }): void {
  update((d) => {
    d.attempts.push({ ...a, ts: a.ts ?? Date.now() });
    if (d.attempts.length > MAX_ATTEMPTS) d.attempts.splice(0, d.attempts.length - MAX_ATTEMPTS);
  });
}

export function recordFeedback(f: Omit<ExplanationFeedback, 'ts'>): void {
  update((d) => {
    d.feedback.push({ ...f, ts: Date.now() });
    if (d.feedback.length > MAX_FEEDBACK) d.feedback.splice(0, d.feedback.length - MAX_FEEDBACK);
  });
}

export function setLastTab(subtopicId: string, style: ExplanationStyle): void {
  update((d) => {
    d.lastTab[subtopicId] = style;
  });
}

export function getLastTab(subtopicId: string): ExplanationStyle | undefined {
  return load().lastTab[subtopicId];
}

export function recordDiagnostic(r: Omit<DiagnosticResult, 'ts'>): void {
  update((d) => {
    d.diagnostics[r.setId] = { ...r, ts: Date.now() };
  });
}

export function clearAll(): void {
  memory = emptyData();
  const ls = getLocalStorage();
  if (ls) {
    try {
      // Remove every key with our prefix, including any older versions.
      // The theme choice is a display preference, not progress: keep it.
      const keys: string[] = [];
      for (let i = 0; i < ls.length; i++) {
        const k = ls.key(i);
        if (k && k.startsWith('msk:') && k !== 'msk:theme') keys.push(k);
      }
      keys.forEach((k) => ls.removeItem(k));
    } catch {
      /* ignore */
    }
  }
  notify();
}

type Listener = () => void;
const listeners = new Set<Listener>();
export function subscribe(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function notify() {
  listeners.forEach((fn) => fn());
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('msk:changed'));
}
