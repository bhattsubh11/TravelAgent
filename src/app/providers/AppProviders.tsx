import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { DependenciesContext } from '@/core/application/dependencies';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { dependencies, logger, queryClient } from './composition';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary logger={logger}>
      <DependenciesContext.Provider value={dependencies}>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </DependenciesContext.Provider>
    </ErrorBoundary>
  );
}
