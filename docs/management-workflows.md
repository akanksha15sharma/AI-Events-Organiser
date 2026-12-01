# Persistent management workflows

## What changed

The attendee, task, calendar and budget routes now operate on one browser-persisted workspace. They share event associations, validated commands, native modal editors and destructive confirmations. There are no new runtime packages, backend handlers, email services or payment calls.

| Page      | Implemented workflows                                                                                                                                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Attendees | Add, edit, delete, move between events, search/sort, RSVP filtering, inline RSVP updates, confirmed-guest check-in/undo, expandable contact notes and interactive RSVP/arrival summaries                                                   |
| Tasks     | Add, edit, delete, assign an owner, set priority/deadline/status, switch board/list views, filter by event/status/priority/overdue, sort by deadline/priority/title, edit from the upcoming-deadlines panel                                |
| Calendar  | Month and agenda views, event/status filters, optional open-task deadline markers, selected-day agenda, create events and task deadlines on a selected date, edit/reschedule/duplicate/delete events and edit/delete tasks from the agenda |
| Budget    | Add, edit, delete and reassign expense records; track paid/pending/cancelled status; search/sort and event/category/status/date filters; edit event allocations; interactive category and expense-date charts                              |

All pages include context-sensitive empty states, saved-data loading states and accessible forms with field errors. Existing local photography, typography, light/dark design tokens and reduced-motion behaviour remain. New styles are scoped in `src/styles/management-pages.css`.

## Architecture

```mermaid
flowchart TD
    P["Management pages"] --> F["Shared record editor and confirmation dialogs"]
    P --> Q["Inline RSVP, check-in and status controls"]
    F --> C["Validated record commands"]
    Q --> C
    C --> R["Reconcile event summaries and linked labels"]
    R --> S["Persistent subscribed workspace store"]
    S <--> L["Versioned browser localStorage"]
    S --> V["Dashboard, details, calendar and budget"]
    S --> H["Scoped selectors and live charts"]
```

- `features/workspace/management-model.ts` holds pure record validation, CRUD commands, reconciliation, ledger totals and chart grouping.
- `features/workspace/types.ts` defines attendee, task, expense and dialog/input contracts.
- `features/workspace/persistence.ts` validates and migrates stored snapshots.
- `features/workspace/workspace-provider.tsx` exposes commands and holds temporary editor/filter state.
- `features/management/record-dialogs.tsx` provides one shared editing/confirmation implementation for three record kinds.
- `features/management/management-ui.tsx` provides scoped event selectors, photo-led banners, metric cards, interactive distribution charts, record actions and empty states.
- Feature screens compose these shared parts with their own views and filters. Root-level providers/dialogs remain mounted across route changes.

## Attendee data flow

```mermaid
flowchart LR
    A["Add or edit a guest"] --> B["Validate email, event, RSVP and capacity"]
    B --> C["Save guest with eventId and revision"]
    C --> D["Confirmed profile count + unlisted registration balance"]
    D --> E["Event registration total"]
    E --> F["Dashboard and event details"]
    C --> G["RSVP distribution and arrival progress"]
```

RSVP states are Pending, Confirmed, Declined and Waitlisted. A guest can only be checked in when Confirmed. Moving to another RSVP status clears check-in through the inline control. The form requires check-in to match a confirmed RSVP. Emails are unique per event, compared without case; the same person may attend different events.

Only confirmed profiles count toward registrations. Before confirming a new/moved guest, validation checks event capacity against confirmed profiles plus the event's preserved unlisted registration balance. Moving/deleting a confirmed guest updates both affected event totals.

Existing event summaries represented more registrations than the old sample directory. Migration preserves the difference as `unlistedAttendees`, rather than deleting historical counts or pretending hundreds of guest profiles exist. New events begin with the entered summary as that balance. The event form can adjust the total, but cannot reduce it below its linked confirmed profiles.

## Task workflow and calendar

```mermaid
stateDiagram-v2
    [*] --> ToDo
    ToDo --> InProgress: Start work
    InProgress --> Done: Complete
    ToDo --> Done: Complete directly
    Done --> ToDo: Reopen
    Done --> InProgress: Resume
    InProgress --> ToDo: Return to backlog
```

Stored task status is To do, In progress or Done. The existing `done` flag remains for compatibility and is reconciled with status, so the dashboard and landing-preview checkboxes still work. The deadline is an ISO date; a task becomes overdue when it is incomplete and its deadline is before today's date in Asia/Kolkata. Today's tasks are not overdue until the following day. Owners are local display names, not user accounts.

