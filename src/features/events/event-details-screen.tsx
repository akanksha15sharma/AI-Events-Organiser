"use client"
import Link from "next/link"
import { useParams } from "next/navigation"
import {
  CalendarDays,
  MapPin,
  Clock,
  Users,
  Wallet,
  CheckCircle,
  Plus,
} from "lucide-react"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { formatDate, formatMoney } from "@/features/workspace/demo-data"
import { EventPhoto } from "@/components/media/event-photo"
import { getEventImage } from "@/config/event-images"
import { AppliedEventPlan } from "@/features/planner/applied-plan"
import { EventActions } from "./event-actions"
export function EventDetailsScreen() {
  const { eventId } = useParams<{ eventId: string }>()
  const { events, tasks, attendees, hydrated, setCreateOpen } = useWorkspace()
  if (!hydrated)
    return (
      <section className="panel detail-loading" role="status">
        <h1>Loading your event…</h1>
        <p>Reading this browser’s saved workspace.</p>
      </section>
    )
  const event = events.find((item) => item.id === eventId)
  if (!event)
    return (
      <section className="panel empty-state">
        <CalendarDays size={36} />
        <h1>This event isn’t in this workspace</h1>
        <p>
          It may have been deleted, or the link belongs to a different browser
          or device. Browser records are not shared through the URL.
        </p>
        <div className="missing-event-actions">
          <Link href="/events" className="secondary-button">
            Back to events
          </Link>
          <button
            className="primary-button"
            onClick={() => setCreateOpen(true)}
          >
            <Plus size={16} />
            Create an event
          </button>
        </div>
      </section>
    )
  const linkedTasks = tasks.filter((task) => task.eventId === event.id),
    linkedAttendees = attendees.filter((person) => person.eventId === event.id)
  const remaining = (event.budget ?? 0) - (event.spent ?? 0),
    completed = linkedTasks.filter((task) => task.done).length
  return (
    <>
      <div className="detail-breadcrumb">
        <Link href="/events">All events</Link>
        <span>/</span>
        <span>{event.category}</span>
      </div>
      <section className="detail-hero panel">
        <div className="detail-cover">
          <EventPhoto
            image={getEventImage(event.category)}
            customSrc={event.coverImage}
            sizes="(max-width:760px) 95vw, 80vw"
            preload
          />
          <span className={`status ${event.status.toLowerCase()}`}>
            {event.status}
          </span>
        </div>
        <div className="detail-heading">
          <div>
            <span className="eyebrow">YOUR EVENT, THOUGHTFULLY PLANNED</span>
            <h1>{event.title}</h1>
            <p>
              <CalendarDays size={16} />
              {formatDate(event.date, {
                day: "numeric",
                month: "long",
                year: "numeric",
                weekday: "long",
              })}
              <span>·</span>
              <Clock size={16} />
              {event.time}
              {event.endTime ? ` – ${event.endTime}` : ""} IST
            </p>
          </div>
          <EventActions event={event} />
        </div>
      </section>
      <div className="detail-stat-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span>Registered</span>
            <Users size={19} />
          </div>
          <strong className="stat-value">
            {event.attendees}
            <small> / {event.capacity}</small>
          </strong>
          <p className="muted">
            {event.capacity - event.attendees} spaces remaining
          </p>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span>Allocated</span>
            <Wallet size={19} />
          </div>
          <strong className="stat-value">
            {formatMoney(event.budget ?? 0)}
          </strong>
          <p className="muted">{formatMoney(event.spent ?? 0)} spent</p>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span>Budget remaining</span>
            <Wallet size={19} />
          </div>
          <strong
            className={`stat-value ${remaining < 0 ? "over-budget" : ""}`}
          >
            {formatMoney(remaining)}
          </strong>
          <p className="muted">
            {remaining < 0
              ? "Over allocated budget"
              : "A little breathing room"}
          </p>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span>Linked tasks</span>
            <CheckCircle size={19} />
          </div>
          <strong className="stat-value">
            {completed}/{linkedTasks.length}
          </strong>
          <p className="muted">Tasks completed</p>
        </div>
      </div>
      <div className="detail-content-grid">
        <section className="panel">
          <div className="panel-heading">
            <h2>About this gathering</h2>
          </div>
          <div className="detail-body">
            <p className="event-description">
              {event.description ||
                "No description yet. Edit this event to add its purpose, agenda and the details your guests should know."}
            </p>
            <div className="detail-venue">
              <MapPin size={19} />
              <div>
                <strong>Venue or online location</strong>
                <p>{event.location}</p>
              </div>
            </div>
            <p className="form-note">
              Times use Asia/Kolkata (IST). No invitations, bookings or payments
              are sent by this frontend workspace.
            </p>
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <h2>People & planning</h2>
          </div>
          <div className="detail-body">
            <h3>{linkedAttendees.length} linked guest profiles</h3>
            <p className="muted">
              Confirmed profiles contribute to registrations. Older unlisted
              registrations remain as a preserved balance.
            </p>
            {linkedAttendees.slice(0, 4).map((person) => (
              <div className="linked-item" key={person.id}>
                <span className="avatar person-0">{person.initials}</span>
                <div>
                  <strong>{person.name}</strong>
                  <small>{person.status}</small>
                </div>
              </div>
            ))}
            {linkedTasks.map((task) => (
              <div className="linked-item" key={task.id}>
                <CheckCircle size={17} />
                <span>
                  {task.title}
                  <small>
                    {task.done ? "Completed" : "To do"} · Due{" "}
                    {formatDate(task.due)}
                  </small>
                </span>
              </div>
            ))}
            {!linkedTasks.length && !linkedAttendees.length && (
              <p className="detail-empty">
                No linked profiles or tasks yet. Duplicate events start with a
                clean guest list and checklist.
              </p>
            )}
            <div className="detail-related-links">
              <Link href="/attendees">Guest directory</Link>
              <Link href="/tasks">Planning checklist</Link>
            </div>
          </div>
        </section>
      </div>
      <AppliedEventPlan event={event} />
      <p className="record-meta">
        Last updated{" "}
        {event.updatedAt
          ? new Date(event.updatedAt).toLocaleString("en-GB", {
              timeZone: "Asia/Kolkata",
            })
          : "not recorded"}{" "}
        IST · Revision {event.revision ?? 1} · Stored on this browser
      </p>
    </>
  )
}
