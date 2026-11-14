import type { FeatureModule } from '@/core/application/routes';
import { ResearchPage } from './Views/ResearchPage';
export const researchModule: FeatureModule = {
  id: 'research',
  routes: [{ path: 'research/:jobId', element: <ResearchPage /> }],
};
