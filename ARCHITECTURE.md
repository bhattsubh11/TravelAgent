# CoupleTravel AI UI architecture

Purpose: the structure and the rules of the UI code.
Status: current.
Related files: [README.md](README.md).

## Terms

| Term        | Meaning                                                 |
| ----------- | ------------------------------------------------------- |
| **Module**  | One feature folder under `src/UIModules`.               |
| **Port**    | An interface in `src/core/application`.                 |
| **Adapter** | A class in `src/infrastructure` that implements a port. |

## 1. Structure

```text
src/
  app/              Provider and router setup. providers/composition.ts wires the adapters.
  UIModules/
    Discovery/      Views, ViewModels, Models, Components, Services
    Research/       Views, ViewModels, Models, Components, Services
    Rankings/       Views, ViewModels, Models, Components, Services
  core/
    model/          Shared types, country catalog, validation. No React.
    application/    Ports, errors, dependency context, route paths.
  infrastructure/
    api/            HTTP client, ApiError, generated contract types.
    services/       HttpTravelDiscoveryService, HttpResearchUpdates.
  shared/           Reusable components and helpers.
  test/             Test setup, doubles, architecture checks.
```

## 2. Layers (MVVM)

| Layer        | Task                                                      |
| ------------ | --------------------------------------------------------- |
| `Views`      | Show the screen and send user actions. No API calls.      |
| `ViewModels` | Keep form and screen state, run operations, and navigate. |
| `Models`     | Pure rules and types. No React.                           |
| `Components` | Rendering parts of one module.                            |
| `Services`   | Use cases that call the ports.                            |

## 3. Dependency direction

```text
View -> ViewModel -> Services -> core ports -> core model
infrastructure adapters -> core ports and core model
app/providers/composition.ts -> infrastructure adapters
```

| Rule                                                                       | Check                                      |
| -------------------------------------------------------------------------- | ------------------------------------------ |
| `UIModules`, `core`, and `shared` do not import `infrastructure` or `app`. | ESLint and `src/test/architecture.test.ts` |
| A module does not deep-import another module.                              | ESLint and architecture test               |
| Import paths match file name case. No circular imports.                    | Architecture test                          |

The architecture test does not resolve a `.d.ts` file without its extension.
Import `../api/schema.d.ts` with the extension.

## 4. Ports and adapters

| Port                                                                                                                   | Adapter                                               |
| ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `TravelDiscoveryService` (`listCountries`, `startResearch`, `getResearchStatus`, `getRankedResults`, `cancelResearch`) | `HttpTravelDiscoveryService`                          |
| `ResearchUpdates.subscribe`                                                                                            | `HttpResearchUpdates` (1 second polling with backoff) |
| `Logger`                                                                                                               | Console logger in `composition.ts`                    |

Adapters change server bodies into the types in `core/model`.
A failed call becomes a `ServiceError` (`status`, `code`, `fieldErrors`). The UI reads this type only.

To replace the polling with SSE or WebSockets, write a new `ResearchUpdates` adapter.
Change `composition.ts`. Do not change Views or ViewModels.

## 5. Routes

| URL                | Module         |
| ------------------ | -------------- |
| `/`                | Discovery      |
| `/research/:jobId` | Research       |
| `/rankings/:jobId` | Rankings       |
| `*`                | Not-found page |

Each module exports one `FeatureModule` (`{ id, routes }`) from its `index.ts`.
Register a module in `app/router/moduleRegistry.ts`.

## 6. Add a module

1. Create `src/UIModules/<Name>` with the layers that you need.
2. Export the route configuration from `index.ts`.
3. Add it to `app/router/moduleRegistry.ts`.
4. Wire new adapters in `app/providers/composition.ts`.
