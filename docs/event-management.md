> Superseded where noted: the current management layer uses schema version 2, an expense ledger and RSVP-derived totals. See [management workflows](management-workflows.md) for migration, CRUD and current data-flow rules.

# Persistent frontend event management

## Where to run the application

The current active project is `event-app/` inside `/home/akanksha1508/Documents/AI Event-Organiser`. The latest landing/dashboard source was brought here from the former hyphenated workspace before this work. The sibling JavaScript `event-organiser/` remains unchanged. The original TypeScript starter source was backed up to `/tmp/ai-event-starter-20261201.tar.gz`; the former hyphenated project was not modified.

Run commands from `event-app/`.

## What is implemented

- Create and edit share one validated form with event name, description, category, status, date, start/end time, location, capacity, registration summary, allocated budget, spending and custom cover.
- Event rows link to `/events/[eventId]`. Detail pages show the full description, image, timing, venue, registration and budget summaries, linked tasks/profiles and edit/duplicate/delete actions.
- Delete requires confirmation and removes only the selected event plus tasks and sample profiles linked by `eventId`. Unrelated events and records remain.
- Duplicate creates a distinct draft with a new ID, retains the planning fields and cover, resets registrations and spending, and does not copy linked guest/task records.
- Search checks names, venues, descriptions and categories. Category, status and inclusive date filters combine. Sorting supports earliest/latest date, name, registrations and recent updates. Filtering/sorting never mutates stored arrays.
- Empty states distinguish an empty workspace, no filter matches, no upcoming events, an empty calendar day and an unavailable detail link.
- Budget summaries and dashboard statistics use the current event records. Cancelled events are excluded from registration and budget aggregates; cancelled/completed events are excluded from upcoming events. Tasks completed comes from linked task records.
- Calendar month/day defaults to the browser's current date in Asia/Kolkata. Its selected-day agenda links to event details and offers event creation with that date prefilled. Event times are interpreted as IST, including the optional same-day end time.
- Events, covers, tasks, attendee confirmations and profile preferences survive refreshes in this browser. Theme preference remains separately managed by next-themes.

## Component and module boundaries

```text
RootLayout
  ThemeProvider
    WorkspaceProvider (React facade over subscribed browser store)
      Landing page or DashboardShell
        EventsScreen → EventList → EventActions
        EventDetailsScreen → EventActions
        Dashboard / Calendar / Budget / Tasks / Settings
      CreateEventDialog → EventForm
      EventDeleteDialog
      WorkspaceNotice
      PersistenceStatus
```

`workspace-model.ts` contains pure event commands, validation, selectors, aggregates and IST clock formatting. It does not depend on React or the DOM. `persistence.ts` validates versioned snapshots and provides storage-adapter functions. `workspace-store.ts` owns hydration, subscriptions, persistence errors and cross-tab events. `workspace-provider.tsx` exposes the store through Context and holds temporary UI state such as filters and open dialogs.

The detail route is a generic Next.js route shell. Its Client Component looks up the URL ID in the hydrated browser store. It never queries a server database. Arbitrary new IDs work without generating a page for each record at build time. Reloading a valid link in the same browser loads its saved record; opening it in another browser/device can show a meaningful unavailable state. The route has generic metadata with indexing disabled because record contents exist only in the browser.

## Workflow

```mermaid
flowchart TD
    A["Events, detail page, template or calendar"] --> B{"Action"}
    B -->|Create or edit| C["Shared event form"]
    C --> D["Validate fields and prepare local cover"]
    D --> E["Check latest stored event revision"]
    B -->|Duplicate| F["New ID and fresh draft; zero registrations/spending"]
    B -->|Delete| G["Confirm event and linked-record removal"]
    E --> H["Apply pure workspace command"]
    F --> H
    G --> H
    H --> I["Validate and serialize versioned snapshot"]
    I --> J{"Browser storage writable?"}
    J -->|Yes| K["Save snapshot to localStorage"]
    J -->|No| L["Keep changes in memory and show persistent warning"]
    K --> M["Publish a new store snapshot"]
    L --> M
    M --> N["Events, details, dashboard, calendar and budget rerender"]
```

## Hydration and persistence

```mermaid
sequenceDiagram
    participant Page as Page / React provider
    participant Store as Browser store
    participant Local as localStorage
    participant Views as Workspace views
    Page->>Store: getServerSnapshot()
    Store-->>Page: Stable seed and hydrated=false
    Note over Page,Local: No localStorage access during server rendering
    Page->>Store: connectWorkspace() after mount
    Store->>Local: Read versioned saved snapshot
    alt Valid saved data, including empty arrays
        Local-->>Store: Restore validated records
    else First visit with no stored key
        Store->>Local: Save the initial sample workspace once
    else Corrupt or future-format data
        Store-->>Page: Explicit memory mode; retain original stored bytes
    end
    Store-->>Views: Publish hydrated snapshot
    Page->>Store: Event command or task/profile update
    Store->>Local: Re-read latest browser copy when persistence is healthy
    Store->>Store: Apply update and validate
    Store->>Local: Attempt atomic setItem
    Store-->>Views: Notify useSyncExternalStore subscribers
```

The storage key is `ai-event-organiser.workspace.v1`, with an explicit `{ version: 1, data: ... }` envelope. Decoding validates event fields, cover formats/limits, revisions, profile structure and linked-record references. Unsupported future versions are rejected, not interpreted as current records. No migration from prior workspace storage is required because the prior application stored no workspace records. A future schema change should add an explicit migration or retain this rejection behaviour.

