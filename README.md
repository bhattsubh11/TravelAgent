# CoupleTravel AI

A React frontend foundation for discovering escapes for two. The original resort photograph anchors a warm ivory, sage, and charcoal design. Discovery, research progress, and destination rankings are independently owned feature modules.

**Phase 1 is a simulation.** There is no backend, scraping, LLM integration, booking flow, or real relevance ranking. All scores, cost estimates, and ranking explanations are fictional fixtures. External tourism links are starting points, not verified evidence.

## Run locally

Requirements: Node.js 22.12+ (Node 24 recommended) and npm.

```powershell
cd C:\ProjectsETF\TravelAgent\TravelAgent
npm ci
npm run dev
```

Open the local URL printed by Vite (normally `http://127.0.0.1:5173`). No environment variables, API keys, or accounts are needed. The app stores mock research jobs in this browser's local storage. Keep a research/results URL to revisit it within seven days, on the same browser and origin. Changing between `localhost` and `127.0.0.1` uses different storage.

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

`npm run test:watch` starts Vitest in watch mode. The production build is written to `dist/`. A static host must rewrite unknown application paths to `index.html` so `/research/:jobId` and `/rankings/:jobId` work on refresh. Vite's development and preview servers already provide this fallback.

## Stack and design system

- React 19 and strict TypeScript, built with Vite.
- Tailwind CSS 4 through its Vite plugin; semantic theme tokens in `src/styles.css`.
- Locally owned shadcn/ui-style source components: Button (Radix Slot / CVA), Skeleton, and the Radix Popover + cmdk searchable combobox. `components.json` configures the shadcn CLI for future additions.
- Lucide React icons; React Router routes.
- TanStack Query for asynchronous state; React Hook Form and Zod for forms and validation.
- Vitest and React Testing Library for model, service, hook, and interaction tests.

The supplied photograph is rendered at its original aspect ratio on the landing page, without cropping or covering the couple. Form controls follow it in a separate panel. Native selects, numeric/date inputs, `details` disclosures, and labeled buttons provide keyboard support. The country picker uses Radix focus handling and cmdk keyboard navigation. Validation is linked with `aria-describedby`; async updates have live status text. Reduced-motion preferences disable transitions and animations. Image failures have an accessible fallback.

## Modular MVVM architecture

The existing features now live under `src/UIModules`. See [ARCHITECTURE.md](ARCHITECTURE.md) for layer responsibilities, dependency direction, public APIs, boundary enforcement, and an Itinerary module example.

```text
src/
  app/
    App.tsx                      # Application entry composition
    AppLayout.tsx                # Existing navigation and footer
    providers/                   # Dependency wiring, error boundary, QueryClient
    router/                      # Route definitions, module registry, router instance
  UIModules/
    Discovery/                   # Views, ViewModels, Models, Components, Services
    Research/                    # Views, ViewModels, Models, Components, Services
    Rankings/                    # Views, ViewModels, Models, Components, Services
  core/
    model/                       # Shared React-free domain contracts and validation
    application/                 # Shared service interfaces and navigation contracts
  infrastructure/
    services/                    # Mock adapter and sample rankings
    storage/                     # Browser job persistence
  shared/
    components/                  # Reusable states, error boundary, image fallback
    ui/                          # Existing UI primitives
    lib/                         # Class names and INR formatting
  test/                          # Test setup, doubles, architecture checks
```

Each module explicitly exports its typed route configuration through `index.ts`. The registry imports only those public entries. Views bind to ViewModels; ViewModels invoke feature `Services` through shared interfaces; infrastructure implements those interfaces and is wired only in `app/providers/composition.ts`. Shared domain types remain in `core/model/travel.ts` rather than being duplicated across modules.

The refactor preserves page markup, styling, imagery, routes, validation, service contracts, and mock behavior. Existing tests remain alongside their modules. ESLint and architecture tests enforce public imports, inward dependencies, exact path casing, and absence of circular source imports.

A scoped npm override keeps the TypeScript ESLint parser on patched minimatch 11; the lockfile pins the complete dependency tree. Revisit this override when upgrading typescript-eslint.

## Mock behavior and persistence

