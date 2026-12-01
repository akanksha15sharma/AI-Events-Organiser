"use client"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { CalendarPlus, X, ImagePlus, Trash2 } from "lucide-react"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { categories } from "@/features/workspace/demo-data"
import { statuses, validateEvent } from "@/features/workspace/workspace-model"
import type {
  EventInput,
  EventCategory,
  EventStatus,
} from "@/features/workspace/types"
import { prepareCover } from "./cover-image"
import { EventPhoto } from "@/components/media/event-photo"
import { getEventImage } from "@/config/event-images"

function EventForm() {
  const {
    createDefaults: defaults,
    editingId,
    setCreateOpen,
    addEvent,
    updateEvent,
    hydrated,
  } = useWorkspace()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [cover, setCover] = useState(defaults.coverImage ?? "")
  const [processing, setProcessing] = useState(false)
  const upload = useRef(0)
  useEffect(
    () => () => {
      upload.current++
    },
    []
  )
  async function chooseFile(file?: File) {
    if (!file) return
    const request = ++upload.current
    setProcessing(true)
    setErrors((current) => ({ ...current, coverImage: "" }))
    try {
      const result = await prepareCover(file)
      if (request === upload.current) setCover(result)
    } catch (error) {
      if (request === upload.current)
        setErrors((current) => ({
          ...current,
          coverImage:
            error instanceof Error
              ? error.message
              : "Unable to use this image.",
        }))
    } finally {
      if (request === upload.current) setProcessing(false)
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (processing) return
    const data = new FormData(event.currentTarget)
    const number = (name: string) =>
      String(data.get(name) ?? "").trim() === "" ? NaN : Number(data.get(name))
    const input: EventInput = {
      title: String(data.get("title")),
      category: data.get("category") as EventCategory,
      date: String(data.get("date")),
      time: String(data.get("time")),
      endTime: String(data.get("endTime") || ""),
      location: String(data.get("location")),
      description: String(data.get("description") || ""),
      capacity: number("capacity"),
      attendees: number("attendees"),
      status: data.get("status") as EventStatus,
      budget: number("budget"),
      spent: number("spent"),
      coverImage: cover || undefined,
    }
    const issues = validateEvent(input)
    setErrors(issues)
    if (Object.keys(issues).length) {
      document.getElementById(`event-${Object.keys(issues)[0]}`)?.focus()
      return
    }
    try {
      if (editingId) updateEvent(editingId, input)
      else addEvent(input)
      setCreateOpen(false)
    } catch (error) {
      setErrors({
        form:
          error instanceof Error
            ? error.message
            : "The event could not be saved.",
      })
    }
  }
  const fieldError = (name: string) =>
    errors[name] ? (
      <span className="field-error" id={`error-${name}`}>
        {errors[name]}
      </span>
    ) : null
  const attrs = (name: string) => ({
    id: `event-${name}`,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `error-${name}` : undefined,
  })
  return (
    <form onSubmit={submit} className="event-form" noValidate>
      {errors.form && (
        <p className="form-error" role="alert">
          {errors.form}
        </p>
      )}
      <label>
        Event name
        <input
          name="title"
          {...attrs("title")}
          defaultValue={defaults.title ?? ""}
          maxLength={100}
          required
          autoFocus
          placeholder="Give your gathering a name"
        />
        {fieldError("title")}
      </label>
      <label>
        Description
        <textarea
          name="description"
          {...attrs("description")}
          defaultValue={defaults.description ?? ""}
          maxLength={3000}
          rows={3}
          placeholder="The purpose, agenda and details people should know."
        />
        {fieldError("description")}
      </label>
      <div className="form-grid">
        <label>
          Category
          <select
            name="category"
            {...attrs("category")}
            defaultValue={defaults.category ?? "Conference"}
          >
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
          {fieldError("category")}
        </label>
        <label>
          Status
          <select
            name="status"
            {...attrs("status")}
            defaultValue={defaults.status ?? "Draft"}
          >
            {statuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
          {fieldError("status")}
        </label>
      </div>
      <div className="form-grid">
        <label>
          Date
          <input
            name="date"
            type="date"
            {...attrs("date")}
            min="2000-01-01"
            max="2100-12-31"
            required
            defaultValue={defaults.date ?? ""}
          />
          {fieldError("date")}
        </label>
        <label>
          Start time · IST
          <input
            name="time"
            type="time"
            {...attrs("time")}
            required
            defaultValue={defaults.time ?? "09:00"}
          />
          {fieldError("time")}
        </label>
      </div>
      <label>
        End time · IST <span className="muted">Optional, same day</span>
        <input
          name="endTime"
          type="time"
          {...attrs("endTime")}
          defaultValue={defaults.endTime ?? ""}
        />
        {fieldError("endTime")}
      </label>
      <label>
        Venue or online location
        <input
          name="location"
          {...attrs("location")}
          required
          defaultValue={defaults.location ?? ""}
          maxLength={160}
          placeholder="Venue, city or meeting information"
        />
        {fieldError("location")}
      </label>
      <div className="form-grid">
        <label>
          Capacity
          <input
            name="capacity"
            type="number"
            {...attrs("capacity")}
            min={1}
            max={100000}
            step={1}
            defaultValue={defaults.capacity ?? 50}
          />
          {fieldError("capacity")}
        </label>
        <label>
          Registered count
          <input
            name="attendees"
            type="number"
            {...attrs("attendees")}
            min={0}
            step={1}
            defaultValue={defaults.attendees ?? 0}
          />
          {fieldError("attendees")}
        </label>
      </div>
      <p className="form-note">
        Registration totals include confirmed profiles plus an unlisted balance.
        Confirmed profile changes adjust this total. Manage individual RSVPs in
        Attendees.
      </p>
      <div className="form-grid">
        <label>
          Allocated budget · INR
          <input
            name="budget"
            type="number"
            {...attrs("budget")}
            min={0}
            max={100000000}
            step="0.01"
            defaultValue={defaults.budget ?? 0}
          />
          {fieldError("budget")}
        </label>
        <label>
          Spent · INR
          <input
            name="spent"
            type="number"
            {...attrs("spent")}
            min={0}
            max={100000000}
            step="0.01"
            defaultValue={defaults.spent ?? 0}
          />
          {fieldError("spent")}
        </label>
      </div>
      <fieldset className="cover-field">
        <legend>Event cover</legend>
        <div className="cover-form-preview">
          <EventPhoto
            image={getEventImage(defaults.category ?? "Conference")}
            customSrc={cover || undefined}
            sizes="480px"
          />
        </div>
        <label className="secondary-button cover-upload">
          <ImagePlus size={16} />
          Choose a cover
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label="Upload event cover"
            onChange={(event) => {
              void chooseFile(event.target.files?.[0])
              event.target.value = ""
            }}
          />
        </label>
        {cover && (
          <button
            className="text-button"
            type="button"
            onClick={() => {
              upload.current++
              setProcessing(false)
              setCover("")
            }}
          >
            <Trash2 size={14} />
            Use category image
          </button>
        )}
        <p className="form-note">
          JPEG, PNG or WebP · up to 5 MB. Resized locally for browser storage;
          never uploaded to a server.
        </p>
        {processing && (
          <p role="status" className="muted">
            Preparing your cover…
          </p>
        )}
        {errors.coverImage && (
          <p className="field-error" role="alert">
            {errors.coverImage}
          </p>
        )}
      </fieldset>
      <p className="form-note">
        Saved on this browser/device. Storage warnings appear if saving is
        blocked or full.
      </p>
      <div className="dialog-footer">
        <button
          type="button"
          className="secondary-button"
          onClick={() => setCreateOpen(false)}
        >
          Cancel
        </button>
        <button
          className="primary-button"
          type="submit"
          disabled={!hydrated || processing}
        >
          {editingId ? "Save changes" : "Create event"}
        </button>
      </div>
    </form>
  )
}
export function CreateEventDialog() {
  const { createOpen, setCreateOpen, editingId, createDefaults } =
    useWorkspace()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (createOpen && !dialog.current?.open) dialog.current?.showModal()
    if (!createOpen && dialog.current?.open) dialog.current?.close()
  }, [createOpen])
  return (
    <dialog
      ref={dialog}
      className="event-dialog event-editor"
      aria-labelledby="create-event-title"
      onCancel={() => setCreateOpen(false)}
      onClose={() => setCreateOpen(false)}
    >
      <div className="dialog-header">
        <span className="feature-icon">
          <CalendarPlus size={22} />
        </span>
        <button
          className="icon-button"
          aria-label="Close event form"
          onClick={() => setCreateOpen(false)}
        >
          <X size={20} />
        </button>
      </div>
      <h2 id="create-event-title">
        {editingId ? "Refine the little details." : "Make something memorable."}
      </h2>
      <p className="muted">
        {editingId
          ? "Keep the plan clear, current and completely yours."
          : "Start with the essentials. Bring the rest to life."}
      </p>
      {createOpen && (
        <EventForm
          key={`${editingId ?? "new"}-${JSON.stringify(createDefaults)}`}
        />
      )}
    </dialog>
  )
}
