/** Build an internal URL that respects the configured base path. */
export function href(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '');
  const clean = path.replace(/^\/+/, '');
  if (!clean) return `${base}/`;
  // Add a trailing slash to page routes (not to files with an extension or hashes).
  const needsSlash = !/[.#?]/.test(clean.split('/').pop() ?? '') && !clean.endsWith('/');
  return `${base}/${clean}${needsSlash ? '/' : ''}`;
}

export const routes = {
  home: () => href(''),
  topic: (topicId: string) => href(`temas/${topicId}`),
  subtopic: (topicId: string, subtopicId: string) => href(`temas/${topicId}/${subtopicId}`),
  diagnostic: (topicId: string) => href(`temas/${topicId}/diagnostika`),
  prereq: (blockId: string) => href(`prieksz/${blockId}`),
  progress: () => href('mans-progress'),
  survey: () => href('aptauja'),
  about: () => href('par'),
};
