import type { FeatureModule } from '@/core/application/routes';
import { DiscoveryPage } from './Views/DiscoveryPage';
export const discoveryModule: FeatureModule = {
  id: 'discovery',
  routes: [{ index: true, element: <DiscoveryPage /> }],
};
