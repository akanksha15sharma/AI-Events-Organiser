"use client"

import Link from "next/link"
import { useState } from "react"
import { ChevronLeft, ChevronRight, Clock } from "lucide-react"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { formatDate } from "@/features/workspace/demo-data"

export function CalendarPanel({ expanded = false }: { expanded?: boolean }) {
  const { events, now, openCreateEvent, hydrated } = useWorkspace()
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
  const selectedEvents = events.filter((event) => event.date === selected)
  function changeMonth(delta: number) {
    const next = new Date(Date.UTC(month.year, month.month + delta, 1))
    setMonth({ year: next.getUTCFullYear(), month: next.getUTCMonth() })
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
          return (
            <button
              key={iso}
              className={`calendar-day ${selected === iso ? "selected" : ""} ${dayEvents.length ? "has-events" : ""}`}
              onClick={() => setSelected(iso)}
              aria-label={`${formatDate(iso, { day: "numeric", month: "long", year: "numeric" })}, ${dayEvents.length} events`}
              aria-pressed={selected === iso}
            >
              <span>{day}</span>
              {dayEvents.length > 0 && <span className="calendar-event-dot" />}
              {expanded &&
                dayEvents.map((event) => (
                  <span key={event.id} className="calendar-event-label">
                    {event.title}
                  </span>
                ))}
            </button>
          )
        })}
      </div>
      <div className="calendar-legend">
        <span /> Event scheduled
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
              </div>
            </div>
          ))
        ) : (
          <div className="calendar-empty">
            <p>A little breathing room. No events scheduled.</p>
            <button
              className="text-button"
              disabled={!hydrated}
              onClick={() => openCreateEvent({ date: selected })}
            >
              Create an event on this day
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
