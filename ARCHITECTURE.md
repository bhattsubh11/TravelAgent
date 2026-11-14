# CoupleTravel AI architecture

The application uses a feature-based MVVM structure. This refactor relocates the existing implementation; it does not change the UI, routes, validation, persisted data format, or service contracts.

## Structure

```text
src/
  app/
    App.tsx                      # Provider and router assembly; no DOM wrapper
    AppLayout.tsx                # Existing navigation, page outlet, footer
    providers/
      AppProviders.tsx           # Error boundary, dependencies, QueryClientProvider
      composition.ts             # Concrete adapters and shared QueryClient
    router/
      moduleRegistry.ts          # Central, typed module registration
      routes.tsx                 # Route definitions, layout, error/not-found pages
      router.ts                  # Browser router instance
      routes.test.tsx            # Actual URL and cross-module navigation tests
  UIModules/
    Discovery/
      Views/DiscoveryPage.tsx
      ViewModels/useDiscoveryViewModel.ts
      Models/discovery.ts
      Components/SearchForm.tsx
      Services/startDiscovery.ts
      routes.tsx
      index.ts
    Research/
      Views/ResearchPage.tsx
      ViewModels/useResearchViewModel.ts
      Models/research.ts
      Components/StageList.tsx
      Services/researchUseCases.ts
      routes.tsx
      index.ts
    Rankings/
      Views/RankingsPage.tsx
      ViewModels/useRankingsViewModel.ts
      Models/rankings.ts
      Components/                 # Card, score, explanation, evidence
      Services/loadRankings.ts
      routes.tsx
      index.ts
  core/
    model/                       # Shared travel types, catalog, pure validation
    application/                 # Service interfaces, dependency context, paths
  infrastructure/
    storage/browserJobStore.ts
    services/
      MockTravelDiscoveryService.ts
      sampleRankings.ts
  shared/
    components/                  # ErrorBoundary, states, TravelImage
    ui/                          # Existing Button, Combobox, Skeleton primitives
    lib/utils.ts                 # Class names and INR formatting
  test/                          # Test setup, doubles, architecture enforcement
  main.tsx                       # React root, StrictMode, global stylesheet
  styles.css                     # Existing visual design, unchanged
```

Feature and infrastructure tests remain colocated with their implementation. Only populated folders exist. The existing `core`, `shared/ui`, and `shared/lib` locations are retained deliberately: shared contracts belong outside any individual UI module, and reusable primitives should not be duplicated. There is no empty `api`, `hooks`, or `types` directory.

## MVVM responsibilities

| Layer        | Responsibility                                                                                                                          | Current examples                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `Views`      | Render the existing UI and forward user interactions. No API calls or business calculations.                                            | DiscoveryPage, ResearchPage, RankingsPage                            |
| `ViewModels` | Own form/presentation state, asynchronous commands, loading/error states, and navigation. Invoke use cases through injected interfaces. | useDiscoveryViewModel, useResearchViewModel, useRankingsViewModel    |
| `Models`     | Feature-specific types, defaults, and pure rules. No React or UI-library dependencies.                                                  | Discovery defaults, research progress, ranking sort/filter functions |
| `Components` | Feature-specific rendering pieces, composed by Views.                                                                                   | SearchForm, StageList, DestinationCard                               |
| `Services`   | Feature application use cases; coordinate shared contracts without creating adapters.                                                   | startDiscovery, observeResearch, loadRankings                        |

`Services` is the new name/location of the former feature `application` directories. It does not contain duplicate HTTP clients or storage implementations. Shared interfaces remain in `core/application/contracts.ts`; feature-specific interfaces can live in a module's `Services` when actually needed.

Temporary purely visual state, such as menu/popover visibility and image fallbacks, stays in its existing rendering component. Form orchestration, research subscriptions, cancellation, filtering, and navigation already lived in ViewModels and were preserved. No extra abstractions were introduced to move code that already had a clear owner.

## Dependency direction

```text
main → app/App → app/providers + app/router
                                  ↓
                         UIModules/<Module>/index.ts

View → ViewModel → Services → core application interfaces → core models
  ↓         ↓
Components  dependency context (interfaces only)
  ↓
shared UI

infrastructure implementations → core application interfaces / core models
app/providers/composition.ts → infrastructure implementations
```

Only application composition wires concrete infrastructure into the React tree. ViewModels consume the `Dependencies` context containing `TravelDiscoveryService`, `ResearchUpdates`, and `Logger`. They never construct `MockTravelDiscoveryService`, browser storage, or an HTTP client.

React Hook Form owns form state; TanStack Query owns asynchronous snapshots. The mock store remains the durable job source. Presentation filters derive visible rankings from query results. All of these ownership boundaries remain unchanged.

