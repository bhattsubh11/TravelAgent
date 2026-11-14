import { act, render, screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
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
  it('shows a simulation and cancels through the use case', async () => {
    const dependencies = fakeDependencies();
    const user = userEvent.setup();
    render(<RoutesHarness />, { wrapper: testWrapper(dependencies) });
    expect(await screen.findByText('RESEARCH SIMULATION')).toBeInTheDocument();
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
    act(() => notify({ ...job, status: 'completed', stage: 'Completed', stageIndex: 5 }));
    expect(await screen.findByText('Completed results')).toBeInTheDocument();
    expect(stop).toHaveBeenCalled();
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
