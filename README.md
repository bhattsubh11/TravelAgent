# CoupleTravel AI (UI)

Purpose: the React application for travel research for couples.
Status: the UI uses the middle tier for all data. The middle tier returns mock data now.
Related files: [ARCHITECTURE.md](ARCHITECTURE.md), [ASSETS.md](ASSETS.md).

## Terms

| Term            | Meaning                                                   |
| --------------- | --------------------------------------------------------- |
| **UI**          | This React application.                                   |
| **Middle tier** | The .NET services in the `TravelAgentService` repository. |
| **Gateway**     | The public entry point of the middle tier (port `8080`).  |
| **Job**         | One research request and its state.                       |
| **Mock**        | Synthetic data. It is not real research.                  |

## 1. Run locally

You need Node.js 22.12 or newer, npm, and a running middle tier.

1. Start the middle tier. Run `.\start-middle-tier.ps1` in the `TravelAgentService` folder.
2. Start the UI. Run `.\start-ui.ps1` in this folder.

The script `start-ui.ps1` does these steps:

| Step | Action                                                                   |
| ---- | ------------------------------------------------------------------------ |
| 1    | Check Node.js 22.12 or newer.                                            |
| 2    | Run `npm ci` if `node_modules` is missing.                               |
| 3    | Create `.env` from `.env.example` if `.env` is missing.                  |
| 4    | Stop with an error if port `5173` is busy.                               |
| 5    | Warn if the Gateway does not answer.                                     |
| 6    | Start the dev server in a new window, then open `http://localhost:5173`. |

Use `-NoBrowser` to skip the browser. To stop the UI, close the "CoupleTravel UI" window.

You can also run `npm ci` and `npm run dev`.

Use the `localhost` address, not `127.0.0.1`. The Gateway allows the origin `http://localhost:5173` only.

## 2. Configuration

| Variable            | Use                                            | Default                 |
| ------------------- | ---------------------------------------------- | ----------------------- |
| `VITE_API_BASE_URL` | Gateway address. Vite reads it when it builds. | `http://localhost:8080` |

Do not put secrets in `VITE_` variables. The browser can read them.

## 3. Screens and operations

| Screen            | Route              | Gateway calls                                                      |
| ----------------- | ------------------ | ------------------------------------------------------------------ |
| Search            | `/`                | `GET /api/v1/countries`, `POST /api/v1/research/jobs`              |
| Research progress | `/research/:jobId` | `GET /api/v1/research/jobs/{jobId}` each second, `POST .../cancel` |
| Rankings          | `/rankings/:jobId` | `GET /api/v1/research/jobs/{jobId}`, `GET .../results`             |

The UI keeps no job data in the browser. A job link works while the middle tier keeps the job.

## 4. Behavior

| Topic             | Rule                                                                                                             |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- |
| Request limits    | Budget 1 to 100,000,000. Duration 1 to 90 days. 1 to 20 preferences. The departure date must not be in the past. |
| Retry of a search | The UI sends the same `Idempotency-Key`, so the middle tier keeps one job.                                       |
| Too many requests | The research page shows the next retry time. The delay grows up to 30 seconds.                                   |
| Failed job        | The page shows a message for the error code.                                                                     |
| Mock data         | The rankings page shows a notice when `isMock` is `true`.                                                        |
| Images            | Local pictures by country code. They are illustrative only.                                                      |

## 5. Contract types

The file `src/infrastructure/api/schema.d.ts` comes from the middle-tier `docs/openapi.json`.
Run `npm run api:generate` after each contract change. The command needs this path to the middle tier:
`..\..\TravelAgentService\TravelAgentService`.

## 6. Checks

```sh
npm run typecheck
npm run lint
npm test
npm run format:check
npm run build
```

The production files are in `dist/`. A web server must send unknown paths to `index.html`.

## 7. Limits

- There is no sign-in.
- The research data is mock data.
- The component tests do not replace a visual check in a browser.

## 8. Stack

React 19, strict TypeScript, Vite, Tailwind CSS 4, React Router, TanStack Query, React Hook Form, Zod,
Radix and cmdk components, Lucide icons, Vitest, and React Testing Library.
