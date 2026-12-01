# AI Event Organiser

A frontend-only event planning workspace built with Next.js App Router, React, TypeScript and Tailwind CSS. It includes a public landing page, event dashboard and management routes for events, attendees, tasks, calendar, budget, settings and the rule-based AI Planner. Workspace records persist in this browser using versioned local storage. The planner uses transparent local rules; there is no backend, account system, database or model API.

## Run locally

Use Node.js 22 and npm 9 or later.

```bash
nvm use
npm ci
npm run dev
```

Open http://localhost:3000. No environment variables are required.

```bash
npm run check          # lint, tests, typecheck, production build and page/format checks
npm run test           # domain and browser-storage tests
npm run build          # production build
npm run start          # serve the production build
npm run format         # format source files
```

## Application structure

```text
src/
├── app/                         App Router routes, layouts and global styles
├── components/                  Shared layout, media, providers and UI primitives
├── config/                      Site metadata, navigation and event imagery
├── features/                    Business capabilities grouped by domain
│   ├── landing/                  Public marketing page and sections
│   ├── dashboard/                Workspace overview and panels
│   ├── events/                   Event list, forms, details and cover handling
│   ├── planner/                  Rule generator, editor, schema and applied view
│   ├── attendees/                Guest and RSVP management
│   ├── tasks/                    Task workflows
│   ├── calendar/                 Calendar and agenda
│   ├── budget/                   Expense ledger and summaries
│   ├── settings/                 Workspace preferences
│   ├── management/               Shared record dialogs and management UI
│   └── workspace/                Domain types, commands, state and persistence
├── lib/                          Shared small utilities
└── styles/                       Feature-specific stylesheets
public/                           Local images and downloadable assets
scripts/                          TypeScript test loader and page validation
 tests/                            Domain and persistence regression tests
docs/
├── management-workflows.md       Shared record lifecycle and data flow
└── planner-workflows.md          Planner rules, application flow and interview notes
```

`@/` imports resolve to `src/`. Routes under `src/app` compose feature screens; feature folders own domain UI and logic. Shared workspace commands validate changes and publish them through the workspace provider to browser storage. Dashboard, event detail, calendar, task and budget views read the same records.

## Documentation

[Management workflow](docs/management-workflows.md) explains persistent records and includes data-flow diagrams. [Planner workflow](docs/planner-workflows.md) documents rule-based generation, editing, application and limitations. These guides describe the current architecture and are useful for placement interviews.

## Project history

The active TypeScript app is `event-app`. The sibling JavaScript scaffold remains preserved. Git history is retained and the configured remote is `git@github.com:akanksha15sharma/AI-Events-Organiser.git`.
