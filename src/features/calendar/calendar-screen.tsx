"use client"
import { useState } from "react"
import { Plus, CalendarDays, List } from "lucide-react"
import { PageHeading } from "@/components/layout/page-heading"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { upcomingEvents, statuses } from "@/features/workspace/workspace-model"
import { EventScope, MetricGrid } from "@/features/management/management-ui"
import { CalendarPanel } from "./calendar-panel"
export function CalendarScreen() {
  const { events, tasks, now, hydrated, setCreateOpen } = useWorkspace()
  const [eventId, setEventId] = useState("all"),
    [status, setStatus] = useState("All statuses"),
    [includeTasks, setIncludeTasks] = useState(true),
    [view, setView] = useState("month")
  const scoped = events.filter(
      (event) =>
        (eventId === "all" || event.id === eventId) &&
        (status === "All statuses" || event.status === status)
    ),
    ids = new Set(scoped.map((event) => event.id)),
    deadlines = tasks.filter(
      (task) => !task.done && ids.has(task.eventId ?? "")
    )
  return (
    <>
      <PageHeading
        title="A little room for everything"
        description="Your gatherings and the deadlines behind them, in one thoughtful timeline."
        action={
          <button
            className="primary-button"
            disabled={!hydrated}
            onClick={() => setCreateOpen(true)}
          >
            <Plus size={17} />
            Create event
          </button>
        }
      />
      <MetricGrid
        items={[
          {
            label: "Events in view",
            value: hydrated ? scoped.length : "—",
            hint: "All dates in this filter scope",
          },
          {
            label: "Upcoming gatherings",
            value: hydrated ? upcomingEvents(scoped, now).length : "—",
            hint: "From now · IST",
          },
          {
            label: "Open deadlines",
            value: hydrated ? deadlines.length : "—",
            hint: "Linked to events in this scope",
          },
          {
            label: "Overdue details",
            value: hydrated
              ? deadlines.filter((task) => task.due < now.slice(0, 10)).length
              : "—",
            hint: "Deadlines before today",
          },
        ]}
      />
      <section className="calendar-workspace-controls panel">
        <div>
          <EventScope value={eventId} onChange={setEventId} />
          <select
            aria-label="Calendar event status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option>All statuses</option>
            {statuses.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <label className="overdue-toggle">
            <input
              type="checkbox"
              checked={includeTasks}
              onChange={(event) => setIncludeTasks(event.target.checked)}
            />
            Include task deadlines
          </label>
        </div>
        <div className="view-switch" aria-label="Calendar view">
          <button
            aria-pressed={view === "month"}
            onClick={() => setView("month")}
          >
            <CalendarDays size={16} />
            Month
          </button>
          <button
            aria-pressed={view === "agenda"}
            onClick={() => setView("agenda")}
          >
            <List size={16} />
            Agenda
          </button>
        </div>
      </section>
      <CalendarPanel
        expanded
        eventId={eventId}
        status={status}
        includeTasks={includeTasks}
        view={view}
      />
      <p className="record-meta">
        Select a day to create an event or deadline. Edit an event from the
        agenda to reschedule it; changes update this calendar immediately.
      </p>
    </>
  )
}
