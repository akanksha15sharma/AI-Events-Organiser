"use client"
import { useState } from "react"
import { Plus, Search, Check, UserCheck, RotateCcw } from "lucide-react"
import { PageHeading } from "@/components/layout/page-heading"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { rsvpStatuses } from "@/features/workspace/management-model"
import type { Attendee } from "@/features/workspace/types"
import {
  EventScope,
  ScopeBanner,
  MetricGrid,
  DistributionChart,
  RecordActions,
  EmptyRecords,
  chartColors,
} from "@/features/management/management-ui"
export function AttendeesScreen() {
  const { attendees, events, hydrated, openRecord, saveRecord } = useWorkspace()
  const [eventId, setEventId] = useState("all"),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState("All statuses"),
    [sort, setSort] = useState("name"),
    [error, setError] = useState("")
  const scoped = attendees.filter(
    (person) => eventId === "all" || person.eventId === eventId
  )
  const counts = rsvpStatuses.map((label) => ({
    label,
    color:
      label === "Confirmed"
        ? chartColors[1]
        : label === "Pending"
          ? chartColors[2]
          : label === "Declined"
            ? chartColors[3]
            : chartColors[0],
    value: scoped.filter((person) => person.status === label).length,
  }))
  const checked = scoped.filter((person) => person.checkedIn).length,
    confirmed = scoped.filter((person) => person.status === "Confirmed").length
  const filtered = scoped
    .filter(
      (person) =>
        (status === "All statuses" || person.status === status) &&
        `${person.name} ${person.email} ${person.event} ${person.notes ?? ""}`
          .toLowerCase()
          .includes(search.trim().toLowerCase())
    )
    .sort(
      (a, b) =>
        (sort === "event"
          ? a.event.localeCompare(b.event)
          : sort === "status"
            ? a.status.localeCompare(b.status)
            : a.name.localeCompare(b.name)) || a.id.localeCompare(b.id)
    )
  function update(
    person: Attendee,
    next: Attendee["status"],
    check = person.checkedIn ?? false
  ) {
    try {
      saveRecord(
        "attendee",
        {
          name: person.name,
          email: person.email,
          eventId: person.eventId ?? "",
          phone: person.phone,
          notes: person.notes,
          status: next,
          checkedIn: next === "Confirmed" ? check : false,
        },
        person.id,
        person.revision
      )
      setError("")
    } catch (problem) {
      setError(
        problem instanceof Error ? problem.message : "Unable to update guest."
      )
    }
  }
  function clear() {
    setSearch("")
    setStatus("All statuses")
    setEventId("all")
  }
  return (
    <>
      <PageHeading
        title="It’s all about the people"
        description="From the first invitation to the warmest welcome. Keep your guest list in good company."
        action={
          <button
            className="primary-button"
            disabled={!hydrated || !events.length}
            onClick={() =>
              openRecord("attendee", undefined, {
                eventId: eventId === "all" ? undefined : eventId,
              })
            }
          >
            <Plus size={17} />
            Add attendee
          </button>
        }
      />
      <ScopeBanner
        eventId={eventId}
        title="Good gatherings start with good company."
        description="Keep RSVPs, guest details and arrival check-ins together."
      >
        <EventScope value={eventId} onChange={setEventId} />
      </ScopeBanner>
      <MetricGrid
        items={[
          {
            label: "Guest profiles",
            value: hydrated ? scoped.length : "—",
            hint: "Across the selected event scope",
            onClick: () => setStatus("All statuses"),
          },
          {
            label: "Confirmed",
            value: hydrated ? confirmed : "—",
            hint: "Counted in event registrations",
            color: chartColors[1],
            onClick: () => setStatus("Confirmed"),
          },
          {
            label: "Awaiting a reply",
            value: hydrated
              ? scoped.filter((person) => person.status === "Pending").length
              : "—",
            hint: "A little follow-up goes a long way",
            color: chartColors[2],
            onClick: () => setStatus("Pending"),
          },
          {
            label: "Checked in",
            value: hydrated ? checked : "—",
            hint: `${Math.max(0, confirmed - checked)} confirmed guests yet to arrive`,
            color: chartColors[4],
          },
        ]}
      />
      <div className="management-bento">
        <DistributionChart
          title="A clearer picture of your guest list"
          subtitle="Select a segment label to filter the directory."
          items={counts}
          center="guest profiles"
          selected={status}
          onSelect={setStatus}
        />
        <section className="panel arrival-panel">
          <div className="panel-heading">
            <div>
              <h2>A warm welcome, made simple</h2>
              <p>Arrival progress for confirmed profiles</p>
            </div>
            <UserCheck size={23} />
          </div>
          <div className="arrival-summary">
            <strong>
              {confirmed ? Math.round((checked / confirmed) * 100) : 0}
              <span>%</span>
            </strong>
            <p>
              {checked} checked in · {confirmed} confirmed
            </p>
            <div className="budget-track">
              <span
                style={{
                  width: `${confirmed ? (checked / confirmed) * 100 : 0}%`,
                  background: chartColors[1],
                }}
              />
            </div>
            <p className="form-note">
              Confirm a guest’s RSVP before checking them in. RSVP changes
              update the linked event’s registration total. Older unlisted
              registrations remain as a separate balance.
            </p>
          </div>
        </section>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <section className="panel attendee-workbench">
        <div className="events-toolbar">
          <div>
            <h2>Guest directory</h2>
            <p className="muted">Every name has a place here.</p>
          </div>
          <div className="management-table-filters">
            <label className="search-field">
              <Search size={16} />
              <input
                aria-label="Search attendees"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Name, email, event or notes"
              />
            </label>
            <select
              aria-label="Filter RSVP status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option>All statuses</option>
              {rsvpStatuses.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <select
              aria-label="Sort attendees"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="name">Name · A–Z</option>
              <option value="event">Event · A–Z</option>
              <option value="status">RSVP status</option>
            </select>
            <button
              className="icon-button"
              aria-label="Clear attendee filters"
              onClick={clear}
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
        {hydrated ? (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Guest</th>
                    <th>Event</th>
                    <th>RSVP</th>
                    <th>Arrival</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((person, index) => (
                    <tr key={person.id}>
                      <td>
                        <div className="person">
                          <span className={`avatar person-${index % 4}`}>
                            {person.initials}
                          </span>
                          <div>
                            <details className="guest-notes">
                              <summary>{person.name}</summary>
                              <p>{person.phone || "No phone recorded"}</p>
                              <p>{person.notes || "No additional notes"}</p>
                            </details>
                            <small>{person.email}</small>
                          </div>
                        </div>
                      </td>
                      <td>{person.event}</td>
                      <td>
                        <select
                          className={`inline-status rsvp-${person.status.toLowerCase()}`}
                          aria-label={`RSVP for ${person.name}`}
                          value={person.status}
                          onChange={(event) =>
                            update(
                              person,
                              event.target.value as Attendee["status"]
                            )
                          }
                        >
                          {rsvpStatuses.map((item) => (
                            <option key={item}>{item}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <button
                          className={`checkin-button ${person.checkedIn ? "is-checked" : ""}`}
                          disabled={person.status !== "Confirmed"}
                          aria-label={`${person.checkedIn ? "Undo check-in for" : "Check in"} ${person.name}`}
                          aria-pressed={person.checkedIn ?? false}
                          onClick={() =>
                            update(person, person.status, !person.checkedIn)
                          }
                        >
                          <Check size={15} />
                          {person.checkedIn ? "Checked in" : "Check in"}
                        </button>
                      </td>
                      <td>
                        <RecordActions
                          kind="attendee"
                          id={person.id}
                          title={person.name}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!filtered.length && (
              <EmptyRecords
                kind="attendee"
                eventId={eventId}
                filtered={Boolean(
                  search || status !== "All statuses" || eventId !== "all"
                )}
                onClear={clear}
                title="A little room for new connections"
                description="Add a guest to an event, or clear your filters to see the rest of your directory."
              />
            )}
          </>
        ) : (
          <div className="empty-state" role="status">
            Loading saved guests…
          </div>
        )}
        <div className="panel-bottom" aria-live="polite">
          {filtered.length} profiles shown · No invitation emails are sent.
        </div>
      </section>
    </>
  )
}
