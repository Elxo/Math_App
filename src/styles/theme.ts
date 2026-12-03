/**
 * The only place colours are defined. Generates the light/dark CSS custom
 * properties (inlined in <head> by BaseLayout) and is used by the contrast test.
 *
 * Theme selection: no data-theme attribute = follow the device
 * (prefers-color-scheme); data-theme="light" | "dark" = the user's choice.
 */

export type Palette = Record<string, string>;

export const topicIds = ['trigonometrija', 'pakapes-saknes-logaritmi', 'varbutiba'] as const;

export const light: Palette = {
  bg: '#f7f8fb',
  surface: '#ffffff',
  'surface-2': '#eef1f6',
  text: '#1b2333',
  muted: '#4d5869',
  border: '#d6dbe4',
  'border-strong': '#737c8c',
  track: '#e3e7ee',
  brand: '#1e4fa8',
  'on-accent': '#ffffff',
  focus: '#c2410c',

  'ok-soft': '#e5f4ea',
  'ok-text': '#14532d',
  'ok-border': '#8cc9a0',
  'ok-mark': '#1f7a3a',
  'bad-soft': '#fdecea',
  'bad-text': '#7a1a12',
  'bad-border': '#eea59e',
  'bad-mark': '#b42318',
  'warn-soft': '#fff4d6',
  'warn-text': '#7a4f00',

  'accent-trigonometrija': '#1e4fa8',
  'accent-soft-trigonometrija': '#e8effb',
  'accent-pakapes-saknes-logaritmi': '#6b3fa0',
  'accent-soft-pakapes-saknes-logaritmi': '#f1eafa',
  'accent-varbutiba': '#0f7660',
  'accent-soft-varbutiba': '#e3f4ef',

  'uc-axis': '#5b6475',
  'uc-circle': '#737c8c',
  'uc-cos': '#1d4ed8',
  'uc-sin': '#c81e1e',
  'uc-arc': '#8a5a00',
  'lb-base': '#b45309',
  'lb-exp': '#1d4ed8',
  'lb-res': '#047857',

  'poster-from': '#1b2333',
  'poster-to': '#2f3d58',
  'poster-text': '#ffffff',
  'play': '#d93025',
  'play-glyph': '#ffffff',
};

export const dark: Palette = {
  bg: '#121417',
  surface: '#1c1f24',
  'surface-2': '#262a31',
  text: '#e8eaed',
  muted: '#a9b0bb',
  border: '#343a43',
  'border-strong': '#7d8693',
  track: '#2e333b',
  brand: '#8fb4ff',
  'on-accent': '#121417',
  focus: '#fbbf24',

  'ok-soft': '#12301f',
  'ok-text': '#b7f0c9',
  'ok-border': '#2f6b45',
  'ok-mark': '#4ade80',
  'bad-soft': '#3a1717',
  'bad-text': '#fecaca',
  'bad-border': '#7f2a2a',
  'bad-mark': '#f87171',
  'warn-soft': '#33270a',
  'warn-text': '#fcd34d',

  'accent-trigonometrija': '#8fb4ff',
  'accent-soft-trigonometrija': '#1b2a45',
  'accent-pakapes-saknes-logaritmi': '#c4a5ef',
  'accent-soft-pakapes-saknes-logaritmi': '#2c2140',
  'accent-varbutiba': '#5fd0b4',
  'accent-soft-varbutiba': '#12312a',

  'uc-axis': '#8b94a3',
  'uc-circle': '#7d8693',
  'uc-cos': '#7aa7ff',
  'uc-sin': '#ff7b7b',
  'uc-arc': '#fbbf24',
  'lb-base': '#fdba74',
  'lb-exp': '#93b4ff',
  'lb-res': '#6ee7b7',

  'poster-from': '#23272e',
  'poster-to': '#323a4a',
  'poster-text': '#e8eaed',
  'play': '#ff5c4d',
  'play-glyph': '#121417',
};

/** Non-colour tokens that differ per theme. */
const shadow = {
  light: '0 1px 2px rgb(20 30 50 / 0.06), 0 2px 8px rgb(20 30 50 / 0.05)',
  dark: '0 1px 2px rgb(0 0 0 / 0.5), 0 2px 8px rgb(0 0 0 / 0.3)',
};

/** Browser UI colour (address bar on mobile). */
export const themeColor = { light: light.brand, dark: dark.bg };

const decls = (p: Palette, s: string, scheme: string) =>
  `color-scheme:${scheme};` + Object.entries(p).map(([k, v]) => `--${k}:${v};`).join('') + `--shadow:${s};`;

