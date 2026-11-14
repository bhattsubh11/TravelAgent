import { createContext, useContext } from 'react';
import type { Logger, ResearchUpdates, TravelDiscoveryService } from './contracts';
export interface Dependencies {
  travel: TravelDiscoveryService;
  researchUpdates: ResearchUpdates;
  logger: Logger;
}
export const DependenciesContext = createContext<Dependencies | null>(null);
export function useDependencies(): Dependencies {
  const context = useContext(DependenciesContext);
  if (!context) throw new Error('Application dependencies are missing.');
  return context;
}
