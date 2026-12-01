# Landing page and dashboard design architecture

## Experience and visual direction

The homepage is now a long editorial landing page. Its sequence is intentional: introduce the purpose, explain the planning tools, let people try the interface, explore example events and categories, explain the workflow, offer templates, answer questions and provide a clear next step. Each section has a distinct purpose rather than repeating the same pitch.

The design extends the existing violet identity with warm coral, muted sage and deep indigo. Large sans-serif headlines are paired with italic system-serif phrases. Rounded photography frames, fine borders, soft gradients and sparse grid/dot patterns provide depth. The original product name and workspace capabilities are preserved. No customer logos, invented testimonials, sales figures or claims of a working AI model are included.

Three editorial-style event photographs were generated for this project: a modern conference, a candlelit garden celebration and a creative workshop. They are illustrative scenes, not documentation of the sample venues or attendees. The images were inspected and encoded as local WebP assets at 1672 × 941, approximately 243 KB, 316 KB and 267 KB respectively. No external image host is needed at runtime.

## Routing and layout composition

```text
src/app/layout.tsx
  ThemeProvider
    WorkspaceProvider
      route children
      CreateEventDialog
      WorkspaceNotice

src/app/page.tsx                  / — public landing page
  LandingPage
    LandingHeader
    main + ScrollReveal
      Hero, bento features, interactive preview
      Event discovery, category explorer
      Workflow story, templates, philosophy, FAQs, CTA
    LandingFooter

src/app/(workspace)/layout.tsx    route group; no URL segment
  DashboardShell
    Sidebar, navbar, main route content

src/app/(workspace)/dashboard/    /dashboard — preserved overview
src/app/(workspace)/events/       /events
src/app/(workspace)/calendar/     /calendar
src/app/(workspace)/ai-planner/   /ai-planner
src/app/(workspace)/attendees/    /attendees
src/app/(workspace)/tasks/        /tasks
src/app/(workspace)/budget/       /budget
src/app/(workspace)/settings/     /settings
```

The overview moved from `/` to `/dashboard` so the public homepage can have a different layout. Other workspace URLs remain unchanged. The `(workspace)` group applies the dashboard shell without adding a visible URL prefix. Navigation now points to `/dashboard`, and the sidebar links back to the landing page.

The shared provider remains in the root layout, above both experiences. Client-side navigation between the landing page and workspace therefore keeps demo events, tasks, profile values and filters in memory. A full reload still resets the demo. Theme preference persistence remains managed by next-themes.

The create-event dialog was lifted out of `DashboardShell` into the root provider tree. It can now be opened by a landing-page template, the interactive preview or any existing workspace action. It remains one dialog with one form implementation.

## Components and responsibilities

| Location                                                  | Responsibility                                                            |
| --------------------------------------------------------- | ------------------------------------------------------------------------- |
| `features/landing/landing-page.tsx`                       | Server-rendered narrative composition and static sections                 |
| `features/landing/components/landing-header.tsx`          | Responsive site navigation and native mobile dialog                       |
| `features/landing/components/feature-preview.tsx`         | Accessible tabs for real shared overview/task/budget state                |
| `features/landing/components/discovery.tsx`               | Local featured-event filtering and category-to-workspace navigation       |
| `features/landing/components/templates.tsx`               | Template cards and editable draft prefilling                              |
| `features/landing/components/scroll-reveal.tsx`           | Progressive scroll animation with IntersectionObserver                    |
| `features/landing/components/landing-footer.tsx`          | Route/resource links and honest privacy/demo/image-credit dialogs         |
| `features/landing/landing-data.ts`                        | Typed template definitions and FAQ content                                |
| `components/media/event-photo.tsx`                        | Shared Next Image wrapper, sizing, alt text and error fallback            |
| `config/event-images.ts`                                  | Local photo references and category-to-image mapping                      |
| `features/dashboard/components/dashboard-inspiration.tsx` | Photo-led planning banner and inspiration cards                           |
| `features/workspace/workspace-provider.tsx`               | Shared workspace state, template defaults, filters and success notice     |
| `styles/landing.css`                                      | Marketing layout, component styles, theme tokens and responsive behaviour |
| `styles/workspace-polish.css`                             | Scoped dashboard image, gradient and interaction refinements              |

Static content stays in Server Components where possible. Interactive previews, filtering, dialogs and theme/state consumers are Client Components. Passing server-rendered route children through the root providers does not require turning every route into a Client Component.

Shared photography configuration is outside the landing feature so workspace components do not depend on marketing implementation details.

