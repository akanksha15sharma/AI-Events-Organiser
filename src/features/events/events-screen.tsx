"use client"
import { useState } from "react"
import { Plus, Search, RotateCcw } from "lucide-react"
import { PageHeading } from "@/components/layout/page-heading"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { categories } from "@/features/workspace/demo-data"
import { selectEvents, statuses } from "@/features/workspace/workspace-model"
import { EventList } from "./event-list"
export function EventsScreen() {
  const {
    events,
    search,
    setSearch,
    setCreateOpen,
    eventCategory: category,
    setEventCategory: setCategory,
    hydrated,
  } = useWorkspace()
  const [status, setStatus] = useState("All events"),
    [sort, setSort] = useState("date-asc"),
    [from, setFrom] = useState(""),
    [to, setTo] = useState("")
  const filtered = selectEvents(events, {
    search,
    category,
    status,
    sort,
    from,
    to,
  })
  const active = Boolean(
    search.trim() ||
    category !== "All categories" ||
    status !== "All events" ||
    from ||
    to
  )
  function clear() {
    setSearch("")
    setCategory("All categories")
    setStatus("All events")
    setFrom("")
    setTo("")
  }
  return (
    <>
      <PageHeading
        title="Your events"
        description="Every idea, every detail, every gathering — in one place."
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
      <section className="panel">
        <div className="events-toolbar managed-toolbar">
          <div className="filter-tabs" aria-label="Filter by event status">
            {["All events", ...statuses].map((item) => (
              <button
                key={item}
                onClick={() => setStatus(item)}
                className={status === item ? "selected" : ""}
                aria-pressed={status === item}
              >
                {item}
                <span>
                  {item === "All events"
                    ? events.length
                    : events.filter((event) => event.status === item).length}
                </span>
              </button>
            ))}
          </div>
          <div className="management-filters">
            <label className="search-field">
              <Search size={16} />
              <input
                aria-label="Search event name, venue or description"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, venue, description…"
              />
            </label>
            <label>
              Category
              <select
                aria-label="Event category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option>All categories</option>
                {categories.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              Sort by
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="date-asc">Date · earliest first</option>
                <option value="date-desc">Date · latest first</option>
                <option value="title">Name · A–Z</option>
                <option value="attendees">Most registrations</option>
                <option value="recent">Recently updated</option>
              </select>
            </label>
            <label>
              From
              <input
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              />
            </label>
            <label>
              Through
              <input
                type="date"
                value={to}
                min={from || undefined}
                onChange={(event) => setTo(event.target.value)}
              />
            </label>
          </div>
          {from && to && from > to && (
            <p className="field-error" role="alert">
              The end of the date range must be on or after its start.
            </p>
          )}
          {active && (
            <button className="text-button" onClick={clear}>
              <RotateCcw size={14} />
              Clear filters
            </button>
          )}
        </div>
        <EventList
          events={filtered}
          filtered={active}
          onClear={clear}
          emptyTitle={
            active
              ? "No events match these filters"
              : "Your next gathering starts here"
          }
          emptyDescription={
            active
              ? "Try a different name, category, status or date range. Your other events are still here."
              : "Create your first event or use a planning template. Events you delete will stay deleted after refresh."
          }
        />
        <div className="panel-bottom" aria-live="polite">
          {hydrated
            ? `Showing ${filtered.length} of ${events.length} events`
            : "Loading stored workspace"}{" "}
          · Select an event name for its full plan.
        </div>
      </section>
    </>
  )
}
