import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DependenciesContext, type Dependencies } from '@/core/application/dependencies';
import type { ResearchJob } from '@/core/model/travel';
import { sampleRankings } from '@/infrastructure/services/sampleRankings';
import { fakeDependencies, job, request } from '@/test/fixtures';
import { appRoutes } from './routes';

const sessions: { client: QueryClient; router: ReturnType<typeof createMemoryRouter> }[] = [];

function renderRoute(path: string, dependencies: Dependencies = fakeDependencies()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  sessions.push({ client, router });
  render(
    <DependenciesContext.Provider value={dependencies}>
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </DependenciesContext.Provider>,
  );
  return router;
}

afterEach(() => {
  for (const { client, router } of sessions.splice(0)) {
    router.dispose();
    client.clear();
  }
});

describe('application routes after the UIModules move', () => {
  it('renders discovery at / with the original hero and navigation', () => {
    renderRoute('/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Where will love take you next?',
    );
    expect(screen.getByRole('img', { name: /A couple relaxing beside/ })).toHaveAttribute(
      'src',
      '/images/resort-sunset.png',
    );
    expect(screen.getByRole('link', { name: 'Discover' })).toHaveAttribute(
      'href',
      '/#destinations',
    );
    expect(screen.getByRole('link', { name: 'How it works' })).toHaveAttribute(
      'href',
      '/#how-it-works',
    );
  });

  it('navigates from discovery through /research/:jobId to /rankings/:jobId', async () => {
    const dependencies = fakeDependencies();
    let currentJob = job;
    let publish: (value: ResearchJob) => void = () => {};
    dependencies.travel.getResearchStatus = vi.fn(async () => currentJob);
    dependencies.travel.getRankedResults = vi.fn(async () => sampleRankings(request));
    dependencies.researchUpdates.subscribe = vi.fn((_id, onUpdate) => {
      publish = onUpdate;
      return vi.fn();
    });
    const user = userEvent.setup();
    const router = renderRoute('/', dependencies);
    await user.click(screen.getByRole('button', { name: 'Find our escape' }));
    expect(await screen.findByText('RESEARCH SIMULATION')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/research/test-job');
    expect(dependencies.travel.getResearchStatus).toHaveBeenCalledWith('test-job');
    await waitFor(() => expect(dependencies.researchUpdates.subscribe).toHaveBeenCalled());
    currentJob = { ...job, status: 'completed', stage: 'Completed', stageIndex: 5 };
    act(() => publish(currentJob));
    expect(await screen.findByText('10 of 10 escapes')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/rankings/test-job');
    expect(dependencies.travel.getRankedResults).toHaveBeenCalledWith('test-job');
  });

  it('opens an existing results URL directly', async () => {
    const dependencies = fakeDependencies();
    dependencies.travel.getResearchStatus = vi.fn(async (): Promise<ResearchJob> => ({
      ...job,
      status: 'completed',
    }));
    dependencies.travel.getRankedResults = vi.fn(async () => sampleRankings(request));
    renderRoute('/rankings/test-job', dependencies);
    expect(await screen.findByText('10 of 10 escapes')).toBeInTheDocument();
    expect(dependencies.travel.getResearchStatus).toHaveBeenCalledWith('test-job');
    expect(screen.getAllByRole('article')).toHaveLength(10);
  });

  it.each([
    ['/research/missing', 'This chapter is missing.'],
    ['/rankings/missing', 'Let’s find your next escape.'],
  ])('handles a missing session at %s', async (path, title) => {
    const dependencies = fakeDependencies();
    dependencies.travel.getResearchStatus = vi.fn(async () => null);
    renderRoute(path, dependencies);
    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
    expect(dependencies.travel.getResearchStatus).toHaveBeenCalledWith('missing');
  });

  it('renders the existing not-found page for unknown URLs', () => {
    renderRoute('/unknown-page');
    expect(
      screen.getByRole('heading', { name: 'A beautiful place. A missing page.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Plan a new escape' })).toHaveAttribute('href', '/');
  });
});
