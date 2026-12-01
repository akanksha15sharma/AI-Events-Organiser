# Rule-based planning studio

The AI Planner route is a frontend planning assistant, explicitly labelled as rule-based. It makes no model or API requests. Select an existing event, tune its brief, guests, duration, allocation and planning style, then generate a preview. Edit its schedule, suggested tasks, expense estimates and checklist before saving or applying.

## Components and responsibilities

`PlannerScreen` selects an event and protects unsaved preview edits when switching events. `PlannerEditor` owns the temporary form, editable tabs and confirmation dialog. `planner-model.ts` contains pure generation, validation, draft saving and atomic application functions. `planner-schema.ts` validates persisted/generated structures. `WorkspaceProvider` coordinates committed updates and browser storage. `AppliedEventPlan` displays the applied snapshot on event details; Calendar shows applied activities alongside events and task deadlines.

Next.js App Router renders `/ai-planner` within the existing workspace shell. React context shares records across routes. Browser-local storage is the persistence boundary, not a database. There is no authentication, cross-device synchronization or backend.

```mermaid
flowchart LR
  Route[AI Planner route] --> Screen[Event selector]
  Screen --> Editor[Local preview and editable tabs]
  Editor --> Rules[Pure rule generator]
  Rules --> Schema[Validation]
  Editor --> Review[Review application options]
  Review --> Model[Atomic workspace update]
  Model --> Provider[WorkspaceProvider]
  Provider --> Storage[localStorage version 3]
  Provider --> Views[Events / Tasks / Budget / Calendar / Dashboard]
```

## Rules and editing

Category determines session names; venue text identifies online events. Duration determines slot lengths, guest count adjusts logistics, and accessibility/sustainability keywords add suggestions. Style and format select budget weights. Allocations use integer paise, distributing the rounding remainder so estimates total the available budget. Available budget subtracts both paid spending and pending commitments. Upcoming task deadlines are clamped to the current India date; all deadlines remain on or before the event date.

Generation changes only the preview. Editing the brief does not silently regenerate an existing preview: use Generate again. Draft saving persists the generated preview and its source inputs without changing event records. A saved draft is distinct from an applied event schedule.

Schedules must contain increasing, non-overlapping time ranges inside the event window. Guests cannot exceed capacity or fall below current registrations. Estimates and currency inputs are validated. The editor supports adding/removing suggestions, selecting which records to create, adjusting deadlines/priorities/owners, and marking checklist items complete.

## Applying and consistency

Review lets users independently save the schedule/checklist, create selected tasks, create selected pending expense estimates, and explicitly update the event allocation. Existing spending is never replaced by estimates. New commitments must fit the available budget; changing the allocation requires its own option.

```mermaid
sequenceDiagram
  participant User
  participant Editor
  participant Model
  participant Workspace
  participant Storage
  User->>Editor: Generate and edit preview
  Editor->>Model: Generate from event snapshot and rules
  Model-->>Editor: Editable plan with source revision
  User->>Editor: Review selected application options
  Editor->>Model: Validate event, draft, schedule and budget
  User->>Editor: Confirm apply
  Editor->>Workspace: Apply plan
  Workspace->>Model: Validate again and apply atomically
  Model-->>Workspace: Updated event, tasks, estimates and draft
  Workspace->>Storage: Persist workspace envelope
  Workspace-->>User: Updated linked views
```

Event and draft revision checks reject stale changes. Regenerate against the latest event if its details changed. Generated tasks and estimates carry plan/item provenance: reapplying skips existing records, preserving later manual edits, completed tasks and paid expenses. Edit those records in Tasks or Budget; changing their suggestion in a draft does not overwrite them. Moving a generated record to another event clears its provenance, and collision-safe IDs preserve it if the original plan is reapplied. Deleting an event removes its draft and linked records. Duplicating an event does not copy applied planning content.

Schema version 3 adds drafts, applied schedules/checklists and record provenance while retaining the existing storage key. Version 1/2 data migrates without discarding records or opening balances. Invalid stored data follows the existing recovery path rather than silently replacing the saved workspace.

## Interview explanation

The key separation is preview versus committed state. React handles interaction; pure domain functions own rules and invariants; context publishes one consistent workspace; persistence validates the serialized boundary. This makes the business rules testable without rendering the UI and keeps Dashboard and management pages derived from the same records.

The tradeoff is local-only persistence: data belongs to one browser, concurrent tabs are not collaborative editing, and clearing site data removes the workspace. The generator is deterministic assistance, not intelligent inference. Production evolution would replace persistence with authenticated APIs and transactional storage while retaining the pure validation/application layer. Real AI would be a separate, explicitly disclosed generation adapter whose output must still pass the same validation.

## Validation

Planner regression tests cover deterministic rules, input limits, schedule validation, budget boundaries, draft isolation, atomic application, idempotence, stale revisions, preservation of managed records, migration and deletion. The repository check also runs ESLint, TypeScript, production build, generated-page checks and formatting. Generated HTML checks do not replace live browser interaction or visual verification.
