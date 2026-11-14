import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { DependenciesContext, type Dependencies } from '@/core/application/dependencies';
import type { ResearchJob, TravelSearchRequest } from '@/core/model/travel';
export const request: TravelSearchRequest = {
  country: 'ID',
  destinationId: 'all',
  budgetInr: 150000,
  durationDays: 6,
  departureDate: '',
  preferences: ['Romance', 'Nature'],
};
export const job: ResearchJob = {
  id: 'test-job',
  request,
  createdAt: 1000,
  expiresAt: 9999999999999,
  status: 'running',
  stage: 'Preparing research',
  stageIndex: 0,
  simulation: true,
};
export function fakeDependencies(): Dependencies {
  return {
    travel: {
      startResearch: vi.fn().mockResolvedValue(job),
      getResearchStatus: vi.fn().mockResolvedValue(job),
      getRankedResults: vi.fn().mockResolvedValue([]),
      cancelResearch: vi.fn().mockResolvedValue({ ...job, status: 'cancelled' }),
    },
    researchUpdates: { subscribe: vi.fn().mockReturnValue(vi.fn()) },
    logger: { error: vi.fn() },
  };
}
export function testWrapper(dependencies: Dependencies) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <DependenciesContext.Provider value={dependencies}>
        <QueryClientProvider client={client}>
          <MemoryRouter>{children}</MemoryRouter>
        </QueryClientProvider>
      </DependenciesContext.Provider>
    );
  };
}
