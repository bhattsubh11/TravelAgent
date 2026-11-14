import { ArrowLeft, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
import { EmptyState, ErrorState, LoadingState } from '@/shared/components/States';
import { formatInr } from '@/shared/lib/utils';
import { useRankingsViewModel } from '../ViewModels/useRankingsViewModel';
import { DestinationCard } from '../Components/DestinationCard';
export function RankingsPage() {
  const vm = useRankingsViewModel();
  if (vm.isLoading) return <LoadingState label="Gathering your sample escapes…" />;
  if (vm.error) return <ErrorState message={vm.error} onRetry={vm.retry} />;
  if (!vm.job)
    return (
      <EmptyState
        title="Let’s find your next escape."
        description="This research session is missing or expired. Your next chapter starts with a new search."
      />
    );
  if (vm.job.status === 'running')
    return (
      <div className="state-panel">
        <h1 className="font-display text-3xl">Your research is still unfolding.</h1>
        <Button className="mt-5" asChild>
          <Link to={vm.researchUrl}>Return to research</Link>
        </Button>
      </div>
    );
  if (vm.job.status === 'cancelled')
    return (
      <EmptyState
        title="This research was paused."
        description="Start a new escape to explore your sample recommendations."
      />
    );
  return (
    <div className="page-container rankings-page">
      <Link to="/#plan" className="back-link">
        <ArrowLeft size={15} /> A different escape
      </Link>
      <div className="results-heading">
        <div>
          <span className="eyebrow">YOUR NEXT CHAPTER, SHORTLISTED</span>
          <h1>
            Somewhere you'll love.
            <br />
            <em>Someone you love.</em>
          </h1>
          <p>
            {vm.total} sample {vm.total === 1 ? 'escape' : 'escapes'} in {vm.countryName} ·{' '}
            {vm.job.request.durationDays} days · Just the two of you
          </p>
        </div>
        <span className="simulation-label">
          <Sparkles size={13} /> DEMO RESULTS
        </span>
      </div>
      <aside className="demo-notice">
        <Sparkles size={17} />
        <p>
          <strong>A little inspiration, not a travel quote.</strong> Scores, costs, and ordering are
          fictional. Estimates illustrate a 6-day trip and are not adjusted to your dates or
          duration. Sources have not been researched or verified.
        </p>
      </aside>
      <div className="ranking-toolbar">
        <span className="text-sm text-muted-foreground">
          {vm.results.length} of {vm.total} escapes
        </span>
        <div className="ranking-controls">
          <label className="budget-toggle">
            <input
              type="checkbox"
              checked={vm.withinBudget}
              onChange={(event) => vm.setWithinBudget(event.target.checked)}
            />
            Within our {formatInr(vm.job.request.budgetInr)} budget
          </label>
          <label className="flex items-center gap-2 text-sm">
            <SlidersHorizontal size={15} />
            <span className="sr-only">Sort destinations</span>
            <select
              className="sort-select"
              value={vm.sort}
              onChange={(event) => vm.setSort(event.target.value)}
            >
              {vm.sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className="rankings-list">
        {vm.results.map((result) => (
          <DestinationCard key={result.destination.id} result={result} />
        ))}
      </div>
      {!vm.results.length && (
        <div className="state-panel">
          <h2 className="font-display text-3xl">A little more room to dream.</h2>
          <p className="my-4 text-muted-foreground">
            No sample escapes fit this budget. See all escapes or start with a different budget.
          </p>
          <Button onClick={() => vm.setWithinBudget(false)}>Show all sample escapes</Button>
        </div>
      )}
      <p className="mt-8 text-center text-xs text-muted-foreground">
        Rank numbers retain their original demo order when you sort.
      </p>
    </div>
  );
}
