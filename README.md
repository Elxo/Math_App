# MatemātikaSkaidri — pilot website

A static pilot site for Latvian 12th-grade students preparing for the centralized math exam (optimal level).
Three pilot topics, each with one fully built subtopic: three explanation styles, a prerequisite map,
auto-checked exercises with targeted feedback, a diagnostic per topic, and local progress tracking.

No accounts, no backend, no AI: answer checking and recommendations are plain, tested code.
Progress is stored only in the browser (`localStorage`, key `msk:data`).

Stack: [Astro](https://astro.build) (static) + Preact islands, KaTeX, mathjs (parser only), Vitest.
The full brief is in [SPEC.md](SPEC.md).

## Run locally

Requires Node.js 22.23+ (CI uses 24).

```sh
npm install
npm run dev               # http://localhost:4321/Math_App/
npm run build             # static site in dist/
npm run preview           # serve dist/ locally
npm test                  # unit tests (checker, mastery, graph, content)
npm run validate-content  # check all content ids, the prerequisite graph and every answer
npm run check             # TypeScript / Astro type check
```

In dev mode, pages whose content still has `reviewed: false` show a yellow "Melnraksts" banner.
It never appears in the production build.

## Edit content

All content is in `src/content/` and is validated against the schemas in `src/content/schemas.ts`.

| What | Where |
|---|---|
| Topics (title, intro, prerequisites, subtopic order, diagnostic) | `topics/*.yaml` |
| Subtopics (status `pilot` / `coming_soon`, prerequisites, video key) | `subtopics/*.yaml` |
| Explanations (3 per pilot subtopic, MDX + KaTeX) | `explanations/*.mdx` |
| Prerequisite blocks (MDX + check set) | `prerequisites/*.mdx` |
| Exercises, diagnostics, prerequisite checks | `exercises/*.json` |
| Typical mistakes and their feedback | `misconceptions.yaml` |
| All UI wording | `src/i18n/lv.ts` |

- Math uses `$…$` (inline) and `$$…$$` (display). In JSON, escape backslashes: `"$\\frac{1}{2}$"`.
- Exercise `answer` is a mathjs expression (`1/2`, `-sqrt(3)/2`, `37.5`); for `choice` items it is the option id.
  `wrongAnswers` map typical wrong values to a misconception id.
- When you have reviewed an MDX file's math and wording, set `reviewed: true` in its frontmatter.
- After any change, run `npm run validate-content`. It fails if an id is missing, the prerequisite graph has
  a cycle, a pilot subtopic lacks 3 distinct explanation styles, or the checker would reject a canonical
  answer / accept a listed wrong answer.

Students can type answers as `1/2`, `0,5`, `0.5`, `√3`, `sqrt(3)`, `2^3`, `−4/5`, `x=9`, `37,5%`, etc.

## Set video IDs and the survey URL

Edit `src/config.ts`:

```ts
surveyUrl: 'https://tally.so/embed/XXXXXX',  // empty = "Aptauja drīzumā"
videos: {
  'trig-pilot': 'dQw4w9WgXcQ',                // the YouTube id after "v="; empty = "Video drīzumā"
  'log-pilot': '',
  'prob-pilot': '',
},
```

Videos use a click-to-load facade: nothing is requested from YouTube until the student presses play,
and the embed uses `youtube-nocookie.com`. The survey questions to create are in
[docs/survey-questions.md](docs/survey-questions.md).

Optional cookie-less analytics: set `analytics.enabled: true` and `analytics.goatcounterCode`.

## Deploy (GitHub Pages)

1. In the GitHub repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Push to `main`. The workflow `.github/workflows/deploy.yml` validates content, runs the tests,
   builds with `withastro/action` and deploys with `actions/deploy-pages`.
   Pull requests run only the checks.
3. The site is served at `https://elxo.github.io/Math_App/`.

If the repo or account name changes, update `site` and `basePath` in `src/config.ts`
(use `basePath: '/'` for a custom domain or a `<user>.github.io` repo). All internal links go through
`src/lib/url.ts`, so nothing else needs changing.

## Project layout

```
src/config.ts            site name, base path, survey URL, video IDs, analytics flag
src/i18n/lv.ts           all UI strings
src/content/             content data + schemas.ts (Zod)
src/content.config.ts    Astro content collections
src/lib/checker.ts       answer normalization + whitelisted evaluation
src/lib/mastery.ts       mastery levels + recommendations (with plain-language reasons)
src/lib/graph.ts         prerequisite graph (cycle check, transitive prerequisites)
src/lib/storage.ts       versioned localStorage document, in-memory fallback
src/components/          Astro components + Preact islands (ExerciseRunner, Diagnostic, UnitCircle, ProgressView)
src/pages/               routes
scripts/validate-content.ts
tests/
```
