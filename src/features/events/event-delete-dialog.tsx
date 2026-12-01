"use client"
import { useEffect, useRef, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Trash2, X } from "lucide-react"
import { useWorkspace } from "@/features/workspace/workspace-provider"
export function EventDeleteDialog() {
  const {
    events,
    tasks,
    attendees,
    expenses,
    deleteId,
    setDeleteId,
    deleteEvent,
  } = useWorkspace()
  const dialog = useRef<HTMLDialogElement>(null)
  const router = useRouter()
  const pathname = usePathname()
  const [error, setError] = useState("")
  const event = events.find((item) => item.id === deleteId)
  useEffect(() => {
    if (deleteId && !dialog.current?.open) dialog.current?.showModal()
    if (!deleteId && dialog.current?.open) dialog.current?.close()
  }, [deleteId])
  function confirm() {
    if (!deleteId) return
    try {
      deleteEvent(deleteId)
      setError("")
      if (pathname === `/events/${deleteId}`) router.replace("/events")
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Unable to delete this event."
      )
    }
  }
  return (
    <dialog
      ref={dialog}
      className="event-dialog"
      aria-labelledby="delete-event-title"
      onCancel={() => {
        setDeleteId(null)
        setError("")
      }}
      onClose={() => {
        setDeleteId(null)
        setError("")
      }}
    >
      <div className="dialog-header">
        <span className="feature-icon danger-icon">
          <Trash2 size={22} />
        </span>
        <button
          className="icon-button"
          aria-label="Cancel deletion"
          onClick={() => setDeleteId(null)}
        >
          <X size={20} />
        </button>
      </div>
      <h2 id="delete-event-title">Delete this event?</h2>
      {event ? (
        <>
          <p>
            <strong>{event.title}</strong> will be removed from this browser’s
            workspace, together with{" "}
            {tasks.filter((task) => task.eventId === event.id).length} linked
            tasks and{" "}
            {attendees.filter((person) => person.eventId === event.id).length}{" "}
            attendee profiles and{" "}
            {expenses.filter((item) => item.eventId === event.id).length}{" "}
            expenses.
          </p>
          <p className="muted">
            Other events are unchanged. This cannot be undone. You can duplicate
            the event first to keep a draft.
          </p>
        </>
      ) : (
        <p>
          This event no longer exists. Close this dialog to review the latest
          records.
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="dialog-footer">
        <button className="secondary-button" onClick={() => setDeleteId(null)}>
          Keep event
        </button>
        <button className="danger-button" disabled={!event} onClick={confirm}>
          <Trash2 size={15} />
          Delete event
        </button>
      </div>
    </dialog>
  )
}
