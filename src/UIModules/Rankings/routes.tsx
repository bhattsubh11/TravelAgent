import type { FeatureModule } from '@/core/application/routes';
import { RankingsPage } from './Views/RankingsPage';
export const rankingsModule: FeatureModule = {
  id: 'rankings',
  routes: [{ path: 'rankings/:jobId', element: <RankingsPage /> }],
};
