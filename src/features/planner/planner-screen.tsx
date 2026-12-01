"use client"
import { useState } from "react"
import { Sparkles, Plus, CalendarDays, ShieldCheck } from "lucide-react"
import { PageHeading } from "@/components/layout/page-heading"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { formatDate } from "@/features/workspace/demo-data"
import { EventPhoto } from "@/components/media/event-photo"
import { getEventImage } from "@/config/event-images"
import { PlannerEditor } from "./planner-editor"
export function PlannerScreen() {
  const {
    events,
    plans,
    hydrated,
    setCreateOpen,
    plannerEventId,
    setPlannerEventId,
  } = useWorkspace()
  const [dirty, setDirty] = useState(false)
  const selected = events.find((event) => event.id === plannerEventId)
  function select(id: string) {
    if (
      id !== plannerEventId &&
      dirty &&
      !window.confirm(
        "Switch events and discard unsaved preview edits? Saved drafts and applied records will remain."
      )
    )
      return
    setPlannerEventId(id)
    setDirty(false)
  }
  return (
    <>
      <PageHeading
        title="An idea is a beautiful place to start."
        description="A planning studio for the moments you want to bring to life. Start with an event, then make every suggestion your own."
        action={
          <button
            className="secondary-button"
            disabled={!hydrated}
            onClick={() => setCreateOpen(true)}
          >
            <Plus size={16} />
            Create event
          </button>
        }
      />
      <div className="info-banner planner-rule-banner">
        <ShieldCheck size={21} />
        <div>
          <strong>Rule-based planning · Not an AI model</strong>
          <p>
            Planner simulation powered by local, transparent rules. Suggestions
            use the event category, venue format, guest count, duration, budget
            and brief keywords. No model, API call or external service is
            involved.
          </p>
        </div>
      </div>
      <div className="planner-event-selector panel">
        <label htmlFor="planner-event">
          <CalendarDays size={18} />
          <span>Plan for an event</span>
        </label>
        <select
          id="planner-event"
          value={selected?.id ?? ""}
          disabled={!hydrated}
          onChange={(event) => select(event.target.value)}
        >
          <option value="">Choose an event from your workspace</option>
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.title} · {formatDate(event.date)}
              {plans.some((plan) => plan.eventId === event.id)
                ? " · Draft saved"
                : ""}
            </option>
          ))}
        </select>
        <span>
          {plans.length} saved {plans.length === 1 ? "draft" : "drafts"}
        </span>
      </div>
      {!hydrated ? (
        <section className="panel empty-state" role="status">
          Loading events and saved planner drafts…
        </section>
      ) : selected ? (
        <PlannerEditor key={selected.id} event={selected} onDirty={setDirty} />
      ) : (
        <section className="planner-event-picker">
          <div className="planner-picker-intro">
            <span className="planner-orb">
              <Sparkles size={33} />
            </span>
            <h2>Every great plan starts with a gathering.</h2>
            <p>
              Pick an event below or create one first. Your brief and edits stay
              separate from the live event until you apply them.
            </p>
          </div>
          {events.length ? (
            <div className="planner-event-card-grid">
              {events.map((event) => (
                <button
                  className="planner-event-pick"
                  key={event.id}
                  onClick={() => select(event.id)}
                >
                  <EventPhoto
                    image={getEventImage(event.category)}
                    customSrc={event.coverImage}
                    sizes="(max-width:700px) 90vw, 30vw"
                  />
                  <div>
                    <span className={`status ${event.status.toLowerCase()}`}>
                      {event.status}
                    </span>
                    <h3>{event.title}</h3>
                    <p>
                      {formatDate(event.date)} · {event.category}
                    </p>
                    <small>
                      {plans.some((plan) => plan.eventId === event.id)
                        ? "Continue saved draft"
                        : "Create a thoughtful plan"}
                    </small>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="panel empty-state">
              <CalendarDays size={32} />
              <h3>A blank canvas, ready for your idea.</h3>
              <p>
                Create your first event to unlock an event-specific planning
                workspace.
              </p>
              <button
                className="primary-button"
                onClick={() => setCreateOpen(true)}
              >
                <Plus size={16} />
                Create your first event
              </button>
            </div>
          )}
        </section>
      )}
    </>
  )
}
