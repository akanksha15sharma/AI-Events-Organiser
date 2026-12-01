"use client"
import { useState } from "react"
import { Search, Users, Check } from "lucide-react"
import { PageHeading } from "@/components/layout/page-heading"
import { useWorkspace } from "@/features/workspace/workspace-provider"
export function AttendeesScreen() {
  const { attendees, confirmAttendee, hydrated } = useWorkspace()
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("All statuses")
  const filtered = attendees.filter(
    (person) =>
      `${person.name} ${person.email} ${person.event}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (status === "All statuses" || person.status === status)
  )
  return (
    <>
      <PageHeading
        title="It’s all about the people"
        description="A closer look at the people who make your events special."
      />
      <div className="info-banner">
        <Users size={18} />
        <span>
          This directory contains {attendees.length} sample profiles. Event
          registration totals include the wider demo audience. Confirming a
          profile only updates this sample directory.
        </span>
      </div>
      <section className="panel">
        <div className="events-toolbar">
          <div>
            <h2>
              Guest directory{" "}
              <span className="count-pill">{attendees.length}</span>
            </h2>
            <p className="muted">
              All your connections, thoughtfully organised.
            </p>
          </div>
          <div className="event-filters">
            <label className="search-field">
              <Search size={16} />
              <input
                aria-label="Search attendees"
                placeholder="Search people or events"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <select
              aria-label="Filter attendee status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option>All statuses</option>
              <option>Confirmed</option>
              <option>Pending</option>
            </select>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Event</th>
                <th>Status</th>
                <th>Action</th>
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
                      <span>
                        <strong>{person.name}</strong>
                        <small>{person.email}</small>
                      </span>
                    </div>
                  </td>
                  <td>{person.event}</td>
                  <td>
                    <span className={`status ${person.status.toLowerCase()}`}>
                      {person.status}
                    </span>
                  </td>
                  <td>
                    {person.status === "Pending" ? (
                      <button
                        className="secondary-button small-button"
                        disabled={!hydrated}
                        onClick={() => confirmAttendee(person.id)}
                      >
                        <Check size={14} />
                        Confirm
                      </button>
                    ) : (
                      <span className="muted">Registered</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length && (
          <div className="empty-state">
            <Users />
            <h3>No matching attendees</h3>
            <p>Try another name, event or status.</p>
          </div>
        )}
        <div className="panel-bottom">
          {filtered.length} sample profiles · No invitation emails are sent.
        </div>
      </section>
    </>
  )
}
