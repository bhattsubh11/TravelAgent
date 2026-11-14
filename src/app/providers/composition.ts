import { QueryClient, QueryCache, MutationCache } from '@tanstack/react-query';
import type { Dependencies } from '@/core/application/dependencies';
import type { Logger } from '@/core/application/contracts';
import { BrowserJobStore } from '@/infrastructure/storage/browserJobStore';
import { MockTravelDiscoveryService } from '@/infrastructure/services/MockTravelDiscoveryService';
export const logger: Logger = {
  error: (message, error) => {
    console.error(`[CoupleTravel] ${message}`, error);
  },
};
const storage: Pick<Storage, 'getItem' | 'setItem'> = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};
const mock = new MockTravelDiscoveryService(
  new BrowserJobStore(storage),
  { now: Date.now },
  {
    every: (callback, ms) => {
      const timer = window.setInterval(callback, ms);
      return () => window.clearInterval(timer);
    },
  },
);
export const dependencies: Dependencies = { travel: mock, researchUpdates: mock, logger };
export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: (error) => logger.error('Query failed', error) }),
  mutationCache: new MutationCache({ onError: (error) => logger.error('Command failed', error) }),
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 0 } },
});
