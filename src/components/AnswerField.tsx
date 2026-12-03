/** Answer input: a text field with a math keyboard row, or radio choices. */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { PreparedExercise } from '../lib/types';
import { lv } from '../i18n/lv';

const KEYS: { label: string; insert: string; aria: string }[] = [
  { label: '√', insert: '√(', aria: 'kvadrātsakne' },
  { label: 'π', insert: 'π', aria: 'pī' },
  { label: '/', insert: '/', aria: 'daļsvītra' },
  { label: '^', insert: '^', aria: 'pakāpe' },
  { label: '(', insert: '(', aria: 'atverošā iekava' },
  { label: ')', insert: ')', aria: 'aizverošā iekava' },
  { label: '−', insert: '-', aria: 'mīnuss' },
];

interface Props {
  exercise: PreparedExercise;
  value: string;
  onInput: (v: string) => void;
  disabled?: boolean;
  /** Unique prefix for element ids. */
  idPrefix: string;
  describedBy?: string;
}

export default function AnswerField({ exercise, value, onInput, disabled, idPrefix, describedBy }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);

  // Recover anything typed or selected in the server-rendered markup before hydration.
  useEffect(() => {
    const dom =
      exercise.type === 'choice'
        ? fieldsetRef.current?.querySelector<HTMLInputElement>('input:checked')?.value
        : inputRef.current?.value;
    if (dom && dom !== value) onInput(dom);
  }, []);

  if (exercise.type === 'choice') {
    return (
      <fieldset class="choices" disabled={disabled} ref={fieldsetRef}>
        <legend class="visually-hidden">{lv.exercise.inputLabel}</legend>
        {exercise.choices!.map((c) => (
          <label class={`choice${value === c.id ? ' is-selected' : ''}`} key={c.id}>
            <input
              type="radio"
              name={`${idPrefix}-choice`}
              value={c.id}
              checked={value === c.id}
              onChange={() => onInput(c.id)}
            />
            <span dangerouslySetInnerHTML={{ __html: c.labelHtml }} />
          </label>
        ))}
      </fieldset>
    );
  }

  const insert = (text: string) => {
    const el = inputRef.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = value.slice(0, start) + text + value.slice(end);
    onInput(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + text.length;
      el.setSelectionRange(pos, pos);
    });
  };

  return (
    <div class="answer-field">
      <label for={`${idPrefix}-input`} class="answer-label">
        {lv.exercise.inputLabel}
      </label>
      <input
        ref={inputRef}
        id={`${idPrefix}-input`}
        class="answer-input"
        type="text"
        inputMode="text"
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellcheck={false}
        value={value}
        disabled={disabled}
        aria-describedby={describedBy}
        onInput={(e) => onInput((e.target as HTMLInputElement).value)}
      />
      <div class="math-keys" role="group" aria-label={lv.exercise.keyboard}>
        {KEYS.map((k) => (
          <button type="button" class="math-key" aria-label={k.aria} disabled={disabled} onClick={() => insert(k.insert)} key={k.label}>
            {k.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * The answer as it is in the DOM right now. Covers text typed into the
 * server-rendered field before the island hydrated (state may still be empty).
 */
export function readAnswer(form: HTMLFormElement | null, exercise: PreparedExercise, fallback: string): string {
  if (!form) return fallback;
  if (exercise.type === 'choice') {
    return form.querySelector<HTMLInputElement>('input[type="radio"]:checked')?.value ?? fallback;
  }
  return form.querySelector<HTMLInputElement>('.answer-input')?.value ?? fallback;
}

/** False during server render and hydration, true once the island is interactive. */
export function useHydrated(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready;
}