export function themeCss(): string {
  const accents = topicIds
    .map((t) => `[data-accent="${t}"]{--accent:var(--accent-${t});--accent-soft:var(--accent-soft-${t})}`)
    .join('');
  return [
    `:root{${decls(light, shadow.light, 'light')}--accent:var(--brand);--accent-soft:var(--accent-soft-trigonometrija)}`,
    `:root[data-theme="dark"]{${decls(dark, shadow.dark, 'dark')}}`,
    `@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${decls(dark, shadow.dark, 'dark')}}}`,
    accents,
  ].join('\n');
}

/** Runs in <head> before first paint: apply a stored explicit choice. */
export const themeBootScript = `try{var t=localStorage.getItem('msk:theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}`;

/**
 * Colour pairs that must meet WCAG AA in both themes:
 * 4.5:1 for text, 3:1 for UI components and graphics (WCAG 1.4.11).
 */
export const contrastPairs: { fg: string; bg: string; min: number; what: string }[] = [
  { fg: 'text', bg: 'bg', min: 4.5, what: 'body text' },
  { fg: 'text', bg: 'surface', min: 4.5, what: 'text on cards' },
  { fg: 'text', bg: 'surface-2', min: 4.5, what: 'text on panels / keys' },
  { fg: 'muted', bg: 'bg', min: 4.5, what: 'secondary text' },
  { fg: 'muted', bg: 'surface', min: 4.5, what: 'secondary text on cards' },
  { fg: 'muted', bg: 'surface-2', min: 4.5, what: 'secondary text on panels' },
  { fg: 'muted', bg: 'track', min: 4.5, what: '"nav datu" / "Drīzumā" badges' },
  { fg: 'brand', bg: 'surface', min: 4.5, what: 'logo, current nav item' },
  { fg: 'ok-text', bg: 'ok-soft', min: 4.5, what: 'correct feedback / Apgūts' },
  { fg: 'bad-text', bg: 'bad-soft', min: 4.5, what: 'wrong feedback / Jāatkārto' },
  { fg: 'warn-text', bg: 'warn-soft', min: 4.5, what: 'Gandrīz / draft banner' },
  { fg: 'ok-mark', bg: 'surface', min: 3, what: 'correct progress dot' },
  { fg: 'bad-mark', bg: 'surface', min: 3, what: 'wrong progress dot' },
  { fg: 'focus', bg: 'bg', min: 3, what: 'focus ring on page' },
  { fg: 'focus', bg: 'surface', min: 3, what: 'focus ring on cards' },
  { fg: 'border-strong', bg: 'surface', min: 3, what: 'input / choice borders' },
  { fg: 'uc-axis', bg: 'surface', min: 3, what: 'unit circle axes' },
  { fg: 'uc-circle', bg: 'surface', min: 3, what: 'unit circle' },
  { fg: 'uc-arc', bg: 'surface', min: 3, what: 'angle arc' },
  { fg: 'uc-cos', bg: 'surface', min: 4.5, what: 'cos segment + label' },
  { fg: 'uc-sin', bg: 'surface', min: 4.5, what: 'sin segment + label' },
  { fg: 'uc-cos', bg: 'surface-2', min: 4.5, what: 'cos readout label' },
  { fg: 'uc-sin', bg: 'surface-2', min: 4.5, what: 'sin readout label' },
  { fg: 'lb-base', bg: 'surface', min: 4.5, what: 'log diagram: base' },
  { fg: 'lb-exp', bg: 'surface', min: 4.5, what: 'log diagram: exponent' },
  { fg: 'lb-res', bg: 'surface', min: 4.5, what: 'log diagram: result' },
  { fg: 'poster-text', bg: 'poster-from', min: 4.5, what: 'video poster title' },
  { fg: 'poster-text', bg: 'poster-to', min: 4.5, what: 'video poster title' },
  ...topicIds.flatMap((t) => [
    { fg: `accent-${t}`, bg: 'surface', min: 4.5, what: `${t}: links on cards` },
    { fg: `accent-${t}`, bg: 'bg', min: 4.5, what: `${t}: links on page` },
    { fg: `accent-${t}`, bg: `accent-soft-${t}`, min: 4.5, what: `${t}: links in highlighted rows` },
    { fg: 'text', bg: `accent-soft-${t}`, min: 4.5, what: `${t}: text on highlighted rows / chips` },
    { fg: 'on-accent', bg: `accent-${t}`, min: 4.5, what: `${t}: button text / highlighted cells` },
  ]),
];
