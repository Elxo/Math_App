/**
 * Prerequisite graph helpers. Nodes are skill ids (subtopics and prerequisite
 * blocks); an edge A → B means "A requires B".
 */
export type Graph = Record<string, string[]>;

/** Return one cycle as a list of ids (first id repeated at the end), or null. */
export function findCycle(graph: Graph): string[] | null {
  const WHITE = 0, GREY = 1, BLACK = 2;
  const color: Record<string, number> = {};
  const stack: string[] = [];

  const visit = (id: string): string[] | null => {
    color[id] = GREY;
    stack.push(id);
    for (const next of graph[id] ?? []) {
      const c = color[next] ?? WHITE;
      if (c === GREY) return [...stack.slice(stack.indexOf(next)), next];
      if (c === WHITE) {
        const found = visit(next);
        if (found) return found;
      }
    }
    stack.pop();
    color[id] = BLACK;
    return null;
  };

  for (const id of Object.keys(graph)) {
    if ((color[id] ?? WHITE) === WHITE) {
      const found = visit(id);
      if (found) return found;
    }
  }
  return null;
}

/**
 * All transitive prerequisites of `id`, deepest first (a prerequisite always
 * appears before anything that depends on it). Does not include `id` itself.
 */
export function prerequisitesOf(graph: Graph, id: string): string[] {
  const seen = new Set<string>();
  const order: string[] = [];
  const visit = (node: string) => {
    for (const next of graph[node] ?? []) {
      if (seen.has(next)) continue;
      seen.add(next);
      visit(next);
      order.push(next);
    }
  };
  visit(id);
  return order;
}
