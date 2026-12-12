import { QueryClient, QueryCache, MutationCache } from '@tanstack/react-query';
import type { Dependencies } from '@/core/application/dependencies';
import type { Logger } from '@/core/application/contracts';
import { createHttpClient } from '@/infrastructure/api/httpClient';
import { HttpTravelDiscoveryService } from '@/infrastructure/services/HttpTravelDiscoveryService';
import { HttpResearchUpdates } from '@/infrastructure/services/HttpResearchUpdates';
/** The only HTTP entry point to the Gateway. */
const apiClient = createHttpClient({ baseUrl: import.meta.env.VITE_API_BASE_URL });
export const logger: Logger = {
  error: (message, error) => {
    console.error(`[CoupleTravel] ${message}`, error);
  },
};
const travel = new HttpTravelDiscoveryService(apiClient);
export const dependencies: Dependencies = {
  travel,
  researchUpdates: new HttpResearchUpdates(travel),
  logger,
};
export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: (error) => logger.error('Query failed', error) }),
  mutationCache: new MutationCache({ onError: (error) => logger.error('Command failed', error) }),
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 0 } },
});
