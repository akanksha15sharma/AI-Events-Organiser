"use client"
import Link from "next/link"
import { CalendarDays, MapPin, Users, Plus } from "lucide-react"
import { formatDate } from "@/features/workspace/demo-data"
import type { OrganiserEvent } from "@/features/workspace/types"
import { EventPhoto } from "@/components/media/event-photo"
import { getEventImage } from "@/config/event-images"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { EventActions } from "./event-actions"
export function EventList({
  events,
  emptyTitle = "Nothing on the horizon yet",
  emptyDescription = "Create an event, or check your calendar for earlier plans.",
  filtered = false,
  onClear,
}: {
  events: OrganiserEvent[]
  emptyTitle?: string
  emptyDescription?: string
  filtered?: boolean
  onClear?: () => void
}) {
  const { setCreateOpen, hydrated } = useWorkspace()
  if (!hydrated)
    return (
      <div className="empty-state" role="status">
        Loading your saved events…
      </div>
    )
  if (!events.length)
    return (
      <div className="empty-state">
        <CalendarDays size={32} />
        <h3>{emptyTitle}</h3>
        <p>{emptyDescription}</p>
        {filtered && onClear ? (
          <button className="secondary-button" onClick={onClear}>
            Clear filters
          </button>
        ) : (
          <button
            className="primary-button"
            onClick={() => setCreateOpen(true)}
          >
            <Plus size={15} />
            Create an event
          </button>
        )}
      </div>
    )
  return (
    <div className="event-list">
      {events.map((event) => (
        <div className="event-row event-row-managed" key={event.id}>
          <Link
            className={`event-art ${event.category.toLowerCase()}`}
            href={`/events/${encodeURIComponent(event.id)}`}
            tabIndex={-1}
            aria-hidden="true"
          >
            <EventPhoto
              image={getEventImage(event.category)}
              customSrc={event.coverImage}
              sizes="65px"
            />
          </Link>
          <div className="event-info">
            <Link
              className="event-title"
              href={`/events/${encodeURIComponent(event.id)}`}
            >
              {event.title}
            </Link>
            <div className="event-meta">
              <span>
                {formatDate(event.date)} · {event.time} IST
              </span>
              <span className="event-location">
                <MapPin size={12} />
                {event.location}
              </span>
            </div>
          </div>
          <div className="event-guests">
            <Users size={14} />
            {event.attendees}
            <span>/{event.capacity}</span>
          </div>
          <span className={`status ${event.status.toLowerCase()}`}>
            {event.status}
          </span>
          <EventActions event={event} compact />
        </div>
      ))}
    </div>
  )
}
