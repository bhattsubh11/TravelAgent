import type {
  DestinationRankingResult,
  DestinationScores,
  ResearchResults,
} from '@/core/model/travel';
export type RankingSort = 'relevance' | 'cost-asc' | 'cost-desc';
export const rankingSortOptions: readonly { value: RankingSort; label: string }[] = [
  { value: 'relevance', label: 'Highest relevance' },
  { value: 'cost-asc', label: 'Price: low to high' },
  { value: 'cost-desc', label: 'Price: high to low' },
];
export const scoreLabels: readonly { key: keyof DestinationScores; label: string }[] = [
  { key: 'budget', label: 'Budget fit' },
  { key: 'romance', label: 'Romance' },
  { key: 'preferences', label: 'Preferences' },
  { key: 'season', label: 'Season' },
  { key: 'convenience', label: 'Convenience' },
  { key: 'confidence', label: 'Confidence' },
];
/** The UI shows the mock notice if any part of the payload is marked as mock. */
export function isMockResult(results: ResearchResults) {
  return (
    results.isMock || results.destinations.some((d) => d.isMock || d.evidence.some((e) => e.isMock))
  );
}
export function selectRankings(
  results: readonly DestinationRankingResult[],
  sort: RankingSort,
  budget: number | null,
) {
  // An unknown cost cannot be "within budget", and sorts after all known costs.
  const byCost = (a: DestinationRankingResult, b: DestinationRankingResult, sign: 1 | -1) => {
    if (a.estimatedCost === null || b.estimatedCost === null) {
      return Number(a.estimatedCost === null) - Number(b.estimatedCost === null);
    }
    return sign * (a.estimatedCost - b.estimatedCost);
  };
  return results
    .filter(
      (item) => budget === null || (item.estimatedCost !== null && item.estimatedCost <= budget),
    )
    .sort((a, b) =>
      sort === 'cost-asc'
        ? byCost(a, b, 1)
        : sort === 'cost-desc'
          ? byCost(a, b, -1)
          : a.rank - b.rank,
    );
}
