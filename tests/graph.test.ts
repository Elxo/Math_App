import { describe, it, expect } from 'vitest';
import { findCycle, prerequisitesOf } from '../src/lib/graph';

describe('findCycle', () => {
  it('returns null for a DAG', () => {
    expect(findCycle({ a: ['b', 'c'], b: ['c'], c: [] })).toBeNull();
  });
  it('finds a cycle', () => {
    const cycle = findCycle({ a: ['b'], b: ['c'], c: ['a'] });
    expect(cycle).not.toBeNull();
    expect(cycle![0]).toBe(cycle![cycle!.length - 1]);
  });
  it('finds a self-loop', () => {
    expect(findCycle({ a: ['a'] })).toEqual(['a', 'a']);
  });
  it('handles edges to unknown nodes', () => {
    expect(findCycle({ a: ['x'] })).toBeNull();
  });
});

describe('prerequisitesOf', () => {
  const g = { s: ['t', 'p1'], t: ['p2'], p1: [], p2: [] };
  it('returns transitive prerequisites, deepest first', () => {
    const order = prerequisitesOf(g, 's');
    expect(order.sort()).toEqual(['p1', 'p2', 't']);
    const o = prerequisitesOf(g, 's');
    expect(o.indexOf('p2')).toBeLessThan(o.indexOf('t'));
  });
  it('does not loop forever on cycles', () => {
    expect(prerequisitesOf({ a: ['b'], b: ['a'] }, 'a').sort()).toEqual(['a', 'b']);
  });
});