## Public module interfaces and routing

The current application consumes exactly one public export from each module:

```ts
import { discoveryModule } from '@/UIModules/Discovery';
import { researchModule } from '@/UIModules/Research';
import { rankingsModule } from '@/UIModules/Rankings';
```

Each exported value implements the existing `FeatureModule` interface: `{ id: string; routes: RouteObject[] }`. Each `index.ts` explicitly re-exports its route module and keeps Views, ViewModels, Models, Components, and Services private. Page exports are not added because no external consumer needs them. Add a public export only for a concrete consumer; do not export every internal implementation.

`app/router/moduleRegistry.ts` collects these configurations. `app/router/routes.tsx` composes them with the existing layout, route-error element, and wildcard not-found page. Separating route definitions from the browser-router instance allows the exact same routes to be tested with a memory router.

The URLs remain:

| URL                | Owner                      |
| ------------------ | -------------------------- |
| `/`                | Discovery                  |
| `/research/:jobId` | Research                   |
| `/rankings/:jobId` | Rankings                   |
| `*`                | Application not-found page |

Feature navigation uses `core/application/routes.ts` instead of importing another feature. Existing modules have no cross-module dependencies. Any future cross-module import must use the target module's `index.ts`, with explicit contracts and no cycles.

ESLint blocks deep `@/UIModules/...` imports and infrastructure/composition imports from production feature, shared, and core code. The architecture test also resolves relative paths, checks exact casing for Linux compatibility, rejects unresolved imports and outward dependencies, enforces model/UI separation, and detects circular source dependencies. Tests may instantiate infrastructure to verify adapter behavior; this does not relax production boundaries.

## Shared components

- `shared/ui` owns the existing reusable UI primitives and their accessibility behavior.
- `shared/components` owns reusable app states, the rendering error boundary, and the image fallback.
- `shared/lib` owns the existing formatting and class-name helpers.
- Feature-specific presentation stays under that module's `Components` directory.
- Shared domain types are defined once under `core/model`; shared service ports live under `core/application`.

The global CSS, typography, responsive rules, hero image, other assets, shadcn configuration, and dependencies were not changed by this refactor.

## Adding an Itinerary module

Create only the layers the new feature actually needs under `src/UIModules/Itinerary`. For a complete feature, these are `Views`, `ViewModels`, `Models`, `Components`, and `Services`, plus colocated tests.

```tsx
// src/UIModules/Itinerary/routes.tsx
import type { FeatureModule } from '@/core/application/routes';
import { ItineraryPage } from './Views/ItineraryPage';

export const itineraryModule: FeatureModule = {
  id: 'itinerary',
  routes: [{ path: 'itinerary/:jobId', element: <ItineraryPage /> }],
};

// src/UIModules/Itinerary/index.ts
export { itineraryModule } from './routes';
```

Register it at the application composition point:

```ts
// src/app/router/moduleRegistry.ts
import { itineraryModule } from '@/UIModules/Itinerary';

export const modules: readonly FeatureModule[] = [
  discoveryModule,
  researchModule,
  rankingsModule,
  itineraryModule,
];
```

The registry automatically incorporates the new route. Wire any new service dependencies in application composition and add shell navigation when needed. Discovery, Research, and Rankings need no edits. The example is documentation only; this refactor does not implement an Itinerary feature.

## Future backend integration

Implement the existing `TravelDiscoveryService` interface in `infrastructure/services`. It defines starting research, getting status, retrieving ranked results, and cancelling. Put actual storage adapters under `infrastructure/storage`; create `infrastructure/api` only when there is an HTTP client to place there.

Implement `ResearchUpdates.subscribe` using polling, SSE, or WebSockets and return an unsubscribe function. Translate transport responses into the existing domain contracts at the infrastructure boundary. Update `app/providers/composition.ts` to inject these adapters. Service selection and transport changes do not require modifying Views or ViewModels.

Keep the distinction between service integration and product content: existing UI copy intentionally describes a simulation. A future real-data release must update that disclosure and evidence metadata truthfully; this structural refactor preserves them. Other existing limits also remain: browser-local mock storage, no multi-tab synchronization, and no real price or ranking engine.

## Validation

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

Existing module/service tests move with their code. Application route tests verify discovery, the research-to-results transition, direct results URLs, missing jobs on both job routes, and not-found routing. They use controlled service doubles rather than waiting for mock timers. The architecture test verifies module boundaries and source import resolution.

No browser visual review is claimed by these tests. For this structural change, source comparison checks additionally verify that feature code changes are limited to import paths and that CSS, image assets, service contracts, and UI markup are preserved.
