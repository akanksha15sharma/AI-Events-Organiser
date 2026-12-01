> Updated routing: the public landing page is `/`; the overview is `/dashboard`. See [the design architecture](design-architecture.md) for the current root/provider and route-group composition.

# Dashboard architecture and interview preparation

## What was built

A responsive, frontend-only AI Event Organiser workspace with eight workspace routes: Overview, Events, Calendar, AI Planner, Attendees, Tasks, Budget and Settings. It uses the existing Next.js App Router, React, strict TypeScript, Tailwind CSS, Lucide icons and next-themes. No new dependencies, API routes, authentication, database, model calls, email delivery or payments were introduced.

The visual system combines a dark sidebar, violet accents, semantic status colours, bordered cards, compact event artwork and light/dark workspace surfaces. The desktop sidebar becomes a native modal navigation drawer on smaller screens. Cards and columns reflow, wide attendee tables scroll within their panel, and the calendar keeps its detailed agenda accessible on small screens.

## Component architecture

```text
RootLayout (server)
└── ThemeProvider (client)
    └── WorkspaceProvider (client, in-memory demo state)
        └── DashboardShell (client, shared layout)
            ├── SidebarContent (desktop and mobile drawer)
            ├── Topbar (search, theme, help, notifications, profile)
            ├── Route content (children)
            └── CreateEventDialog (shared across routes)
```

- `src/app/` owns URL routing, page composition and route metadata. Each route imports its screen rather than implementing the entire UI inside `page.tsx`.
- `src/components/layout/` owns the persistent application shell and shared page heading.
- `src/config/navigation.ts` is the central navigation definition. The shell uses `usePathname()` to identify the active route and sets `aria-current="page"`.
- `src/features/dashboard/` composes the overview from derived statistics, a planner banner, event list, checklist, calendar and quick actions. `Panel` provides reusable card framing.
- `src/features/events/` owns event search/filtering, event rows, the detail dialog and the create-event form. `EventList` is reused on Overview and Events.
- `src/features/calendar/` contains one interactive calendar component. The overview uses the compact presentation; the Calendar route uses its expanded presentation.
- `src/features/tasks/` contains a shared checkbox list used by both Overview and Tasks.
- `src/features/planner/`, `attendees/`, `budget/` and `settings/` own their respective screens.
- `src/features/workspace/types.ts` defines typed entities; `demo-data.ts` isolates sample fixtures and formatting helpers; `workspace-provider.tsx` owns shared state and update functions.

This keeps layout concerns, feature-specific UI and shared state separate without introducing a global state library for a small demo. As the application grows, the context could be split by domain to reduce unrelated rerenders.

## Routing

| URL           | Screen     | Main interaction                                                          |
| ------------- | ---------- | ------------------------------------------------------------------------- |
| `/`           | Overview   | Derived metrics, event details, tasks, calendar preview, create event     |
| `/events`     | Events     | Text search, status/category filters, details and create draft            |
| `/calendar`   | Calendar   | Previous/next month, select day, inspect the daily agenda                 |
| `/ai-planner` | AI Planner | Generate a local template from form inputs, clear it, open event creation |
| `/attendees`  | Attendees  | Search/filter six sample profiles and mark pending profiles confirmed     |
| `/tasks`      | Tasks      | Toggle task completion and update progress                                |
| `/budget`     | Budget     | Read calculated totals and category spending bars                         |
| `/settings`   | Settings   | Save in-memory profile/preferences and choose a theme                     |

Next.js `Link` performs client-side navigation. The provider is mounted in the root layout, so navigating between routes keeps workspace state alive. Directly loading a route or refreshing initializes the demo again. Route files export metadata, and their titles inherit the root title template.

There is no backend business logic. Server Components and build-time prerendering are framework rendering mechanisms; the interactive application data is entirely local to React.

## Data and interaction workflow

### Create an event

1. A dashboard, calendar, events or planner action sets `createOpen` in context.
2. The shared native `<dialog>` opens. Native dialogs provide focus containment, Escape support and focus restoration.
3. Required fields, date/time inputs, number bounds and whitespace checks validate the form.
4. Submission adds a typed draft event with a browser-generated ID and zero registered attendees.
5. Context updates the event list, event count and calendar wherever they are displayed.
6. The dialog resets and closes. No network request is made.

### Search and event details

