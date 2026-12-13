import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { DependenciesContext, type Dependencies } from '@/core/application/dependencies';
import type { ResearchJob, TravelSearchRequest } from '@/core/model/travel';
import { toResearchResults } from '@/infrastructure/services/HttpTravelDiscoveryService';
import payload from './results.fixture.json';
export const request: TravelSearchRequest = {
  country: 'ID',
  destination: '',
  budget: 150000,
  currency: 'INR',
  durationDays: 6,
  travellers: 1,
  origin: '',
  departureDate: '',
  preferences: ['Romance', 'Nature'],
};
export const job: ResearchJob = {
  id: 'test-job',
  request,
  status: 'PreparingResearch',
  createdAt: '2027-01-01T10:00:00.000Z',
  updatedAt: '2027-01-01T10:00:01.000Z',
  attempt: 1,
  errorCode: null,
  stages: [
    { status: 'Queued', at: '2027-01-01T10:00:00.000Z', attempt: 0 },
    { status: 'PreparingResearch', at: '2027-01-01T10:00:01.000Z', attempt: 1 },
  ],
};
/** A real `ResearchResults` body, captured from the middle tier. */
export const resultsPayload = payload;
export const results = toResearchResults(payload);
export function fakeDependencies(): Dependencies {
  return {
    travel: {
      listCountries: vi.fn().mockResolvedValue([
        { code: 'ID', name: 'Indonesia' },
        { code: 'TH', name: 'Thailand' },
      ]),
      startResearch: vi.fn().mockResolvedValue({ jobId: job.id }),
      getResearchStatus: vi.fn().mockResolvedValue(job),
      getRankedResults: vi.fn().mockResolvedValue(results),
      cancelResearch: vi.fn().mockResolvedValue({ ...job, status: 'Cancelled' }),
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
