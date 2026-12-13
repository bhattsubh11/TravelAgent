import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
import { EmptyState, ErrorState, LoadingState } from '@/shared/components/States';
import { formatMoney } from '@/shared/lib/utils';
import { useResearchViewModel } from '../ViewModels/useResearchViewModel';
import { StageList } from '../Components/StageList';
export function ResearchPage() {
  const vm = useResearchViewModel();
  if (vm.isLoading) return <LoadingState label="Opening your research session…" />;

  if (vm.error) return <ErrorState message={vm.error} onRetry={vm.retry} />;
  if (!vm.job)
    return (
      <EmptyState
        title="This chapter is missing."
        description="We cannot find this research job. Start a new escape to continue."
      />
    );
  if (vm.job.status === 'Cancelled')
    return (
      <EmptyState
        title="A pause in the planning."
        description="Your research was cancelled. Start a new search whenever inspiration returns."
      />
    );
  if (vm.job.status === 'Failed')
    return (
      <EmptyState
        title="We could not finish this one."
        description={`${vm.failure} Start a new search.`}
      />
    );
  if (vm.job.status === 'Completed')
    return (
      <div className="state-panel">
        <h1>Your shortlist is ready.</h1>
        <Button asChild>
          <Link to={vm.resultsUrl}>View your escapes</Link>
        </Button>
      </div>
    );
  return (
    <div className="page-container research-page">
      <div className="research-heading">
        <h1>
          A little magic.
          <br />
          <em>A world of possibilities.</em>
        </h1>
        <p>Imagining your escape to {vm.countryName}, one thoughtful step at a time.</p>
      </div>
      <div className="research-layout">
        <div className="research-visual">
          <img src="/images/resort-sunset.png" alt="A peaceful sunset escape for two" />
          <div>
            <Heart size={24} />
            <p>
              Good things are
              <br />
              better <em>together.</em>
            </p>
          </div>
        </div>
        <section className="research-progress" aria-label="Research progress">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">Your escape is taking shape</h2>
            <span className="text-sm text-primary">{vm.progress}%</span>
          </div>
          <progress
            max="100"
            value={vm.progress}
            aria-label="Research completion"
            className="my-5 w-full"
          />
          <p role="status" aria-live="polite" className="min-h-10 text-sm text-muted-foreground">
            {vm.description}
          </p>
          {vm.job.attempt > 1 && (
            <p className="mb-3 text-xs text-muted-foreground">
              Attempt {vm.job.attempt}. The research started again.
            </p>
          )}
          {vm.retryNotice && (
            <p role="status" className="mb-3 text-xs text-muted-foreground">
              {vm.retryNotice}
            </p>
          )}
          {vm.isCollecting && (
            <p role="status" className="mb-4 rounded-lg border p-3 text-sm">
              We have no recent information about {vm.countryName}, so we are collecting it now.
              This can take a few minutes. You can leave this page and open it again later.
            </p>
          )}
          <StageList stages={vm.stages} />
          <div className="research-summary">
            <span>{vm.job.request.durationDays} days</span>
            <span>
              {vm.job.request.travellers}{' '}
              {vm.job.request.travellers === 1 ? 'traveller' : 'travellers'}
            </span>
            <span>{formatMoney(vm.job.request.budget, vm.job.request.currency)} budget</span>
          </div>
          <p className="my-5 text-xs leading-relaxed text-muted-foreground">
            You can refresh this page without losing progress.
          </p>
          <Button variant="outline" size="sm" onClick={vm.cancel} disabled={vm.isCancelling}>
            {vm.isCancelling ? 'Cancelling…' : 'Cancel research'}
          </Button>
          {vm.cancelError && (
            <p role="alert" className="field-error">
              {vm.cancelError}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
