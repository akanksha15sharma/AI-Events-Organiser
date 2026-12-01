"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Pencil, Copy, Trash2 } from "lucide-react"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import type { OrganiserEvent } from "@/features/workspace/types"
export function EventActions({
  event,
  compact = false,
}: {
  event: OrganiserEvent
  compact?: boolean
}) {
  const { openEditEvent, duplicateEvent, requestDeleteEvent, hydrated } =
    useWorkspace()
  const router = useRouter()
  const [error, setError] = useState("")
  function duplicate() {
    try {
      const id = duplicateEvent(event.id)
      setError("")
      router.push(`/events/${encodeURIComponent(id)}`)
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Unable to duplicate event."
      )
    }
  }
  return (
    <div className="event-actions-wrap">
      <div className={`event-actions ${compact ? "compact" : ""}`}>
        <button
          className={compact ? "icon-button" : "secondary-button"}
          disabled={!hydrated}
          aria-label={`Edit ${event.title}`}
          title="Edit event"
          onClick={() => openEditEvent(event.id)}
        >
          <Pencil size={16} />
          {!compact && "Edit event"}
        </button>
        <button
          className={compact ? "icon-button" : "secondary-button"}
          disabled={!hydrated}
          aria-label={`Duplicate ${event.title}`}
          title="Duplicate as a fresh draft"
          onClick={duplicate}
        >
          <Copy size={16} />
          {!compact && "Duplicate"}
        </button>
        <button
          className={
            compact
              ? "icon-button delete-action"
              : "secondary-button delete-action"
          }
          disabled={!hydrated}
          aria-label={`Delete ${event.title}`}
          title="Delete event"
          onClick={() => requestDeleteEvent(event.id)}
        >
          <Trash2 size={16} />
          {!compact && "Delete"}
        </button>
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
