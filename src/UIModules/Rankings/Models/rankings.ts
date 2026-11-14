import type { DestinationRankingResult } from '@/core/model/travel';
export type RankingSort = 'relevance' | 'cost-asc' | 'cost-desc';
export const rankingSortOptions: readonly { value: RankingSort; label: string }[] = [
  { value: 'relevance', label: 'Highest relevance' },
  { value: 'cost-asc', label: 'Price: low to high' },
  { value: 'cost-desc', label: 'Price: high to low' },
];
export function selectRankings(
  results: readonly DestinationRankingResult[],
  sort: RankingSort,
  budget: number | null,
) {
  return results
    .filter((item) => budget === null || item.estimatedTotalInr <= budget)
    .sort((a, b) =>
      sort === 'cost-asc'
        ? a.estimatedTotalInr - b.estimatedTotalInr
        : sort === 'cost-desc'
          ? b.estimatedTotalInr - a.estimatedTotalInr
          : b.score - a.score,
    );
}
