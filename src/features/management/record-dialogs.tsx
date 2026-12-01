"use client"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { X, Users, ListTodo, Wallet, Trash2 } from "lucide-react"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import {
  validateRecord,
  rsvpStatuses,
  priorities,
  taskStatuses,
  expenseCategories,
  paymentStatuses,
} from "@/features/workspace/management-model"
import type {
  RecordDialog,
  RecordInput,
  Attendee,
  Task,
  Expense,
} from "@/features/workspace/types"
function RecordForm({ target }: { target: RecordDialog }) {
  const workspace = useWorkspace()
  const {
    events,
    attendees,
    tasks,
    expenses,
    saveRecord,
    setRecordDialog,
    hydrated,
    now,
  } = workspace
  const [initial] = useState(() =>
    target.kind === "attendee"
      ? attendees.find((item) => item.id === target.id)
      : target.kind === "task"
        ? tasks.find((item) => item.id === target.id)
        : expenses.find((item) => item.id === target.id)
  )
  const guest =
    target.kind === "attendee" ? (initial as Attendee | undefined) : undefined
  const task =
    target.kind === "task" ? (initial as Task | undefined) : undefined
  const expense =
    target.kind === "expense" ? (initial as Expense | undefined) : undefined
  const [rsvp, setRsvp] = useState(guest?.status ?? "Pending"),
    [checkedIn, setCheckedIn] = useState(guest?.checkedIn ?? false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? "")
    const common = { eventId: text("eventId"), notes: text("notes") }
    const input: RecordInput =
      target.kind === "attendee"
        ? {
            ...common,
            name: text("name"),
            email: text("email"),
            phone: text("phone"),
            status: rsvp,
            checkedIn,
          }
        : target.kind === "task"
          ? {
              ...common,
              title: text("title"),
              due: text("due"),
              priority: text("priority") as Task["priority"],
              status: text("status") as "To do" | "In progress" | "Done",
              assignee: text("assignee"),
            }
          : {
              ...common,
              title: text("title"),
              amount: text("amount").trim() ? Number(text("amount")) : NaN,
              date: text("date"),
              category: text("category") as Expense["category"],
              status: text("status") as Expense["status"],
              vendor: text("vendor"),
            }
    const issues = validateRecord(
      target.kind,
      input,
      {
        events,
        attendees,
        tasks,
        expenses,
        plans: workspace.plans,
        profile: workspace.profile,
      },
      target.id
    )
    setErrors(issues)
    if (Object.keys(issues).length) {
      document.getElementById(`record-${Object.keys(issues)[0]}`)?.focus()
      return
    }
    try {
      saveRecord(target.kind, input, target.id, target.revision)
      setRecordDialog(null)
    } catch (problem) {
      setErrors({
        form:
          problem instanceof Error
            ? problem.message
            : "The record could not be saved.",
      })
    }
  }
  const attrs = (name: string) => ({
    id: `record-${name}`,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `record-error-${name}` : undefined,
  })
  const error = (name: string) =>
    errors[name] ? (
      <span className="field-error" id={`record-error-${name}`}>
        {errors[name]}
      </span>
    ) : null
  if (target.id && !initial)
    return (
      <p className="form-error">
        This record is no longer available. Close this dialog and review the
        latest records.
      </p>
    )
  return (
    <form className="record-form" onSubmit={submit} noValidate>
      {errors.form && (
        <p className="form-error" role="alert">
          {errors.form}
        </p>
      )}
      <label>
        Event
        <select
          {...attrs("eventId")}
          name="eventId"
          defaultValue={initial?.eventId ?? target.eventId ?? ""}
        >
          <option value="">Choose an event</option>
          {events.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
        {error("eventId")}
      </label>
      {target.kind === "attendee" ? (
        <>
          <label>
            Guest name
            <input
              {...attrs("name")}
              name="name"
              maxLength={100}
              defaultValue={guest?.name ?? ""}
              autoFocus
              placeholder="e.g. Priya Mehta"
            />
            {error("name")}
          </label>
          <div className="form-grid">
            <label>
              Email
              <input
                {...attrs("email")}
                name="email"
                type="email"
                maxLength={254}
                defaultValue={guest?.email ?? ""}
              />
              {error("email")}
            </label>
            <label>
              Phone · optional
              <input
                {...attrs("phone")}
                name="phone"
                type="tel"
                maxLength={40}
                defaultValue={guest?.phone ?? ""}
              />
              {error("phone")}
            </label>
          </div>
          <label>
            RSVP status
            <select
              {...attrs("status")}
              value={rsvp}
              onChange={(event) => {
                setRsvp(event.target.value as Attendee["status"])
                if (event.target.value !== "Confirmed") setCheckedIn(false)
              }}
            >
              {rsvpStatuses.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
            {error("status")}
          </label>
          <label className="record-check">
            <input
              {...attrs("checkedIn")}
              type="checkbox"
              checked={checkedIn}
              disabled={rsvp !== "Confirmed"}
              onChange={(event) => setCheckedIn(event.target.checked)}
            />
            Checked in at the event{error("checkedIn")}
          </label>
        </>
      ) : (
        <>
          <label>
            {target.kind === "task" ? "Task title" : "Expense description"}
            <input
              {...attrs("title")}
              name="title"
              maxLength={target.kind === "task" ? 300 : 150}
              defaultValue={task?.title ?? expense?.title ?? ""}
              autoFocus
              placeholder={
                target.kind === "task"
                  ? "What needs to happen?"
                  : "e.g. Venue deposit"
              }
            />
            {error("title")}
          </label>
          {target.kind === "task" ? (
            <>
              <div className="form-grid">
                <label>
                  Deadline
                  <input
                    {...attrs("due")}
                    type="date"
                    name="due"
                    defaultValue={task?.due ?? target.due ?? now.slice(0, 10)}
                    min="2000-01-01"
                    max="2100-12-31"
                  />
                  {error("due")}
                </label>
                <label>
                  Priority
                  <select
                    {...attrs("priority")}
                    name="priority"
                    defaultValue={task?.priority ?? "Medium"}
                  >
                    {priorities.map((priority) => (
                      <option key={priority}>{priority}</option>
                    ))}
                  </select>
                  {error("priority")}
                </label>
              </div>
              <div className="form-grid">
                <label>
                  Status
                  <select
                    {...attrs("status")}
                    name="status"
                    defaultValue={
                      task?.status ?? (task?.done ? "Done" : "To do")
                    }
                  >
                    {taskStatuses.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                  {error("status")}
                </label>
                <label>
                  Assignee · optional
                  <input
                    {...attrs("assignee")}
                    name="assignee"
                    maxLength={100}
                    defaultValue={task?.assignee ?? ""}
                    placeholder="Who owns this detail?"
                  />
                  {error("assignee")}
                </label>
              </div>
            </>
          ) : (
            <>
              <div className="form-grid">
                <label>
                  Amount · INR
                  <input
                    {...attrs("amount")}
                    name="amount"
                    type="number"
                    min="0.01"
                    max={100000000}
                    step="0.01"
                    defaultValue={expense?.amount ?? ""}
                  />
                  {error("amount")}
                </label>
                <label>
                  Expense date
                  <input
                    {...attrs("date")}
                    name="date"
                    type="date"
                    defaultValue={expense?.date ?? now.slice(0, 10)}
                    min="2000-01-01"
                    max="2100-12-31"
                  />
                  {error("date")}
                </label>
              </div>
              <div className="form-grid">
                <label>
                  Category
                  <select
                    {...attrs("category")}
                    name="category"
                    defaultValue={expense?.category ?? "Other"}
                  >
                    {expenseCategories.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                  {error("category")}
                </label>
                <label>
                  Payment status
                  <select
                    {...attrs("status")}
                    name="status"
                    defaultValue={expense?.status ?? "Pending"}
                  >
                    {paymentStatuses.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                  {error("status")}
                </label>
              </div>
              <label>
                Vendor · optional
                <input
                  {...attrs("vendor")}
                  name="vendor"
                  maxLength={150}
                  defaultValue={expense?.vendor ?? ""}
                />
                {error("vendor")}
              </label>
              {expense?.isOpeningBalance && (
                <p className="form-note">
                  This opening balance preserves previously recorded spending.
                  You can edit or remove it like any expense.
                </p>
              )}
            </>
          )}
        </>
      )}
      <label>
        Notes · optional
        <textarea
          {...attrs("notes")}
          name="notes"
          rows={3}
          maxLength={2000}
          defaultValue={initial?.notes ?? ""}
        />
        {error("notes")}
      </label>
      <p className="form-note">
        Saved in this browser. No invitations, payment requests or notifications
        are sent.
      </p>
      <div className="dialog-footer">
        <button
          type="button"
          className="secondary-button"
          onClick={() => setRecordDialog(null)}
        >
          Cancel
        </button>
        <button
          className="primary-button"
          disabled={!hydrated || events.length === 0}
          type="submit"
        >
          {target.id ? "Save changes" : `Add ${target.kind}`}
        </button>
      </div>
    </form>
  )
}
export function RecordDialogs() {
  const {
    recordDialog,
    setRecordDialog,
    recordDelete,
    setRecordDelete,
    deleteRecord,
    attendees,
    tasks,
    expenses,
  } = useWorkspace()
  const editor = useRef<HTMLDialogElement>(null),
    confirmation = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState("")
  useEffect(() => {
    if (recordDialog && !editor.current?.open) editor.current?.showModal()
    if (!recordDialog && editor.current?.open) editor.current?.close()
  }, [recordDialog])
  useEffect(() => {
    if (recordDelete && !confirmation.current?.open)
      confirmation.current?.showModal()
    if (!recordDelete && confirmation.current?.open)
      confirmation.current?.close()
  }, [recordDelete])
  const deletedRecord = (
    recordDelete?.kind === "attendee"
      ? attendees
      : recordDelete?.kind === "task"
        ? tasks
        : expenses
  ).find((item) => item.id === recordDelete?.id)
  const deletedLabel = deletedRecord
    ? "name" in deletedRecord
      ? deletedRecord.name
      : deletedRecord.title
    : "This record is no longer available"
  const Icon =
    recordDialog?.kind === "attendee"
      ? Users
      : recordDialog?.kind === "task"
        ? ListTodo
        : Wallet
  return (
    <>
      <dialog
        ref={editor}
        className="event-dialog record-editor"
        aria-labelledby="record-dialog-title"
        onCancel={() => setRecordDialog(null)}
        onClose={() => setRecordDialog(null)}
      >
        <div className="dialog-header">
          <span className="feature-icon">
            <Icon size={22} />
          </span>
          <button
            className="icon-button"
            aria-label="Close record form"
            onClick={() => setRecordDialog(null)}
          >
            <X size={20} />
          </button>
        </div>
        <h2 id="record-dialog-title">
          {recordDialog?.id
            ? "Refine the details."
            : recordDialog?.kind === "attendee"
              ? "Make room for good company."
              : recordDialog?.kind === "task"
                ? "One little step forward."
                : "Every detail, accounted for."}
        </h2>
        {recordDialog && (
          <RecordForm
            key={`${recordDialog.kind}-${recordDialog.id ?? "new"}-${recordDialog.revision ?? 0}`}
            target={recordDialog}
          />
        )}
      </dialog>
      <dialog
        ref={confirmation}
        className="event-dialog"
        aria-labelledby="record-delete-title"
        onCancel={() => {
          setRecordDelete(null)
          setError("")
        }}
        onClose={() => {
          setRecordDelete(null)
          setError("")
        }}
      >
        <div className="dialog-header">
          <span className="feature-icon danger-icon">
            <Trash2 size={21} />
          </span>
          <button
            className="icon-button"
            aria-label="Cancel deletion"
            onClick={() => setRecordDelete(null)}
          >
            <X size={20} />
          </button>
        </div>
        <h2 id="record-delete-title">
          Remove this {recordDelete?.kind ?? "record"}?
        </h2>
        <p>
          <strong>{deletedLabel}.</strong> This cannot be undone. The parent
          event stays in your workspace; its registration, progress or spending
          totals will be recalculated.
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-footer">
          <button
            className="secondary-button"
            onClick={() => setRecordDelete(null)}
          >
            Keep record
          </button>
          <button
            className="danger-button"
            disabled={!deletedRecord}
            onClick={() => {
              if (!recordDelete) return
              try {
                deleteRecord(recordDelete)
                setError("")
              } catch (problem) {
                setError(
                  problem instanceof Error
                    ? problem.message
                    : "Unable to delete record."
                )
              }
            }}
          >
            Remove record
          </button>
        </div>
      </dialog>
    </>
  )
}
