"use client"
import { useRef, useState } from "react"
import Link from "next/link"
import {
  Plus,
  Trash2,
  Clock,
  ListTodo,
  Wallet,
  CheckSquare,
  Check,
  Sparkles,
  Save,
  RotateCcw,
  CheckCircle2,
  X,
  ShieldCheck,
} from "lucide-react"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { formatDate, formatMoney } from "@/features/workspace/demo-data"
import {
  priorities,
  expenseCategories,
} from "@/features/workspace/management-model"
import {
  generatePlan,
  plannerInputFromEvent,
  plannerAvailableBudget,
  validatePlannerInput,
  reviewPlan,
  planRecordExists,
  toMinutes,
  toTime,
} from "./planner-model"
import { validTime } from "./planner-schema"
import type {
  PlannerPlan,
  PlannerInput,
  ApplyPlanOptions,
} from "./planner-types"
import type { OrganiserEvent, Expense, Task } from "@/features/workspace/types"
import { EventPhoto } from "@/components/media/event-photo"
import { getEventImage } from "@/config/event-images"
export function PlannerEditor({
  event,
  onDirty,
}: {
  event: OrganiserEvent
  onDirty: (dirty: boolean) => void
}) {
  const workspace = useWorkspace()
  const { plans, expenses, savePlan, applyPlan } = workspace
  const saved = plans.find((plan) => plan.eventId === event.id)
  const [draft, setDraft] = useState<PlannerPlan | null>(saved ?? null)
  const [input, setInput] = useState<PlannerInput>(
    () => saved?.input ?? plannerInputFromEvent(event)
  )
  const [tab, setTab] = useState("Schedule"),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [message, setMessage] = useState(""),
    [dirty, setDirty] = useState(false)
  const [options, setOptions] = useState<ApplyPlanOptions>({
    saveEventPlan: true,
    addTasks: true,
    addEstimates: true,
    updateBudget: false,
  })
  const reviewDialog = useRef<HTMLDialogElement>(null)
  function markDirty() {
    setDirty(true)
    onDirty(true)
    setMessage("")
  }
  function patch(change: Partial<PlannerPlan>) {
    if (draft) {
      setDraft({ ...draft, ...change })
      markDirty()
    }
  }
  function generate() {
    const issues = validatePlannerInput(input, event)
    setErrors(issues)
    if (Object.keys(issues).length) {
      document.getElementById(`planner-${Object.keys(issues)[0]}`)?.focus()
      return
    }
    if (
      draft &&
      dirty &&
      !window.confirm(
        "Regenerate the preview? Unsaved schedule and suggestion edits will be replaced. Existing workspace tasks and expenses will be preserved."
      )
    )
      return
    try {
      const plan = generatePlan(
        event,
        input,
        expenses,
        crypto.randomUUID(),
        new Date().toISOString(),
        draft ?? saved
      )
      setDraft(plan)
      setErrors({})
      markDirty()
      setMessage(
        "Preview generated using local rules. Review and edit each section before applying."
      )
    } catch (problem) {
      setErrors({
        form:
          problem instanceof Error
            ? problem.message
            : "Unable to generate a plan.",
      })
    }
  }
  function save() {
    if (!draft) return
    try {
      const plan = savePlan(draft)
      setDraft(plan)
      setDirty(false)
      onDirty(false)
      setErrors({})
      setMessage(
        "Draft updated in your workspace. The event’s applied plan is unchanged."
      )
    } catch (problem) {
      setErrors({
        form:
          problem instanceof Error ? problem.message : "Unable to save draft.",
      })
    }
  }
  function reset() {
    if (
      dirty &&
      !window.confirm(
        "Discard unsaved preview edits and load the latest saved draft?"
      )
    )
      return
    setDraft(saved ?? null)
    setInput(saved?.input ?? plannerInputFromEvent(event))
    setDirty(false)
    onDirty(false)
    setErrors({})
    setMessage("")
  }
  function openReview() {
    if (!draft) return
    try {
      reviewPlan({ ...workspace, profile: workspace.profile }, draft, options)
      setErrors({})
      reviewDialog.current?.showModal()
    } catch (problem) {
      setErrors({
        form:
          problem instanceof Error
            ? problem.message
            : "Review the plan before applying.",
      })
    }
  }
  function confirm() {
    if (!draft) return
    try {
      const result = reviewPlan(
        { ...workspace, profile: workspace.profile },
        draft,
        options
      )
      const plan = applyPlan(draft, options)
      setDraft(plan)
      setDirty(false)
      onDirty(false)
      setErrors({})
      setMessage(
        `Plan applied: ${result.tasks.length} new tasks and ${result.estimates.length} new pending estimates. Existing records were preserved.`
      )
      reviewDialog.current?.close()
    } catch (problem) {
      setErrors({
        form:
          problem instanceof Error
            ? problem.message
            : "The plan could not be applied.",
      })
    }
  }
  function addSlot() {
    if (!draft) return
    const start = Math.max(
      toMinutes(event.time),
      ...draft.schedule
        .filter((item) => validTime(item.end))
        .map((item) => toMinutes(item.end))
    )
    const end = Math.min(start + 15, toMinutes(event.endTime ?? "23:59"))
    if (end <= start) {
      setErrors({
        form: "There is no free time after the last slot. Adjust existing slots before adding another.",
      })
      return
    }
    patch({
      schedule: [
        ...draft.schedule,
        {
          id: crypto.randomUUID(),
          title: "New activity",
          start: toTime(start),
          end: toTime(end),
          notes: "",
        },
      ],
    })
  }
  const available = plannerAvailableBudget(event, expenses, input.budget)
  const existingTasks = draft
    ? draft.tasks.filter((item) =>
        planRecordExists({ ...workspace }, "task", draft.id, item.id)
      ).length
    : 0
  const existingEstimates = draft
    ? draft.estimates.filter((item) =>
        planRecordExists({ ...workspace }, "expense", draft.id, item.id)
      ).length
    : 0
  const newTasks =
    draft?.tasks.filter(
      (item) =>
        item.selected &&
        !planRecordExists({ ...workspace }, "task", draft.id, item.id)
    ) ?? []
  const newEstimates =
    draft?.estimates.filter(
      (item) =>
        item.selected &&
        !planRecordExists({ ...workspace }, "expense", draft.id, item.id)
    ) ?? []
  const estimateTotal =
    newEstimates.reduce((sum, item) => sum + Math.round(item.amount * 100), 0) /
    100
  const completed = draft?.checklist.filter((item) => item.done).length ?? 0
  const stale = Boolean(
    draft && draft.sourceEventRevision !== (event.revision ?? 1)
  )
  const tabs = [
    { label: "Schedule", icon: Clock, count: draft?.schedule.length ?? 0 },
    { label: "Tasks", icon: ListTodo, count: draft?.tasks.length ?? 0 },
    { label: "Budget", icon: Wallet, count: draft?.estimates.length ?? 0 },
    {
      label: "Checklist",
      icon: CheckSquare,
      count: draft?.checklist.length ?? 0,
    },
  ]
  const inputField = (name: keyof PlannerInput) => ({
    id: `planner-${name}`,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `planner-error-${name}` : undefined,
  })
  const fieldError = (name: string) =>
    errors[name] ? (
      <span className="field-error" id={`planner-error-${name}`}>
        {errors[name]}
      </span>
    ) : null
  return (
    <>
      <div className="planner-event-banner">
        <EventPhoto
          image={getEventImage(event.category)}
          customSrc={event.coverImage}
          sizes="300px"
        />
        <div>
          <span className="landing-label">
            {event.category} · {event.status}
          </span>
          <h2>{event.title}</h2>
          <p>
            {formatDate(event.date, {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}{" "}
            · {event.time}
            {event.endTime ? ` – ${event.endTime}` : ""} IST · {event.location}
          </p>
          <Link href={`/events/${encodeURIComponent(event.id)}`}>
            View event details
          </Link>
        </div>
        <span className="planner-rule-stamp">
          <ShieldCheck size={19} />
          Local rules
          <br />
          No AI model
        </span>
      </div>
      <div className="planner-studio-grid">
        <aside className="panel planner-brief-panel">
          <div className="panel-heading">
            <div>
              <h2>Give your idea a little direction</h2>
              <p>These inputs shape the rules and suggestions.</p>
            </div>
          </div>
          <form
            className="planner-studio-form"
            onSubmit={(submit) => {
              submit.preventDefault()
              generate()
            }}
            noValidate
          >
            <label>
              Purpose & preferences
              <textarea
                {...inputField("brief")}
                rows={5}
                maxLength={1000}
                value={input.brief}
                onChange={(change) =>
                  setInput({ ...input, brief: change.target.value })
                }
                placeholder="Mention accessibility, sustainability or the experience you want."
              />
              {fieldError("brief")}
            </label>
            <div className="form-grid">
              <label>
                Planning guest count
                <input
                  {...inputField("guests")}
                  type="number"
                  min={Math.max(1, event.attendees)}
                  max={event.capacity}
                  value={Number.isFinite(input.guests) ? input.guests : ""}
                  onChange={(change) =>
                    setInput({
                      ...input,
                      guests:
                        change.target.value === ""
                          ? NaN
                          : Number(change.target.value),
                    })
                  }
                />
                {fieldError("guests")}
              </label>
              <label>
                Duration · minutes
                <input
                  {...inputField("duration")}
                  type="number"
                  min={30}
                  max={720}
                  value={Number.isFinite(input.duration) ? input.duration : ""}
                  onChange={(change) =>
                    setInput({
                      ...input,
                      duration:
                        change.target.value === ""
                          ? NaN
                          : Number(change.target.value),
                    })
                  }
                />
                {fieldError("duration")}
              </label>
            </div>
            <label>
              Proposed allocation · INR
              <input
                {...inputField("budget")}
                type="number"
                min={0}
                max={100000000}
                step="0.01"
                value={Number.isFinite(input.budget) ? input.budget : ""}
                onChange={(change) =>
                  setInput({
                    ...input,
                    budget:
                      change.target.value === ""
                        ? NaN
                        : Number(change.target.value),
                  })
                }
              />
              {fieldError("budget")}
            </label>
            <label>
              Planning approach
              <select
                {...inputField("style")}
                value={input.style}
                onChange={(change) =>
                  setInput({
                    ...input,
                    style: change.target.value as PlannerInput["style"],
                  })
                }
              >
                <option>Balanced</option>
                <option>Experience-first</option>
                <option>Lean</option>
              </select>
              {fieldError("style")}
            </label>
            <div className="planner-context-note">
              <strong>{formatMoney(available)} uncommitted</strong>
              <p>
                After recorded spending and pending expenses. Estimates divide
                this remaining amount, not money already committed.
              </p>
            </div>
            <button className="primary-button full-width" type="submit">
              <Sparkles size={17} />
              {draft ? "Regenerate preview" : "Generate event plan"}
            </button>
            <p className="form-note">
              Changing the brief does not alter the current draft until you
              generate again. Suggestions are deterministic, not AI output or
              vendor quotes.
            </p>
          </form>
        </aside>
        <section className="planner-draft-area">
          {draft ? (
            <>
              <div className="planner-preview-heading">
                <div>
                  <span className="landing-label">
                    YOUR EDITABLE PLANNING CANVAS
                  </span>
                  <h2>A starting point. Make it yours.</h2>
                  <p>
                    {dirty
                      ? "Unsaved preview edits"
                      : draft.appliedAt
                        ? "Applied plan · editable draft ready"
                        : "Saved draft"}{" "}
                    · {draft.tasks.length} task suggestions · {completed}/
                    {draft.checklist.length} checklist steps
                  </p>
                </div>
                <div className="planner-draft-buttons">
                  <button className="secondary-button" onClick={reset}>
                    <RotateCcw size={15} />
                    Reset preview
                  </button>
                  <button className="secondary-button" onClick={save}>
                    <Save size={15} />
                    Save draft
                  </button>
                </div>
              </div>
              <div className="planner-signals" aria-label="Rules used">
                {draft.signals.map((signal) => (
                  <span key={signal}>
                    <Check size={12} />
                    {signal}
                  </span>
                ))}
              </div>
              {stale && (
                <p className="form-error" role="status">
                  This event has changed. Regenerate with the latest event
                  context before applying; existing tasks and expenses will be
                  preserved.
                </p>
              )}
              <div className="planner-summary-strip">
                <div>
                  <Clock size={17} />
                  <strong>{draft.schedule.length}</strong>
                  <span>schedule slots</span>
                </div>
                <div>
                  <ListTodo size={17} />
                  <strong>{newTasks.length}</strong>
                  <span>new tasks selected</span>
                </div>
                <div>
                  <Wallet size={17} />
                  <strong>{formatMoney(estimateTotal)}</strong>
                  <span>new pending estimates</span>
                </div>
              </div>
              <div className="panel planner-canvas">
                <div
                  className="planner-studio-tabs"
                  role="tablist"
                  aria-label="Plan sections"
                >
                  {tabs.map(({ label, icon: Icon, count }, index) => (
                    <button
                      key={label}
                      id={`planner-tab-${label}`}
                      role="tab"
                      aria-selected={tab === label}
                      aria-controls="planner-section"
                      tabIndex={tab === label ? 0 : -1}
                      onClick={() => setTab(label)}
                      onKeyDown={(key) => {
                        if (
                          key.key === "ArrowLeft" ||
                          key.key === "ArrowRight"
                        ) {
                          key.preventDefault()
                          const next =
                            tabs[
                              (index +
                                (key.key === "ArrowRight"
                                  ? 1
                                  : tabs.length - 1)) %
                                tabs.length
                            ].label
                          setTab(next)
                          document
                            .getElementById(`planner-tab-${next}`)
                            ?.focus()
                        }
                      }}
                    >
                      <Icon size={16} />
                      {label}
                      <span>{count}</span>
                    </button>
                  ))}
                </div>
                <div
                  className="planner-section-content"
                  id="planner-section"
                  role="tabpanel"
                  aria-labelledby={`planner-tab-${tab}`}
                  tabIndex={0}
                >
                  {tab === "Schedule" && (
                    <>
                      <div className="planner-section-intro">
                        <div>
                          <h3>Give the day its own rhythm.</h3>
                          <p>
                            Edit times, activities and notes. Slots must not
                            overlap or leave this event’s time window.
                          </p>
                        </div>
                        <button
                          className="text-button"
                          disabled={draft.schedule.length >= 50}
                          onClick={addSlot}
                        >
                          <Plus size={15} />
                          Add slot
                        </button>
                      </div>
                      <ol className="editable-agenda">
                        {draft.schedule.map((slot, index) => (
                          <li key={slot.id}>
                            <div className="schedule-rail">
                              <span>{index + 1}</span>
                              <i />
                            </div>
                            <div className="schedule-edit-card">
                              <div className="schedule-edit-top">
                                <label>
                                  Starts
                                  <input
                                    type="time"
                                    aria-label={`Start time for ${slot.title}`}
                                    value={slot.start}
                                    onChange={(change) =>
                                      patch({
                                        schedule: draft.schedule.map((item) =>
                                          item.id === slot.id
                                            ? {
                                                ...item,
                                                start: change.target.value,
                                              }
                                            : item
                                        ),
                                      })
                                    }
                                  />
                                </label>
                                <label>
                                  Ends
                                  <input
                                    type="time"
                                    aria-label={`End time for ${slot.title}`}
                                    value={slot.end}
                                    onChange={(change) =>
                                      patch({
                                        schedule: draft.schedule.map((item) =>
                                          item.id === slot.id
                                            ? {
                                                ...item,
                                                end: change.target.value,
                                              }
                                            : item
                                        ),
                                      })
                                    }
                                  />
                                </label>
                                <button
                                  className="icon-button delete-action"
                                  aria-label={`Remove ${slot.title} from schedule`}
                                  onClick={() =>
                                    patch({
                                      schedule: draft.schedule.filter(
                                        (item) => item.id !== slot.id
                                      ),
                                    })
                                  }
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                              <label>
                                Activity
                                <input
                                  value={slot.title}
                                  maxLength={150}
                                  aria-label={`Schedule activity ${index + 1}`}
                                  onChange={(change) =>
                                    patch({
                                      schedule: draft.schedule.map((item) =>
                                        item.id === slot.id
                                          ? {
                                              ...item,
                                              title: change.target.value,
                                            }
                                          : item
                                      ),
                                    })
                                  }
                                />
                              </label>
                              <label>
                                Host notes
                                <textarea
                                  rows={2}
                                  maxLength={1000}
                                  value={slot.notes}
                                  aria-label={`Notes for schedule activity ${index + 1}`}
                                  onChange={(change) =>
                                    patch({
                                      schedule: draft.schedule.map((item) =>
                                        item.id === slot.id
                                          ? {
                                              ...item,
                                              notes: change.target.value,
                                            }
                                          : item
                                      ),
                                    })
                                  }
                                />
                              </label>
                            </div>
                          </li>
                        ))}
                      </ol>
                      {!draft.schedule.length && (
                        <p className="planner-inline-empty">
                          Add a schedule slot to start shaping the day.
                        </p>
                      )}
                    </>
                  )}
                  {tab === "Tasks" && (
                    <>
                      <div className="planner-section-intro">
                        <div>
                          <h3>Small steps, thoughtfully suggested.</h3>
                          <p>
                            Select what to add. {existingTasks} suggestions
                            already have linked records; those records will be
                            preserved.
                          </p>
                        </div>
                        <button
                          className="text-button"
                          disabled={draft.tasks.length >= 50}
                          onClick={() =>
                            patch({
                              tasks: [
                                ...draft.tasks,
                                {
                                  id: crypto.randomUUID(),
                                  title: "New planning task",
                                  due: event.date,
                                  priority: "Medium",
                                  assignee: "",
                                  notes: "",
                                  selected: true,
                                },
                              ],
                            })
                          }
                        >
                          <Plus size={15} />
                          Add suggestion
                        </button>
                      </div>
                      <div className="editable-suggestions">
                        {draft.tasks.map((item) => {
                          const exists = planRecordExists(
                            { ...workspace },
                            "task",
                            draft.id,
                            item.id
                          )
                          return (
                            <article
                              className="suggestion-edit-card"
                              key={item.id}
                            >
                              <div className="suggestion-select">
                                <label>
                                  <input
                                    type="checkbox"
                                    checked={item.selected}
                                    onChange={(change) =>
                                      patch({
                                        tasks: draft.tasks.map((task) =>
                                          task.id === item.id
                                            ? {
                                                ...task,
                                                selected: change.target.checked,
                                              }
                                            : task
                                        ),
                                      })
                                    }
                                  />
                                  Include task
                                </label>
                                <span
                                  className={`priority ${item.priority.toLowerCase()}`}
                                >
                                  {item.priority}
                                </span>
                                <button
                                  className="icon-button delete-action"
                                  aria-label={`Remove suggestion ${item.title}`}
                                  onClick={() =>
                                    patch({
                                      tasks: draft.tasks.filter(
                                        (task) => task.id !== item.id
                                      ),
                                    })
                                  }
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                              <label>
                                Task
                                <input
                                  value={item.title}
                                  maxLength={300}
                                  onChange={(change) =>
                                    patch({
                                      tasks: draft.tasks.map((task) =>
                                        task.id === item.id
                                          ? {
                                              ...task,
                                              title: change.target.value,
                                            }
                                          : task
                                      ),
                                    })
                                  }
                                />
                              </label>
                              <div className="form-grid">
                                <label>
                                  Deadline
                                  <input
                                    type="date"
                                    min="2000-01-01"
                                    max={event.date}
                                    value={item.due}
                                    onChange={(change) =>
                                      patch({
                                        tasks: draft.tasks.map((task) =>
                                          task.id === item.id
                                            ? {
                                                ...task,
                                                due: change.target.value,
                                              }
                                            : task
                                        ),
                                      })
                                    }
                                  />
                                </label>
                                <label>
                                  Priority
                                  <select
                                    value={item.priority}
                                    onChange={(change) =>
                                      patch({
                                        tasks: draft.tasks.map((task) =>
                                          task.id === item.id
                                            ? {
                                                ...task,
                                                priority: change.target
                                                  .value as Task["priority"],
                                              }
                                            : task
                                        ),
                                      })
                                    }
                                  >
                                    {priorities.map((priority) => (
                                      <option key={priority}>{priority}</option>
                                    ))}
                                  </select>
                                </label>
                              </div>
                              <label>
                                Owner · optional
                                <input
                                  maxLength={100}
                                  value={item.assignee}
                                  onChange={(change) =>
                                    patch({
                                      tasks: draft.tasks.map((task) =>
                                        task.id === item.id
                                          ? {
                                              ...task,
                                              assignee: change.target.value,
                                            }
                                          : task
                                      ),
                                    })
                                  }
                                />
                              </label>
                              <label>
                                Notes
                                <textarea
                                  rows={2}
                                  maxLength={1000}
                                  value={item.notes}
                                  onChange={(change) =>
                                    patch({
                                      tasks: draft.tasks.map((task) =>
                                        task.id === item.id
                                          ? {
                                              ...task,
                                              notes: change.target.value,
                                            }
                                          : task
                                      ),
                                    })
                                  }
                                />
                              </label>
                              {exists && (
                                <p className="planner-linked-note">
                                  <CheckCircle2 size={14} />
                                  Already added. Draft edits do not overwrite
                                  its managed record.{" "}
                                  <Link href="/tasks">Edit in Tasks</Link>
                                </p>
                              )}
                            </article>
                          )
                        })}
                      </div>
                      {!draft.tasks.length && (
                        <p className="planner-inline-empty">
                          No task suggestions. Add one, or apply only the other
                          sections.
                        </p>
                      )}
                    </>
                  )}
                  {tab === "Budget" && (
                    <>
                      <div className="planner-section-intro">
                        <div>
                          <h3>Estimates with a little breathing room.</h3>
                          <p>
                            {existingEstimates} items already have linked ledger
                            records. New selections are added as Pending, never
                            Paid.
                          </p>
                        </div>
                        <button
                          className="text-button"
                          disabled={draft.estimates.length >= 50}
                          onClick={() =>
                            patch({
                              estimates: [
                                ...draft.estimates,
                                {
                                  id: crypto.randomUUID(),
                                  title: "Additional planning estimate",
                                  category: "Other",
                                  amount: 0,
                                  selected: false,
                                },
                              ],
                            })
                          }
                        >
                          <Plus size={15} />
                          Add estimate
                        </button>
                      </div>
                      <div className="planner-budget-callout">
                        <strong>{formatMoney(estimateTotal)}</strong>
                        <span>
                          new selected costs · compare with{" "}
                          {formatMoney(
                            plannerAvailableBudget(
                              event,
                              expenses,
                              options.updateBudget
                                ? draft.input.budget
                                : (event.budget ?? 0)
                            )
                          )}{" "}
                          uncommitted
                        </span>
                      </div>
                      <div className="editable-estimates">
                        {draft.estimates.map((item) => {
                          const exists = planRecordExists(
                            { ...workspace },
                            "expense",
                            draft.id,
                            item.id
                          )
                          return (
                            <article
                              key={item.id}
                              className="estimate-edit-row"
                            >
                              <div className="suggestion-select">
                                <label>
                                  <input
                                    type="checkbox"
                                    checked={item.selected}
                                    onChange={(change) =>
                                      patch({
                                        estimates: draft.estimates.map(
                                          (cost) =>
                                            cost.id === item.id
                                              ? {
                                                  ...cost,
                                                  selected:
                                                    change.target.checked,
                                                }
                                              : cost
                                        ),
                                      })
                                    }
                                  />
                                  Include estimate
                                </label>
                                <button
                                  className="icon-button delete-action"
                                  aria-label={`Remove estimate ${item.title}`}
                                  onClick={() =>
                                    patch({
                                      estimates: draft.estimates.filter(
                                        (cost) => cost.id !== item.id
                                      ),
                                    })
                                  }
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                              <label>
                                Description
                                <input
                                  maxLength={150}
                                  value={item.title}
                                  onChange={(change) =>
                                    patch({
                                      estimates: draft.estimates.map((cost) =>
                                        cost.id === item.id
                                          ? {
                                              ...cost,
                                              title: change.target.value,
                                            }
                                          : cost
                                      ),
                                    })
                                  }
                                />
                              </label>
                              <div className="form-grid">
                                <label>
                                  Category
                                  <select
                                    value={item.category}
                                    onChange={(change) =>
                                      patch({
                                        estimates: draft.estimates.map(
                                          (cost) =>
                                            cost.id === item.id
                                              ? {
                                                  ...cost,
                                                  category: change.target
                                                    .value as Expense["category"],
                                                }
                                              : cost
                                        ),
                                      })
                                    }
                                  >
                                    {expenseCategories.map((category) => (
                                      <option key={category}>{category}</option>
                                    ))}
                                  </select>
                                </label>
                                <label>
                                  Estimate · INR
                                  <input
                                    type="number"
                                    step="0.01"
                                    min={0}
                                    max={100000000}
                                    value={
                                      Number.isFinite(item.amount)
                                        ? item.amount
                                        : ""
                                    }
                                    onChange={(change) =>
                                      patch({
                                        estimates: draft.estimates.map(
                                          (cost) =>
                                            cost.id === item.id
                                              ? {
                                                  ...cost,
                                                  amount:
                                                    change.target.value === ""
                                                      ? NaN
                                                      : Number(
                                                          change.target.value
                                                        ),
                                                }
                                              : cost
                                        ),
                                      })
                                    }
                                  />
                                </label>
                              </div>
                              {exists && (
                                <p className="planner-linked-note">
                                  <CheckCircle2 size={14} />
                                  Already in the ledger; it will not be
                                  duplicated or overwritten.{" "}
                                  <Link href="/budget">View expenses</Link>
                                </p>
                              )}
                            </article>
                          )
                        })}
                      </div>
                      <p className="form-note">
                        Rules distribute the uncommitted budget using fixed
                        proportions for the approach and venue format. These are
                        planning placeholders, not current prices or vendor
                        quotes.
                      </p>
                    </>
                  )}
                  {tab === "Checklist" && (
                    <>
                      <div className="planner-section-intro">
                        <div>
                          <h3>Leave a little less to chance.</h3>
                          <p>
                            {completed} of {draft.checklist.length} steps marked
                            complete. The checklist is saved to the event when
                            applied.
                          </p>
                        </div>
                        <button
                          className="text-button"
                          disabled={draft.checklist.length >= 50}
                          onClick={() =>
                            patch({
                              checklist: [
                                ...draft.checklist,
                                {
                                  id: crypto.randomUUID(),
                                  title: "New planning checkpoint",
                                  done: false,
                                },
                              ],
                            })
                          }
                        >
                          <Plus size={15} />
                          Add step
                        </button>
                      </div>
                      <div className="planner-check-progress">
                        <span
                          style={{
                            width: `${draft.checklist.length ? (completed / draft.checklist.length) * 100 : 0}%`,
                          }}
                        />
                      </div>
                      <div className="editable-checklist">
                        {draft.checklist.map((item, index) => (
                          <div
                            key={item.id}
                            className={item.done ? "checkpoint-done" : ""}
                          >
                            <input
                              type="checkbox"
                              aria-label={`Mark ${item.title} complete`}
                              checked={item.done}
                              onChange={(change) =>
                                patch({
                                  checklist: draft.checklist.map((check) =>
                                    check.id === item.id
                                      ? {
                                          ...check,
                                          done: change.target.checked,
                                        }
                                      : check
                                  ),
                                })
                              }
                            />
                            <input
                              aria-label={`Checklist step ${index + 1}`}
                              value={item.title}
                              maxLength={200}
                              onChange={(change) =>
                                patch({
                                  checklist: draft.checklist.map((check) =>
                                    check.id === item.id
                                      ? { ...check, title: change.target.value }
                                      : check
                                  ),
                                })
                              }
                            />
                            <button
                              className="icon-button delete-action"
                              aria-label={`Remove checklist step ${item.title}`}
                              onClick={() =>
                                patch({
                                  checklist: draft.checklist.filter(
                                    (check) => check.id !== item.id
                                  ),
                                })
                              }
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
              <section className="panel planner-apply-panel">
                <div>
                  <span className="feature-icon">
                    <CheckCircle2 size={23} />
                  </span>
                  <div>
                    <h3>Bring the useful parts into your workspace.</h3>
                    <p>
                      Choose what to apply. Nothing here sends invitations,
                      books vendors or makes payments.
                    </p>
                  </div>
                </div>
                <div className="planner-apply-options">
                  {[
                    {
                      key: "saveEventPlan",
                      title: "Schedule & checklist",
                      detail: "Save the reviewed event-day plan.",
                    },
                    {
                      key: "addTasks",
                      title: "Selected task suggestions",
                      detail: "Add only suggestions not already linked.",
                    },
                    {
                      key: "addEstimates",
                      title: "Selected budget estimates",
                      detail: "Add only new items as pending expenses.",
                    },
                    {
                      key: "updateBudget",
                      title: "Update allocated budget",
                      detail: `Explicitly set the event allocation to ${formatMoney(draft.input.budget)}.`,
                    },
                  ].map((item) => (
                    <label key={item.key}>
                      <input
                        type="checkbox"
                        checked={options[item.key as keyof ApplyPlanOptions]}
                        onChange={(change) =>
                          setOptions({
                            ...options,
                            [item.key]: change.target.checked,
                          })
                        }
                      />
                      <span>
                        <strong>{item.title}</strong>
                        <small>{item.detail}</small>
                      </span>
                    </label>
                  ))}
                </div>
                <div className="planner-apply-footer">
                  <p className="form-note">
                    Applying is additive for tasks and expenses. Unselecting an
                    already applied item does not delete its managed record.
                  </p>
                  <button
                    className="primary-button"
                    disabled={
                      stale ||
                      event.status === "Cancelled" ||
                      event.status === "Completed"
                    }
                    onClick={openReview}
                  >
                    <Check size={17} />
                    Review & apply
                  </button>
                </div>
                {(event.status === "Cancelled" ||
                  event.status === "Completed") && (
                  <p className="form-note">
                    Reactivate this event as Draft or Confirmed before applying
                    a plan.
                  </p>
                )}
              </section>
            </>
          ) : (
            <div className="panel planner-welcome-canvas">
              <span className="planner-welcome-spark">
                <Sparkles size={40} />
              </span>
              <span className="landing-label">
                A LITTLE STRUCTURE. A LOT OF POSSIBILITY.
              </span>
              <h2>
                From a good idea
                <br />
                to a thoughtful plan.
              </h2>
              <p>
                Choose your priorities in the brief. Local rules will create an
                editable schedule, task suggestions, budget estimates and a
                planning checklist for this event.
              </p>
              <div>
                <span>
                  <Clock size={16} />
                  Editable running order
                </span>
                <span>
                  <ListTodo size={16} />
                  Event-linked tasks
                </span>
                <span>
                  <Wallet size={16} />
                  Pending cost estimates
                </span>
                <span>
                  <CheckSquare size={16} />
                  Your planning checkpoints
                </span>
              </div>
            </div>
          )}
          {message && (
            <p className="planner-feedback" role="status">
              <CheckCircle2 size={18} />
              {message}
            </p>
          )}
          {errors.form && (
            <p className="form-error" role="alert">
              {errors.form}
            </p>
          )}
        </section>
      </div>
      <dialog
        ref={reviewDialog}
        className="event-dialog planner-review-dialog"
        aria-labelledby="apply-plan-title"
      >
        <div className="dialog-header">
          <span className="feature-icon">
            <CheckCircle2 size={23} />
          </span>
          <button
            className="icon-button"
            aria-label="Close apply review"
            onClick={() => reviewDialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <h2 id="apply-plan-title">A final look before you apply.</h2>
        <p>
          Apply the selected parts of this rule-based plan to{" "}
          <strong>{event.title}</strong>?
        </p>
        <ul className="planner-review-list">
          <li>
            <Check size={15} />
            {options.saveEventPlan
              ? "Save the edited schedule and checklist to this event."
              : "Keep the event’s existing schedule and checklist."}
          </li>
          <li>
            <ListTodo size={15} />
            {options.addTasks ? newTasks.length : 0} new tasks · existing tasks
            stay unchanged.
          </li>
          <li>
            <Wallet size={15} />
            {options.addEstimates ? newEstimates.length : 0} new pending
            estimates · {formatMoney(options.addEstimates ? estimateTotal : 0)}.
          </li>
          <li>
            <Wallet size={15} />
            {options.updateBudget
              ? `Set allocated budget to ${formatMoney(draft?.input.budget ?? 0)}.`
              : "Keep the allocated budget unchanged."}
          </li>
        </ul>
        <p className="form-note">
          Paid spending, attendee registrations and existing managed records are
          preserved. Storage warnings explain if saving is unavailable.
        </p>
        {errors.form && (
          <p className="form-error" role="alert">
            {errors.form}
          </p>
        )}
        <div className="dialog-footer">
          <button
            className="secondary-button"
            onClick={() => reviewDialog.current?.close()}
          >
            Keep reviewing
          </button>
          <button className="primary-button" onClick={confirm}>
            Apply selected plan
          </button>
        </div>
      </dialog>
    </>
  )
}
