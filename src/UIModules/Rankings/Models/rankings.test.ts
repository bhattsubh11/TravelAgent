import { describe, it, expect } from 'vitest';
import type { DestinationRankingResult } from '@/core/model/travel';
import { results } from '@/test/fixtures';
import { isMockResult, scoreLabels, selectRankings } from './rankings';
const items = results.destinations;
const names = (list: DestinationRankingResult[]) => list.map((d) => d.name);
const withCost = (name: string, rank: number, estimatedCost: number | null) => ({
  ...items[0]!,
  name,
  rank,
  estimatedCost,
});
describe('ranking selection', () => {
  const list = [withCost('b', 2, 200), withCost('a', 1, 300), withCost('c', 3, null)];
  it('sorts by rank and by cost without mutating server state', () => {
    const original = [...list];
    expect(names(selectRankings(list, 'relevance', null))).toEqual(['a', 'b', 'c']);
    expect(names(selectRankings(list, 'cost-asc', null))).toEqual(['b', 'a', 'c']);
    expect(names(selectRankings(list, 'cost-desc', null))).toEqual(['a', 'b', 'c']);
    expect(list).toEqual(original);
  });
  it('includes the budget boundary and leaves out unknown costs', () => {
    expect(names(selectRankings(list, 'relevance', 200))).toEqual(['b']);
    expect(selectRankings(list, 'relevance', 10)).toEqual([]);
    expect(selectRankings([], 'relevance', null)).toEqual([]);
  });
  it('covers all six score parts of a real payload', () => {
    expect(scoreLabels.map((s) => s.key).sort()).toEqual(Object.keys(items[0]!.components).sort());
  });
  it('detects mock data at any level', () => {
    const real = {
      ...results,
      isMock: false,
      destinations: items.map((d) => ({
        ...d,
        isMock: false,
        evidence: d.evidence.map((e) => ({ ...e, isMock: false })),
      })),
    };
    expect(isMockResult(real)).toBe(false);
    const first = real.destinations[0]!;
    const evidence = [{ ...first.evidence[0]!, isMock: true }];
    expect(isMockResult({ ...real, destinations: [{ ...first, evidence }] })).toBe(true);
  });
});
