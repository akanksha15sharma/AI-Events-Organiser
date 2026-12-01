# AI Event Organiser

The TypeScript `event-app` is the main application. Run all commands from this directory:

```text
/home/akanksha1508/Documents/AI Event-Organiser/event-app
```

This is the active TypeScript application in the current workspace. The latest landing/dashboard source was copied here from the prior hyphenated workspace before adding persistent event management. The sibling JavaScript scaffold is preserved. Do not create a root `app/` directory: it would take precedence over `src/app/`.

See [persistent event management and Mermaid diagrams](docs/event-management.md) for the current architecture. Earlier design notes describe the previous in-memory stage and are historical where superseded here.

## Local development

Use Node.js 22 (`.nvmrc` records the version used for validation) and npm 9 or later.

```bash
nvm use
npm ci
npm run dev
```

Open http://localhost:3000. No environment variables, database, authentication, or AI credentials are needed for the current frontend foundation.

```bash
npm run lint          # Next.js, React, accessibility and TypeScript lint rules
npm run typecheck     # Generate Next.js route types, then run strict TypeScript
npm run build         # Production compilation and prerendering
npm run start         # Serve the production build
npm run format:check  # Check formatting
npm run format        # Apply formatting
npm run test          # Domain and browser-storage unit tests
npm run check         # All validation checks
npm run validate:pages # Validate generated routes and local assets after building
```

## Source structure

```text
src/
  app/                       Next.js routes, global CSS and root layout
  components/
    layout/                  Shared application shell
    providers/               Client-side context integrations
    ui/                      Reusable Base UI/shadcn primitives
    theme-toggle.tsx         Visible theme control
  config/site.ts             Shared product name and metadata description
  config/navigation.ts       Shared navigation and route labels
  features/dashboard/        Overview composition and shared panels
  features/workspace/        Typed fixtures and shared in-memory state
  features/{domain}/         Events, calendar, planner and other screens
  hooks/                     Reserved for reusable application hooks
  lib/                       Shared non-UI utilities
public/                      Static files served by URL
```

Imports beginning with `@/` resolve to `src/`. shadcn and Prettier also point to the relocated stylesheet. Global design tokens use system fonts so builds do not fetch Google Fonts.

The application now contains a responsive frontend dashboard with eight routes, in-memory event creation, event filtering, a browsable calendar, tasks, attendee samples, budget summaries, settings and a local planner simulation. Authentication, database persistence, real AI calls, email and payments are not implemented. Events, covers, tasks, attendee confirmations and profile preferences persist in this browser; theme preferences are stored separately. The planner remains a local simulation.

See [dashboard architecture, routes, workflows and interview answers](docs/dashboard-interview.md) for the current implementation. The original foundation architecture notes describe the earlier setup phase.

See [architecture and interview notes](docs/architecture.md) and [dependency verification](docs/dependency-verification.md).

## Landing page and refreshed workspace

The public homepage is now `/`; the preserved dashboard overview is `/dashboard`. Other workspace URLs are unchanged. A route group separates the marketing layout from the workspace shell, while root-level providers preserve demo state across navigation.

The long landing page includes local event photographs, bento features, interactive preview tabs, featured-event filters, categories, editable planning templates, native FAQs, detailed footer information and a downloadable checklist. See [design architecture and implementation notes](docs/design-architecture.md). Three AI-generated event scenes are stored locally as WebP assets and identified as illustrative in the footer.

## Complete management workflows

Attendees, tasks, calendar and budget now support event-scoped management and live record-derived charts. Guest RSVP/check-in updates reconcile registrations; paid ledger entries reconcile event spending. Existing browser data migrates to schema version 2 without losing its previous totals. See [management architecture, workflows and Mermaid diagrams](docs/management-workflows.md).

The active `event-app` Git repository preserves the original scaffold history and targets `git@github.com:akanksha15sharma/AI-Events-Organiser.git`. The delivery workflow in `AGENTS.md` requires checks before committing and remote SHA verification after pushing.

## Event-specific rule-based planner

The planner now generates editable schedules, task suggestions, budget estimates and checklists from an existing event. Save a draft or review and apply selected parts to the shared workspace. Drafts and applied plans persist locally in schema version 3, with migrations from previous versions. See [planner architecture, workflow and interview preparation](docs/planner-workflows.md) for Mermaid diagrams, consistency rules and limitations.
