import type { RouteObject } from 'react-router-dom';
import { AppLayout } from '../AppLayout';
import { featureRoutes } from './moduleRegistry';
import { EmptyState } from '@/shared/components/States';
export const appRoutes: RouteObject[] = [
  {
    element: <AppLayout />,
    errorElement: (
      <EmptyState
        title="We hit a little detour."
        description="This page could not be opened. Return to discovery and try again."
      />
    ),
    children: [
      ...featureRoutes,
      {
        path: '*',
        element: (
          <EmptyState
            title="A beautiful place. A missing page."
            description="This path doesn’t lead to an escape yet. Let’s start somewhere new."
          />
        ),
      },
    ],
  },
];