An existing empty array is valid saved data. Deleting all events does not cause samples to reappear on reload. Samples are seeded only when there is no saved key. Initial server values are never automatically written over an existing saved workspace.

`useSyncExternalStore` provides stable server/client snapshots. Detail pages wait for hydration before deciding an event is missing. Mutation controls wait for hydration. Unreadable data is preserved: the app uses an explicitly labelled in-memory copy and disables writes to the unreadable key. To recover, inspect/export the stored key with browser tools before clearing site data. Clearing the key intentionally makes a future first load seed sample records again.

If writing fails because storage is blocked or full, the previous stored bytes remain intact and the current tab keeps its changes in memory. A persistent warning explains the limitation. “Retry saving” requires confirmation because it replaces the browser copy with this tab's records. Never interpret the usual creation notice as proof of persistence when a storage warning is present.

Other tabs on the same origin receive storage events. Healthy tabs restore valid external changes; a tab with unsaved changes retains them and warns rather than silently discarding them. Before a healthy mutation, the store reads the latest saved records to avoid losing unrelated changes. Editing/deleting also checks the event revision captured when the dialog opened. A stale revision is rejected and the user must reopen the latest event.

LocalStorage does not provide a multi-tab compare-and-swap transaction. Two truly simultaneous tab writes can still race; this is browser-local persistence with best-effort synchronization, not a transactional multi-user database.

## Data flow and linked records

```mermaid
flowchart LR
    JSON["Versioned browser snapshot"] <--> Store["Subscribed workspace store"]
    Store --> Events["Event records"]
    Store --> Tasks["Tasks linked by eventId"]
    Store --> Guests["Guest profiles linked by eventId"]
    Store --> Profile["Workspace preferences"]
    Events --> Filters["Search / filter / sort selectors"]
    Filters --> List["Event list"]
    Events --> Detail["ID lookup for event details"]
    Events --> Calendar["Date-grouped calendar agenda"]
    Events --> Totals["Current registration and budget aggregates"]
    Totals --> Dashboard["Dashboard and Budget"]
    Tasks --> Progress["Checklist and completion totals"]
```

Tasks and guest profiles keep an `eventId` plus a display name. Renaming an event updates linked display names. Deletion follows the ID, so similarly named but unrelated records are not removed. Event registrations are explicit editable summary counts; the guest directory is a subset of individual profiles, and confirming one does not silently change the summary count.

Budgets are allocated/spent fields on events rather than a disconnected category fixture. Spending can exceed allocation and is shown as a negative remainder, not silently clamped or rejected. Aggregate progress bars clamp their visual width, while labels preserve the real amounts.

## Cover images

Cover uploads stay entirely on the device. The form checks declared type, file signature, a 5 MB input limit, successful browser decoding and a 40-megapixel decoded limit. It resizes images to at most 1600 × 1000 while preserving aspect ratio and encodes a compact image with the browser canvas. The data URL must fit 550,000 characters (roughly 400 KB of image data). JPEG, PNG and WebP data URLs are accepted; SVG and remote URLs are not.

The encoded cover is stored with its event so it survives reload. The original file is never uploaded. Object URLs are revoked after decoding. Replacing/removing a cover invalidates an older in-flight image operation, and the shared EventPhoto component resets its fallback state when its source changes. Without a custom image, category artwork is preserved. Several covers can still exhaust browser storage; the persistence warning and retry path remain necessary.

## Form validation and failure states

The same domain validator is used by the form, event commands and snapshot decoder. It rejects whitespace-only names/venues, unsupported categories/statuses, impossible dates, invalid or reversed times, fractional/negative/out-of-range capacity and registration counts, registrations above capacity, invalid monetary values, overlong text and unsafe/oversized covers. Field errors identify their controls and move focus to the first invalid field. Failed revision checks and other command errors remain in the form so entered values are not discarded.

Native modal dialogs preserve focus and Escape behaviour. Event actions have descriptive labels, destructive actions require confirmation, and the original gradients, local photography, hover effects, light/dark tokens and reduced-motion behaviour remain in place. New responsive CSS is scoped in `src/styles/event-management.css`.

## Validation and interview explanation

`npm run check` runs lint, domain/storage tests, strict typecheck, the production build, generated-page checks and formatting verification. Tests exercise create/edit/duplicate/delete, linked-record cleanup, retained empty workspaces, invalid fields and covers, sorting/filter composition, budget/upcoming selectors, IST dates, corrupt/future storage, quota failures, hydration restoration, retries and reading another tab's latest records.

The test runner uses Node's built-in test/assert modules and the installed TypeScript compiler through a test-only loader. This Node binary lacks native TypeScript stripping, so the loader avoids requiring it. No new runtime or testing packages were installed. Generated-page checks guard both the existing landing/workspace structure and the dynamic detail route build output. They do not replace live browser interaction or visual tests.

A concise interview answer:

“I built a frontend event-management workflow around a validated domain model and a subscribed browser store. Create and edit share one form, while duplicate and delete use explicit commands with clear semantics. Versioned localStorage restores data only after hydration, preserves intentional empty states and reports storage failures. Revision checks reduce stale-tab overwrites. Every view reads the same event records, so editing a date moves its calendar entry and editing a budget updates dashboard totals without synchronizing duplicate counters. Detail URLs identify browser-local records, not server resources. A production backend could replace the persistence adapter while keeping the command, validation and view boundaries.”