- Five countries, ten typed sample destinations per country. “All destinations” returns ten; choosing a destination returns one. Changing country resets destination to “All destinations.”
- Budget: ₹10,000–₹50,00,000 for two; duration: 2–30 whole days; at least one preference. An optional departure date must be a real date today or later, evaluated in the user's local time zone.
- Research advances through six fixed stages in nine seconds. Progress is derived from an injected clock and the persisted creation time, so page refresh, background tabs, and service reconstruction do not reset it.
- The mock scheduler publishes status every 400 ms through `ResearchUpdates`. The UI knows only the subscription contract. Unsubscribing prevents late delivery; completed/cancelled jobs stop updates.
- Versioned local-storage records are validated before use. Jobs expire after seven days; missing, corrupt, mismatched, unsupported, or expired records become an empty state. Storage-access and quota failures produce recoverable errors. Historical requests are validated separately so a passed departure date does not invalidate a previously valid job.
- Cancellation is persisted. A cancelled job never resumes simply because time passes. Results are unavailable until completion.
- Sample scores and order are fixed, independent of budget and preferences. Preference indicators only intersect selected preferences with preset tags. Costs are fixed **6-day illustrative totals for two**, not live prices and not adjusted for requested duration or dates. This limitation appears in results and details. Filtering only compares sample costs with the submitted budget; sorting never mutates the cached result list.
- Images are illustrative, and country imagery is reused by destination cards. No exact hotel/location representation or image-license clearance is claimed. See `ASSETS.md`.

The mock is browser-local and deliberately has no concurrent multi-tab synchronization or user/account model. Storage records are small and expire logically; clearing site data removes all saved demo jobs.

## Replacing the mock with a backend

Implement `TravelDiscoveryService` in `src/infrastructure/services/` with `startResearch`, `getResearchStatus`, `getRankedResults`, and `cancelResearch`. Validate backend responses at that adapter boundary and map them to the domain contracts.

Implement `ResearchUpdates.subscribe(jobId, onUpdate, onError)`, returning an unsubscribe function. This adapter can use polling, SSE, or WebSockets. Deliver canonical job snapshots, preserve cancellation semantics, and stop the transport on unsubscribe. No transport API leaks into a View or ViewModel.

Replace the instances in `app/providers/composition.ts`:

```ts
export const dependencies: Dependencies = {
  travel: backendDiscoveryAdapter,
  researchUpdates: backendResearchUpdatesAdapter,
  logger: applicationLogger,
};
```

Views and ViewModels remain unchanged. Replace mock disclosure copy and fictional metadata only when real evidence and ranking exist; a backend adapter alone does not make current fixtures verified research. Extend the domain job status contract and its presentation when adding server-side failed states beyond transport errors.

## Adding an independent module

Add a feature under `src/UIModules/Itinerary` with the layers it needs and colocated tests. Export its typed `FeatureModule` route configuration through `index.ts`, then register it in `app/router/moduleRegistry.ts`. Wire new dependencies in application composition when needed. Existing UI modules require no changes.

See the complete [Itinerary example in ARCHITECTURE.md](ARCHITECTURE.md#adding-an-itinerary-module). There is no runtime plugin system or dynamic feature loader.

## Verification

The suite covers field validation, accessible country search/reset, ViewModel submission/navigation, service errors, deterministic stage progression, cancellation, observer cleanup/retry, storage recovery/expiry, mock-interface compatibility, budget boundaries, immutable sorting, evidence details, empty-result recovery, module import boundaries, circular-dependency checks, and actual application route navigation. Clock progression is injected directly, so tests never wait for the nine-second simulation.

Browser smoke-check checklist: verify desktop/tablet/mobile layouts, country search via keyboard, full search → research → results, refresh on both job routes, cancellation, sort/filter/details, missing job routes, and reduced motion. A successful component suite does not replace a browser visual review.

Reference setup documentation: [Tailwind Vite integration](https://tailwindcss.com/docs/installation/using-vite), [shadcn/ui Vite setup](https://ui.shadcn.com/docs/installation/vite), [TanStack Query](https://tanstack.com/query/latest/docs/framework/react/reference/useQuery).
