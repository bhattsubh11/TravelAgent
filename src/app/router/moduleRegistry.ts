import type { FeatureModule } from '@/core/application/routes';
import { discoveryModule } from '@/UIModules/Discovery';
import { researchModule } from '@/UIModules/Research';
import { rankingsModule } from '@/UIModules/Rankings';
export const modules: readonly FeatureModule[] = [discoveryModule, researchModule, rankingsModule];
export const featureRoutes = modules.flatMap((module) => module.routes);
