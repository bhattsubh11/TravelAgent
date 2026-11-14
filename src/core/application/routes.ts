import type { RouteObject } from 'react-router-dom';
export interface FeatureModule {
  id: string;
  routes: RouteObject[];
}
// Application-level navigation contracts prevent features from importing one another.
export const paths = {
  discovery: '/',
  research: (id: string) => `/research/${encodeURIComponent(id)}`,
  rankings: (id: string) => `/rankings/${encodeURIComponent(id)}`,
};
