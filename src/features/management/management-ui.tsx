"use client"
import { useState, type ReactNode } from "react"
import { Pencil, Trash2, CalendarDays, Plus } from "lucide-react"
import Link from "next/link"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { EventPhoto } from "@/components/media/event-photo"
import { getEventImage } from "@/config/event-images"
import type { RecordKind } from "@/features/workspace/types"
export const chartColors = [
  "#9170e8",
  "#4cae97",
  "#edb260",
  "#e2839a",
  "#6798d9",
  "#a2af72",
  "#aa89b7",
]
export function EventScope({
  value,
  onChange,
  allLabel = "All events",
}: {
  value: string
  onChange: (value: string) => void
  allLabel?: string
}) {
  const { events } = useWorkspace()
  return (
    <label className="event-scope">
      <CalendarDays size={16} />
      <span className="sr-only">Filter by event</span>
      <select
        aria-label="Filter by event"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="all">{allLabel}</option>
        {events.map((event) => (
          <option key={event.id} value={event.id}>
            {event.title}
            {event.status === "Cancelled" ? " · Cancelled" : ""}
          </option>
        ))}
      </select>
    </label>
  )
}
export function ScopeBanner({
  eventId,
  title,
  description,
  children,
}: {
  eventId: string
  title: string
  description: string
  children?: ReactNode
}) {
  const { events } = useWorkspace()
  const event = events.find((item) => item.id === eventId)
  return (
    <section className="management-banner">
      <div>
        <span className="landing-label">
          {event ? event.category : "YOUR PLANNING STUDIO"}
        </span>
        <h2>{event ? event.title : title}</h2>
        <p>
          {event ? `${description} Showing this event’s records.` : description}
        </p>
        {children}
      </div>
      <EventPhoto
        image={getEventImage(event?.category ?? "Workshop")}
        customSrc={event?.coverImage}
        sizes="300px"
      />
    </section>
  )
}
export function MetricGrid({
  items,
}: {
  items: {
    label: string
    value: ReactNode
    hint: string
    color?: string
    onClick?: () => void
  }[]
}) {
  return (
    <div className="management-metrics">
      {items.map((item) => {
        const content = (
          <>
            <span className="metric-label">
              <i style={{ background: item.color ?? "#9170e8" }} />
              {item.label}
            </span>
            <strong>{item.value}</strong>
            <small>{item.hint}</small>
          </>
        )
        return item.onClick ? (
          <button
            className="management-metric"
            key={item.label}
            onClick={item.onClick}
          >
            {content}
          </button>
        ) : (
          <article className="management-metric" key={item.label}>
            {content}
          </article>
        )
      })}
    </div>
  )
}
export function DistributionChart({
  title,
  subtitle,
  items,
  onSelect,
  selected,
  format = (value) => String(value),
  center = "records",
}: {
  title: string
  subtitle: string
  items: { label: string; value: number; color?: string }[]
  onSelect: (label: string) => void
  selected?: string
  format?: (value: number) => string
  center?: string
}) {
  const total = items.reduce((sum, item) => sum + item.value, 0)
  let cursor = 0
  const gradient = items
    .map((item, index) => {
      const start = cursor
      cursor += total ? (item.value / total) * 100 : 0
      return `${item.color ?? chartColors[index % chartColors.length]} ${start}% ${cursor}%`
    })
    .join(",")
  return (
    <section className="panel management-chart">
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>
      <div className="donut-layout">
        <div
          className="management-donut"
          role="img"
          aria-label={`${title}: ${items.map((item) => `${item.label} ${format(item.value)}`).join(", ")}`}
          style={{
            background: total ? `conic-gradient(${gradient})` : "var(--border)",
          }}
        >
          <div>
            <strong>{format(total)}</strong>
            <span>{center}</span>
          </div>
        </div>
        <ul className="chart-legend">
          {items.map((item, index) => (
            <li key={item.label}>
              <button
                aria-pressed={selected === item.label}
                onClick={() => onSelect(item.label)}
              >
                <span
                  className="legend-dot"
                  style={{
                    background:
                      item.color ?? chartColors[index % chartColors.length],
                  }}
                />
                <span>{item.label}</span>
                <strong>{format(item.value)}</strong>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {total === 0 && (
        <p className="chart-empty">
          No values to chart yet. Add a record to bring this view to life.
        </p>
      )}
    </section>
  )
}
export function RecordActions({
  kind,
  id,
  title,
}: {
  kind: RecordKind
  id: string
  title: string
}) {
  const { openRecord, requestRecordDelete, hydrated } = useWorkspace()
  return (
    <div className="record-actions">
      <button
        className="icon-button"
        disabled={!hydrated}
        onClick={() => openRecord(kind, id)}
        aria-label={`Edit ${title}`}
        title="Edit record"
      >
        <Pencil size={16} />
      </button>
      <button
        className="icon-button delete-action"
        disabled={!hydrated}
        onClick={() => requestRecordDelete(kind, id)}
        aria-label={`Delete ${title}`}
        title="Delete record"
      >
        <Trash2 size={16} />
      </button>
    </div>
  )
}
export function EmptyRecords({
  title,
  description,
  kind,
  eventId,
  onClear,
  filtered,
}: {
  title: string
  description: string
  kind: RecordKind
  eventId?: string
  onClear: () => void
  filtered: boolean
}) {
  const { events, openRecord, hydrated } = useWorkspace()
  return (
    <div className="empty-state">
      <CalendarDays size={30} />
      <h3>{title}</h3>
      <p>{description}</p>
      {!events.length ? (
        <Link className="secondary-button" href="/events">
          Create an event first
        </Link>
      ) : filtered ? (
        <button className="secondary-button" onClick={onClear}>
          Clear filters
        </button>
      ) : (
        <button
          className="primary-button"
          disabled={!hydrated}
          onClick={() =>
            openRecord(kind, undefined, {
              eventId: eventId === "all" ? undefined : eventId,
            })
          }
        >
          <Plus size={15} />
          Add {kind}
        </button>
      )}
    </div>
  )
}
export function InlineErrorBoundaryAction({
  label,
  action,
  children,
}: {
  label: string
  action: () => void
  children?: ReactNode
}) {
  const [error, setError] = useState("")
  return (
    <>
      <button
        className="text-button"
        onClick={() => {
          try {
            action()
            setError("")
          } catch (problem) {
            setError(
              problem instanceof Error
                ? problem.message
                : "Unable to update record."
            )
          }
        }}
      >
        {children}
        {label}
      </button>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </>
  )
}
