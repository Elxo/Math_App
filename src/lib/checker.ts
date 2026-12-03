/**
 * Deterministic answer checker. Parses student input with mathjs's parser only,
 * then evaluates the expression tree itself with a small whitelist:
 * numbers, + - * / ^, parentheses, unary minus, sqrt(), pi.
 */
import { create, parseDependencies } from 'mathjs';
import type { MathNode } from 'mathjs';

const math = create({ parseDependencies });

export type CheckStatus = 'correct' | 'wrong' | 'invalid';
export interface CheckResult {
  status: CheckStatus;
  misconception?: string;
}

export interface CheckableExercise {
  type: 'numeric' | 'expression' | 'choice';
  answer: string;
  choices?: { id: string; misconception?: string }[];
  wrongAnswers?: { value: string; misconception: string }[];
}

/** Normalize Latvian / unicode input into a mathjs-parsable string. */
export function normalizeInput(raw: string): string {
  let s = raw.trim().toLowerCase();
  // "x = 9" or "x=9" → "9" (equation answers).
  s = s.replace(/^[a-z]\s*=\s*/, '');
  s = s
    .replace(/[−‒–—]/g, '-') // unicode minus / dashes
    .replace(/[·×⋅∙*]/g, '*')
    .replace(/[÷:]/g, '/')
    .replace(/π/g, 'pi')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');
  // Decimal comma: "0,5" → "0.5".
  s = s.replace(/(\d)\s*,\s*(\d)/g, '$1.$2');
  // Strip spaces.
  s = s.replace(/\s+/g, '');
  // "√3", "√12", "√pi" → "sqrt(3)"; "√(…)" → "sqrt(…)".
  s = s.replace(/√(\d+(?:\.\d+)?|pi)/g, 'sqrt($1)');
  s = s.replace(/√\(/g, 'sqrt(');
  // A trailing percent or degree sign (e.g. "37,5%", "90°") is accepted and ignored.
  s = s.replace(/[%°]$/, '');
  return s;
}

class InvalidInput extends Error {}

function evalNode(node: MathNode): number {
  const n = node as MathNode & Record<string, any>;
  switch (n.type) {
    case 'ConstantNode': {
      if (typeof n.value !== 'number') throw new InvalidInput('constant');
      return n.value;
    }
    case 'SymbolNode':
      if (n.name === 'pi') return Math.PI;
      throw new InvalidInput(`symbol ${n.name}`);
    case 'ParenthesisNode':
      return evalNode(n.content);
    case 'OperatorNode': {
      const args = (n.args as MathNode[]).map(evalNode);
      if (args.length === 1) {
        if (n.fn === 'unaryMinus') return -args[0];
        if (n.fn === 'unaryPlus') return args[0];
        throw new InvalidInput(`unary ${n.fn}`);
      }
      if (args.length !== 2) throw new InvalidInput('arity');
      const [a, b] = args;
      switch (n.fn) {
        case 'add': return a + b;
        case 'subtract': return a - b;
        case 'multiply': return a * b;
        case 'divide': return a / b;
        case 'pow': return Math.pow(a, b);
        default: throw new InvalidInput(`op ${n.fn}`);
      }
    }
    case 'FunctionNode': {
      const name = n.fn?.name ?? n.name;
      if (name !== 'sqrt' || n.args.length !== 1) throw new InvalidInput(`fn ${name}`);
      const v = evalNode(n.args[0]);
      if (v < 0) throw new InvalidInput('sqrt of negative');
      return Math.sqrt(v);
    }
    default:
      throw new InvalidInput(`node ${n.type}`);
  }
}

/** Evaluate input to a finite number, or null if it is not a valid answer. */
export function evaluate(raw: string): number | null {
  const s = normalizeInput(raw);
  if (!s || s.length > 100) return null;
  // Only allow characters that can appear in a whitelisted expression.
  if (!/^[0-9.+\-*/^()a-z]+$/.test(s)) return null;
  try {
    const value = evalNode(math.parse(s));
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export function numericEqual(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
}

/** Check a numeric / expression answer typed by the student. */
export function checkInput(ex: CheckableExercise, input: string): CheckResult {
  const student = evaluate(input);
  if (student === null) return { status: 'invalid' };
  const answer = evaluate(ex.answer);
  if (answer === null) throw new Error(`Canonical answer "${ex.answer}" is not parsable`);
  if (numericEqual(student, answer)) return { status: 'correct' };
  for (const w of ex.wrongAnswers ?? []) {
    const v = evaluate(w.value);
    if (v !== null && numericEqual(student, v)) return { status: 'wrong', misconception: w.misconception };
  }
  return { status: 'wrong' };
}

/** Check a multiple-choice answer by option id. */
export function checkChoice(ex: CheckableExercise, optionId: string): CheckResult {
  const option = ex.choices?.find((c) => c.id === optionId);
  if (!option) return { status: 'invalid' };
  if (optionId === ex.answer) return { status: 'correct' };
  return option.misconception ? { status: 'wrong', misconception: option.misconception } : { status: 'wrong' };
}

/** Dispatch by exercise type. */
export function check(ex: CheckableExercise, input: string): CheckResult {
  return ex.type === 'choice' ? checkChoice(ex, input) : checkInput(ex, input);
}
