/** `npm run validate-content`: checks ids, the prerequisite graph and every exercise answer. */
import { loadContent, validateContent } from './lib/content.ts';

const { content, errors: loadErrors } = loadContent();
const errors = [...loadErrors, ...validateContent(content)];

const count = content.exerciseSets.reduce((n, s) => n + s.exercises.length, 0);
console.log(
  `Content: ${content.topics.length} topics, ${content.subtopics.length} subtopics, ` +
    `${content.explanations.length} explanations, ${content.prerequisites.length} prerequisite blocks, ` +
    `${content.exerciseSets.length} exercise sets (${count} exercises), ${content.misconceptions.length} misconceptions.`,
);

if (errors.length) {
  console.error(`\n✗ ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log('✓ Content is valid.');
