"use client"

import Link from "next/link"
import { useState } from "react"
import { EventActions } from "@/features/events/event-actions"
import { RecordActions } from "@/features/management/management-ui"
import { ChevronLeft, ChevronRight, Clock, Plus } from "lucide-react"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { formatDate } from "@/features/workspace/demo-data"

export function CalendarPanel({
  expanded = false,
  eventId = "all",
  status = "All statuses",
  includeTasks = false,
  view = "month",
}: {
  expanded?: boolean
  eventId?: string
  status?: string
  includeTasks?: boolean
  view?: string
}) {
  const {
    events: allEvents,
    tasks,
    now,
    openCreateEvent,
    openRecord,
    hydrated,
  } = useWorkspace()
  const events = allEvents.filter(
    (event) =>
      (eventId === "all" || event.id === eventId) &&
      (status === "All statuses" || event.status === status)
  )
  const scopedTasks = includeTasks
    ? tasks.filter(
        (task) =>
          !task.done &&
          (eventId === "all" || task.eventId === eventId) &&
          allEvents.some(
            (event) =>
              event.id === task.eventId &&
              (status === "All statuses" || event.status === status)
          )
      )
    : []
  const today = now.slice(0, 10)
  const [monthOverride, setMonth] = useState<{
    year: number
    month: number
  } | null>(null)
  const month = monthOverride ?? {
    year: Number(today.slice(0, 4)),
    month: Number(today.slice(5, 7)) - 1,
  }
  const [selectedOverride, setSelected] = useState<string | null>(null)
  const selected = selectedOverride ?? today
  const firstDay = new Date(Date.UTC(month.year, month.month, 1)).getUTCDay()
  const days = new Date(Date.UTC(month.year, month.month + 1, 0)).getUTCDate()
  const selectedTasks = scopedTasks.filter((task) => task.due === selected)
  const monthPrefix = `${month.year}-${String(month.month + 1).padStart(2, "0")}`
  const monthEvents = events
    .filter((event) => event.date.startsWith(monthPrefix))
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
  const monthTasks = scopedTasks
    .filter((task) => task.due.startsWith(monthPrefix))
    .sort((a, b) => a.due.localeCompare(b.due))
  const selectedEvents = events.filter((event) => event.date === selected)
  function changeMonth(delta: number) {
    const next = new Date(Date.UTC(month.year, month.month + delta, 1))
    setMonth({ year: next.getUTCFullYear(), month: next.getUTCMonth() })
    setSelected(
      `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-01`
    )
  }
  return (
    <section
      className={`panel calendar-panel ${expanded ? "calendar-expanded" : ""}`}
      aria-label="Event calendar"
    >
      <div className="panel-heading">
        <h2>{expanded ? "Your event calendar" : "Calendar"}</h2>
        <span className="calendar-timezone">IST</span>
      </div>
      <div className="calendar-month">
        <strong>
          {new Date(Date.UTC(month.year, month.month, 1)).toLocaleDateString(
            "en-GB",
            { month: "long", year: "numeric", timeZone: "UTC" }
          )}
        </strong>
        <div>
          <button
            className="text-button calendar-today"
            onClick={() => {
              setMonth(null)
              setSelected(null)
            }}
          >
            Today
          </button>
          {eventId !== "all" && (
            <button
              className="text-button calendar-jump"
              onClick={() => {
                const event = allEvents.find((item) => item.id === eventId)
                if (event) {
                  setMonth({
                    year: Number(event.date.slice(0, 4)),
                    month: Number(event.date.slice(5, 7)) - 1,
                  })
                  setSelected(event.date)
                }
              }}
            >
              Jump to event
            </button>
          )}
          <button
            className="icon-button"
            aria-label="Previous month"
            onClick={() => changeMonth(-1)}
          >
            <ChevronLeft size={17} />
          </button>
          <button
            className="icon-button"
            aria-label="Next month"
            onClick={() => changeMonth(1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
      {view === "month" && (
        <>
          <div className="calendar-weekdays">
            {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
              <span key={index} aria-hidden="true">
                {day}
              </span>
            ))}
          </div>
          <div className="calendar-grid">
            {Array.from({ length: firstDay }, (_, index) => (
              <span className="calendar-blank" key={`blank-${index}`} />
            ))}
            {Array.from({ length: days }, (_, index) => {
              const day = index + 1
              const iso = `${month.year}-${String(month.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
              const dayEvents = events.filter((event) => event.date === iso)
              const dayTasks = scopedTasks.filter((task) => task.due === iso)
              return (
                <button
                  key={iso}
                  className={`calendar-day ${selected === iso ? "selected" : ""} ${dayEvents.length ? "has-events" : ""}`}
                  onClick={() => setSelected(iso)}
                  aria-label={`${formatDate(iso, { day: "numeric", month: "long", year: "numeric" })}, ${dayEvents.length} events, ${dayTasks.length} task deadlines`}
                  aria-pressed={selected === iso}
                >
                  <span>{day}</span>
                  {expanded && dayEvents.length > 2 && (
                    <span className="more-calendar-items">
                      +{dayEvents.length - 2} events
                    </span>
                  )}
                  {dayEvents.length > 0 && (
                    <span className="calendar-event-dot" />
                  )}
                  {dayTasks.length > 0 && (
                    <span className="calendar-task-dot" />
                  )}
                  {expanded &&
                    dayEvents.slice(0, 2).map((event) => (
                      <span key={event.id} className="calendar-event-label">
                        {event.title}
                      </span>
                    ))}
                </button>
              )
            })}
          </div>
        </>
      )}
      {view === "agenda" && (
        <div className="month-agenda-list">
          <h3>
            {monthEvents.length} events · {monthTasks.length} open deadlines
            this month
          </h3>
          {monthEvents.length > 0 && <h3>Event schedule</h3>}
          {monthEvents.map((event) => (
            <article key={event.id}>
              <div className="agenda-date-tile">
                <strong>{formatDate(event.date, { day: "2-digit" })}</strong>
                <small>{formatDate(event.date, { month: "short" })}</small>
              </div>
              <div>
                <Link href={`/events/${encodeURIComponent(event.id)}`}>
                  {event.title}
                </Link>
                <p>
                  {event.time} IST · {event.location} · {event.status}
                </p>
              </div>
              <EventActions event={event} compact />
            </article>
          ))}
          {monthTasks.length > 0 && <h3>Task deadlines</h3>}
          {monthTasks.map((task) => (
            <article key={task.id}>
              <div className="agenda-date-tile task-date-tile">
                <strong>{formatDate(task.due, { day: "2-digit" })}</strong>
                <small>Task</small>
              </div>
              <div>
                <strong>{task.title}</strong>
                <p>
                  {task.event} · {task.priority} priority
                </p>
              </div>
              <RecordActions kind="task" id={task.id} title={task.title} />
            </article>
          ))}
          {!monthEvents.length && !monthTasks.length && (
            <p className="empty-state">
              A little breathing room. No matching plans this month.
            </p>
          )}
        </div>
      )}
      <div className="calendar-legend">
        <span /> Event scheduled{" "}
        {includeTasks && (
          <>
            <i className="task-legend-dot" />
            Open task deadline
          </>
        )}
      </div>
      <div className="calendar-agenda" aria-live="polite">
        <div className="agenda-label">
          {formatDate(selected, {
            weekday: "long",
            day: "numeric",
            month: "short",
          })}
          <span>
            {selectedEvents.length}{" "}
            {selectedEvents.length === 1 ? "event" : "events"}
          </span>
        </div>
        {selectedEvents.length ? (
          selectedEvents.map((event) => (
            <div className="agenda-event" key={event.id}>
              <span className="agenda-line" />
              <div>
                <strong>
                  <Link href={`/events/${encodeURIComponent(event.id)}`}>
                    {event.title}
                  </Link>
                </strong>
                <small>
                  <Clock size={12} />
                  {event.time} · {event.status}
                </small>
                {expanded && Boolean(event.schedule?.length) && (
                  <details className="calendar-plan-schedule">
                    <summary>
                      {event.schedule!.length} planned activities
                    </summary>
                    {event.schedule!.map((item) => (
                      <p key={item.id}>
                        <strong>
                          {item.start}–{item.end}
                        </strong>{" "}
                        {item.title}
                      </p>
                    ))}
                  </details>
                )}
              </div>
              {expanded && <EventActions event={event} compact />}
            </div>
          ))
        ) : (
          <div className="calendar-empty">
            <p>A little breathing room. No events scheduled.</p>
            <button
              className="text-button"
              disabled={!hydrated}
              onClick={() =>
                openCreateEvent({
                  date: selected,
                  ...(eventId !== "all" ? { title: "" } : {}),
                })
              }
            >
              Create an event on this day
            </button>
          </div>
        )}
        {expanded && (
          <div className="calendar-day-actions">
            <button
              className="text-button"
              disabled={!hydrated}
              onClick={() => openCreateEvent({ date: selected })}
            >
              <Plus size={14} />
              Add event on this day
            </button>
            <button
              className="text-button"
              disabled={!hydrated || !allEvents.length}
              onClick={() =>
                openRecord("task", undefined, {
                  due: selected,
                  eventId: eventId === "all" ? undefined : eventId,
                })
              }
            >
              <Plus size={14} />
              Add deadline
            </button>
          </div>
        )}
        {selectedTasks.length > 0 && (
          <div className="selected-day-tasks">
            <h3>Open task deadlines</h3>
            {selectedTasks.map((task) => (
              <div className="agenda-event" key={task.id}>
                <span className="task-legend-dot" />
                <div>
                  <strong>{task.title}</strong>
                  <small>
                    {task.event} · {task.priority} priority
                  </small>
                </div>
                <RecordActions kind="task" id={task.id} title={task.title} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