The navbar search writes the shared query; submitting it navigates to Events. The Events screen combines that query with its status and category filters. Selecting an event name opens a read-only details dialog. An empty state explains when no records match.

### Calendar

The preview initially opens December 2026 to show the fixed demo dataset. Changing months uses UTC calendar arithmetic; selecting a date filters events by the ISO date string and renders that day's agenda. UTC formatting avoids server/client date shifts, while displayed event times are labelled IST. Dates are demo fixtures, not a live current-month feed. The demo reference date is 30 November 2026, displayed in the footer; the overview filters upcoming events against that fixed reference so past drafts do not inflate the upcoming count.

### Tasks and overview metrics

Checkboxes update task state through a functional setter. Completed counts and progress percentages are derived, so the Tasks screen, sidebar badge and overview stay consistent. Event registration counts and budget totals are also derived rather than duplicated in separate component state. Budget amounts are integer INR values formatted with `Intl.NumberFormat`.

The attendee directory intentionally contains six sample people, while event registration totals represent a larger demo audience. Directory confirmation changes only that sample profile; this distinction is labelled in the screen.

### Planner simulation

The form captures a name, event brief, category, guest count and budget. A synchronous local template produces a sample agenda, category-specific activity, budget allocation and checklist. The user's brief is displayed as React text, not interpreted as HTML. The screen explicitly identifies this as a simulation: no AI model is called, and it should not be described as an implemented AI integration in an interview. Opening event creation does not automatically import the generated plan.

### Themes and settings

`next-themes` applies the root light/dark class, with semantic CSS variables driving surfaces and text. The theme toggle uses CSS for its icons, avoiding server/client markup differences. Settings supports Light, Dark and System. Theme preferences persist through next-themes in this browser; profile edits, reminders, tasks and events remain in memory and reset on reload. The reminders checkbox is a demo preference, not a notification service.

## Accessibility and responsive decisions

Semantic navigation and landmarks, a skip link, labelled controls, native modal dialogs, visible focus outlines, text labels alongside status colours, native checkbox inputs and reduced-motion styling are included. Native browser validation helps with form errors. This is not a claim of a completed accessibility audit; keyboard, screen-reader, contrast and responsive browser testing remain important before release.

The sidebar switches to a drawer below 760px; overview cards collapse from four columns to two; the main overview splits into event/checklist and calendar/actions columns on large screens, then stacks. The expanded calendar hides long event labels on narrow phones while preserving event markers and the selected-day agenda.

## Interview questions and suggested answers

**How would you introduce this implementation?**

“I built a responsive event-planning dashboard with Next.js, React and TypeScript. It has a shared application shell, eight file-based routes, reusable event/calendar/task components, and shared demo state. It supports event creation, filtering, task completion and theme switching entirely in the frontend.”

**Why use Context rather than Redux?**

“The demo has a small amount of shared state and simple synchronous updates. Context keeps it understandable without an extra dependency. With more features I would split contexts; when a backend is added, I would handle server caching and request state separately.”

**Why keep the provider above the routes?**

“Placing it in the persistent layout preserves state across client navigation. A draft created in Events immediately appears in the Overview and Calendar, without copying the same state into each screen.”

**What is derived state?**

“The event count is `events.length`, task completion is calculated from task flags, and budget remaining is allocated minus spent. Calculating those values from their source data avoids stale duplicated counters.”

**How are routing and components separated?**

“Next.js route files decide what screen appears at a URL and define metadata. Feature components implement the screen, while shared components handle layout and reusable UI. That makes the route files easy to scan.”

**What does frontend-only mean here?**

“No application data is fetched from or persisted to a server. Data starts in typed demo fixtures and changes in React state. Next.js prerenders the initial UI, then browser components hydrate and handle interactions. AI, mail, auth and payments are not connected.”

**What would you change for production?**

“I would define the event domain and access rules, add validated server operations and a database, connect authentication, then replace fixture reads with server data. I would add integration tests for authorization and persistence, browser tests for the main workflows, and server-side AI calls with output validation, quotas and review before applying suggestions.”

## Verification

The lint, strict TypeScript and production-build checks validate source and generated routes. Browser preview was attempted with `next start` on loopback, but this execution environment rejected listening on a port with `EPERM`. Consequently, responsive layouts and interactions have not received a live browser audit here. Run `npm run dev` locally to review all routes at desktop and mobile sizes, keyboard navigation, event creation, task completion and theme changes.
