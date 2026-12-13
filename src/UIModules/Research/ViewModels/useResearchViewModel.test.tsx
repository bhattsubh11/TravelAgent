import { act, render, screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { ServiceError } from '@/core/application/errors';
import type { ResearchJob } from '@/core/model/travel';
import { fakeDependencies, testWrapper, job } from '@/test/fixtures';
import { ResearchPage } from '../Views/ResearchPage';
function RoutesHarness() {
  return (
    <Routes>
      <Route path="/" element={<ResearchPage />} />
      <Route path="/rankings/" element={<div>Completed results</div>} />
    </Routes>
  );
}
describe('research presentation and lifecycle', () => {
  it('shows progress and cancels through the use case', async () => {
    const dependencies = fakeDependencies();
    const user = userEvent.setup();
    render(<RoutesHarness />, { wrapper: testWrapper(dependencies) });
    expect(
      await screen.findByRole('heading', { name: 'Your escape is taking shape' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel research' }));
    expect(await screen.findByText('A pause in the planning.')).toBeInTheDocument();
    expect(dependencies.travel.cancelResearch).toHaveBeenCalled();
  });
  it('navigates when a transport-neutral update reports completion and cleans up', async () => {
    const dependencies = fakeDependencies();
    let notify: (job: ResearchJob) => void = () => {};
    const stop = vi.fn();
    dependencies.researchUpdates.subscribe = vi.fn((_id, onUpdate) => {
      notify = onUpdate;
      return stop;
    });
    render(<RoutesHarness />, { wrapper: testWrapper(dependencies) });
    await waitFor(() => expect(dependencies.researchUpdates.subscribe).toHaveBeenCalled());
    act(() => notify({ ...job, status: 'Completed' }));
    expect(await screen.findByText('Completed results')).toBeInTheDocument();
    expect(stop).toHaveBeenCalled();
  });
  it('shows the attempt number and stage times of a retried job', async () => {
    const dependencies = fakeDependencies();
    dependencies.travel.getResearchStatus = async () => ({ ...job, attempt: 2 });
    render(<RoutesHarness />, { wrapper: testWrapper(dependencies) });
    expect(await screen.findByText(/Attempt 2/)).toBeInTheDocument();
  });
  it('shows a failed job with its error code and does not subscribe', async () => {
    const dependencies = fakeDependencies();
    dependencies.travel.getResearchStatus = async () => ({
      ...job,
      status: 'Failed',
      errorCode: 'job_timeout',
    });
    render(<RoutesHarness />, { wrapper: testWrapper(dependencies) });
    expect(await screen.findByText('We could not finish this one.')).toBeInTheDocument();
    expect(screen.getByText(/took too long and was stopped/)).toBeInTheDocument();
    expect(dependencies.researchUpdates.subscribe).not.toHaveBeenCalled();
  });
  it('keeps the progress page and shows a message when cancel fails', async () => {
    const dependencies = fakeDependencies();
    dependencies.travel.cancelResearch = async () => {
      throw new ServiceError('rate_limited', 429, 'rate_limited');
    };
    const user = userEvent.setup();
    render(<RoutesHarness />, { wrapper: testWrapper(dependencies) });
    await user.click(await screen.findByRole('button', { name: 'Cancel research' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many requests');
    expect(screen.getByRole('button', { name: 'Cancel research' })).toBeInTheDocument();
  });
  it('moves to the results when the job completed before the cancel', async () => {
    const dependencies = fakeDependencies();
    dependencies.travel.cancelResearch = async () => ({ ...job, status: 'Completed' });
    const user = userEvent.setup();
    render(<RoutesHarness />, { wrapper: testWrapper(dependencies) });
    await user.click(await screen.findByRole('button', { name: 'Cancel research' }));
    expect(await screen.findByText('Completed results')).toBeInTheDocument();
  });
  it('tells the user about backoff and clears the notice after an update', async () => {
    const dependencies = fakeDependencies();
    let update: (next: ResearchJob) => void = () => {};
    let retrying: (retry: { delayMs: number; rateLimited: boolean }) => void = () => {};
    dependencies.researchUpdates.subscribe = vi.fn((_id, onUpdate, _onError, onRetry) => {
      update = onUpdate;
      retrying = onRetry!;
      return vi.fn();
    });
    render(<RoutesHarness />, { wrapper: testWrapper(dependencies) });
    await waitFor(() => expect(dependencies.researchUpdates.subscribe).toHaveBeenCalled());
    act(() => retrying({ delayMs: 4000, rateLimited: true }));
    expect(screen.getByText('Too many requests. Trying again in 4 seconds.')).toBeInTheDocument();
    act(() => update({ ...job, status: 'CollectingSources' }));
    await waitFor(() => expect(screen.queryByText(/Trying again/)).not.toBeInTheDocument());
  });
  it('asks the user to wait while a country is collected', async () => {
    const dependencies = fakeDependencies();
    dependencies.travel.getResearchStatus = async () => ({
      ...job,
      status: 'WaitingForCollection',
      request: { ...job.request, country: 'TH', travellers: 1 },
    });
    render(<RoutesHarness />, { wrapper: testWrapper(dependencies) });
    expect(await screen.findByText(/we are collecting it now/)).toBeInTheDocument();
    expect(await screen.findByText(/information about Thailand/)).toBeInTheDocument();
    expect(screen.getByText('1 traveller')).toBeInTheDocument();
  });
  it('handles missing jobs safely', async () => {
    const dependencies = fakeDependencies();
    dependencies.travel.getResearchStatus = async () => null;
    render(<RoutesHarness />, { wrapper: testWrapper(dependencies) });
    expect(await screen.findByText('This chapter is missing.')).toBeInTheDocument();
    expect(dependencies.researchUpdates.subscribe).not.toHaveBeenCalled();
  });
  it('offers retry for update transport errors', async () => {
    const dependencies = fakeDependencies();
    let fail: (error: Error) => void = () => {};
    dependencies.researchUpdates.subscribe = vi.fn((_id, _update, onError) => {
      fail = onError;
      return vi.fn();
    });
    const user = userEvent.setup();
    render(<RoutesHarness />, { wrapper: testWrapper(dependencies) });
    await waitFor(() => expect(dependencies.researchUpdates.subscribe).toHaveBeenCalled());
    act(() => fail(new Error('Connection interrupted.')));
    expect(await screen.findByRole('alert')).toHaveTextContent('Connection interrupted.');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(dependencies.researchUpdates.subscribe).toHaveBeenCalledTimes(2));
  });
});