## Functional action flows

### Templates

1. Choose “Use this template”.
2. `openCreateEvent(defaults)` supplies the event name, category, capacity, time and placeholder venue.
3. The existing dialog opens with these editable defaults; the date is deliberately left for the user.
4. Native validation and existing whitespace checks apply.
5. Submission creates an in-memory draft and shows a dismissible confirmation with a link to Events.
6. Closing the dialog clears template defaults so ordinary creation starts cleanly next time.

### Featured events and categories

Featured cards derive from the shared event list. The category pills filter those cards locally. “Explore event” sets the workspace category and title search, then navigates to `/events`. Category tiles set the corresponding shared category and clear the previous search. “Explore all events” applies the visible category and clears the title query.

The Events screen now reads its category filter from shared context. Its original status filter, search, detail dialogs and creation workflow are retained.

### Interactive feature preview

The preview's Overview, Tasks and Budget tabs use real demo state. Checkboxes call the same `toggleTask` function used by the dashboard and task route. The preview's create button opens the shared event dialog. Budget summaries derive from the same fixture data as the Budget screen. Arrow keys move between tabs; roles and selected states identify the current tab and panel.

### Footer, FAQs and navigation

FAQs use native `details` and `summary`, which work without custom JavaScript. The mobile navigation and informational dialogs use native modal dialogs. Footer links lead to real routes or section anchors. The starter checklist is a bundled text-file download. Privacy, About and Image credits open meaningful local information; no unconnected newsletter, fake social account or placeholder submission is offered.

## Motion and progressive enhancement

- The page initially renders fully visible content. JavaScript is not required to reveal the narrative or read FAQs.
- On mount, IntersectionObserver marks only below-viewport elements as pending, then reveals them once. There are no continuous scroll handlers.
- Reveal animations use opacity and transforms, while hover effects use small lifts, border/shadow transitions and restrained photo zooms.
- Sticky translucent navigation and section scroll offsets keep anchor navigation readable.
- `prefers-reduced-motion` disables reveal hiding, animated transitions and smooth scrolling.

Animations enhance the experience; they are not required to access content or complete an action.

## Themes, media and responsiveness

Marketing uses its own semantic colour variables for ink, muted text, background, surfaces, borders, accent and coral. Both `:root` and `.dark` provide values. Dashboard polish reuses the existing workspace tokens and scopes selectors under `.dashboard-app`, preserving the existing forms, calendar, settings and task states.

CSS Grid provides the split hero, asymmetric bento layout, three-column event/template collections and multi-column footer. Breakpoints simplify these layouts into stacked sections and two-column category tiles. The expanded workspace calendar and existing mobile sidebar remain intact.

`EventPhoto` supplies `fill`, meaningful alt text and responsive `sizes`. The main hero photo is preloaded; other images use default lazy loading. The pre-encoded WebP files use `unoptimized` to avoid adding an image-optimization endpoint to this frontend-only demo. Container dimensions reserve space before loading. On an image error, a local semantic fallback preserves the layout.

## Preserved frontend-only scope

There are no new dependencies, API handlers, server mutations, database calls, real AI requests, account requirements, ticket sales, emails or payments. The AI Planner remains a labelled local simulation. A saved draft is a React state update, not server persistence. All event imagery and downloadable content are bundled locally.

## Validation

Run:

```bash
npm run check          # lint, route generation + strict typecheck, production build
npm run format:check   # formatting
npm run validate:pages # generated routes, landmarks, links, FAQs and asset checks
```

The generated-page checks specifically guard the new landing/workspace separation, all workspace navigation destinations, the preserved overview at `/dashboard`, six native FAQs, preview tab markup, section anchor targets, the checklist download and local WebP integrity/size. They are structural smoke checks, not browser interaction tests.

The execution environment previously rejected preview servers with `listen EPERM`; browser visual and interaction verification must be reported separately from build/HTML checks. Review desktop/mobile, both themes, template creation, category transitions, tab keyboard controls and reduced-motion behaviour in a browser when a preview is available.

## Interview explanation

“I separated discovery and planning into two experiences: an editorial landing page and an operational dashboard. Next.js route groups let them use different layouts without changing the existing workspace URLs. A root Context provider keeps the same in-memory event and task state alive across both experiences. Marketing actions are connected to real frontend workflows: templates prefill the shared event form, category cards filter Events, and preview checkboxes update the dashboard. Semantic theme tokens, reusable local photography and responsive Grid layouts keep the design consistent. Motion uses progressive enhancement and reduced-motion preferences rather than making content depend on animation.”
