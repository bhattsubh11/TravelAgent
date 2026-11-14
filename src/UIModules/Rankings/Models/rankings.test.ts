import { describe, it, expect } from 'vitest';
import { selectRankings } from './rankings';
import { sampleRankings } from '@/infrastructure/services/sampleRankings';
import { request } from '@/test/fixtures';
describe('ranking selection', () => {
  const results = sampleRankings(request);
  it('sorts relevance and both price directions without mutating server state', () => {
    const original = [...results];
    const reversed = [...results].reverse();
    expect(selectRankings(reversed, 'relevance', null)[0]?.score).toBe(96);
    expect(selectRankings(results, 'cost-asc', null)[0]?.estimatedTotalInr).toBe(76000);
    expect(selectRankings(results, 'cost-desc', null)[0]?.estimatedTotalInr).toBe(134500);
    expect(results).toEqual(original);
  });
  it('includes the budget boundary and handles no results', () => {
    expect(selectRankings(results, 'relevance', 76000)).toHaveLength(1);
    expect(selectRankings(results, 'relevance', 10000)).toEqual([]);
    expect(selectRankings([], 'relevance', null)).toEqual([]);
  });
});
