/**
 * Build-time rendering of short texts with inline LaTeX ($…$, $$…$$) and **bold**.
 * Used for exercise prompts, hints, solutions and misconception messages so the
 * browser receives ready HTML and islands don't need KaTeX JavaScript.
 */
import katex from 'katex';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderText(s: string): string {
  return escapeHtml(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

export interface RenderOptions {
  /** Allow \htmlClass{…}{…} so parts of a formula can take theme colours from CSS. */
  allowHtmlClass?: boolean;
}

export function renderMath(text: string, opts: RenderOptions = {}): string {
  const katexOpts = {
    throwOnError: true,
    trust: opts.allowHtmlClass ? (ctx: { command: string }) => ctx.command === '\\htmlClass' : false,
    strict: opts.allowHtmlClass ? ('ignore' as const) : ('warn' as const),
  };
  const parts = text.split(/(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g);
  return parts
    .map((part) => {
      if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
        return katex.renderToString(part.slice(2, -2), { ...katexOpts, displayMode: true });
      }
      if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
        return katex.renderToString(part.slice(1, -1), { ...katexOpts, displayMode: false });
      }
      return renderText(part);
    })
    .join('');
}