The calendar reads event dates and optional open-task deadlines directly from the workspace. Filtering an event/status also scopes its task markers. Selecting a day exposes its events, management actions and deadlines. Creating a task there prefills the deadline; creating an event prefills its date. Editing a date through the event editor reschedules it immediately. The agenda separates event schedules from task deadlines; it does not imply drag-and-drop scheduling or send external calendar invitations.

## Expense ledger and financial summaries

```mermaid
flowchart LR
    E["Expense amount and payment status"] --> P{"Status"}
    P -->|Paid| T["Sum integer paise by event"]
    P -->|Pending| C["Pending commitments"]
    P -->|Cancelled| X["Retain record; exclude from charts and totals"]
    T --> S["Event spent summary"]
    S --> D["Dashboard and cash remaining"]
    T --> G["Category and expense-date charts"]
    C --> G
```

Amounts use INR with at most two decimals. Aggregation converts to integer paise before summing. Paid expenses drive each event's `spent` value. Pending commitments are displayed separately, and cancelled costs remain in the ledger but are excluded from chart totals. Overspending is allowed and shown as a negative remainder rather than silently hidden.

The all-events Budget scope excludes cancelled events, matching dashboard aggregates. Explicitly selecting a cancelled event still lets the user review its ledger. Chart scopes use the selected event set; table search/status/category/date filters narrow the ledger independently. Category legend buttons select a table category. Date bars select an inclusive single-day range. The timeline displays the latest eight dates with non-cancelled expenses.

Existing spending becomes labelled opening-balance expense records during migration. It is not recategorized into invented vendor transactions. These balances can be edited/deleted through the ledger. Ordinary event edits preserve expense history. Changing the spending field explicitly adjusts the paid opening balance; it cannot reduce the total below separately recorded paid expenses. Pending/cancelled historical opening records are preserved.

## Persistence migration and consistency

The storage key remains `ai-event-organiser.workspace.v1` so existing users are found. The envelope schema advances from version 1 to version 2 and includes `expenses`, task workflow fields, RSVP/check-in metadata, record revisions and registration balances.

1. Read and validate the old data.
2. Preserve event registration/spending totals.
3. Create clearly labelled opening expenses and unlisted registration balances.
4. Add default task statuses and revision/check-in fields.
5. Publish the upgraded in-memory snapshot; the next successful mutation writes version 2.

Empty workspaces remain empty. Unknown future formats, broken references, invalid financial records and inconsistent summaries are rejected while their stored bytes remain preserved. Storage/quota warnings and retry behaviour from the previous implementation remain in place.

Each child command validates the target event and captured record revision. A saved/deleted child bumps affected parent event revisions and updates the parent timestamp, preventing an older open event form from overwriting newer guest/expense changes. Moving records reconciles both events. Deleting an event cascades linked guests, tasks and expenses. Duplicating an event starts with fresh registrations, no linked records and no copied spending.

LocalStorage is not a transactional multi-user database; simultaneous tab writes can still race. Existing latest-copy reads, storage-event synchronization and revision checks reduce stale overwrites without claiming stronger guarantees.

## Charts and interaction design

Charts are derived React/CSS views of real records, with no chart-library dependency or fixed demonstration values. Conic-gradient distributions include readable values and keyboard-accessible filter legends. Expense-date bars are buttons with full date/amount labels. Task boards use explicit status controls rather than requiring pointer-only dragging. Tables can scroll within their panels, mobile layouts stack, and controls retain visible focus indicators. Decorative photos are local assets and no external image host is required.

## Verification and Git workflow

Run `npm run check` from `event-app/`. It includes lint, the domain/storage test suite, strict typecheck, production build, generated-page checks and formatting checks. Tests cover the original event workflow plus guest capacity/check-in/RSVP transitions, task workflows, expense moves/status changes, paise arithmetic, schema migration, stale revisions, history preservation and cascading deletion. These checks are not a substitute for live browser visual/keyboard testing.

Git metadata was copied independently from the preserved scaffold so all four original commits remain ancestors of the active TypeScript app. The baseline application is committed separately from this management-feature change. `AGENTS.md` records the user's instruction to validate, commit, push without force, and verify the remote SHA for each completed change. A local commit is not reported as pushed unless the remote check succeeds.

## Interview explanation

“I extended one persistent workspace rather than creating separate mock pages. Each screen has scoped selectors and reusable interaction components, while pure commands enforce domain rules before persistence. RSVP changes reconcile registration totals, task status drives both the checklist and calendar deadlines, and a paid-expense ledger drives spending everywhere. A versioned migration preserves older summaries as transparent balances. The charts read the same records and act as filters. This keeps the frontend cohesive and makes a future backend adapter possible without rewriting every view.”
