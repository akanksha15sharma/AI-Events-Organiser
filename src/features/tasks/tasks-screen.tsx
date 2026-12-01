"use client"
import { useState } from "react"
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  Clock,
  CheckCircle2,
  RotateCcw,
} from "lucide-react"
import { PageHeading } from "@/components/layout/page-heading"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { priorities, taskStatuses } from "@/features/workspace/management-model"
import { formatDate } from "@/features/workspace/demo-data"
import type { Task } from "@/features/workspace/types"
import {
  EventScope,
  ScopeBanner,
  MetricGrid,
  DistributionChart,
  RecordActions,
  EmptyRecords,
  chartColors,
} from "@/features/management/management-ui"
export function TasksScreen() {
  const { events, tasks, now, hydrated, openRecord, saveRecord } =
    useWorkspace()
  const [eventId, setEventId] = useState("all"),
    [status, setStatus] = useState("All tasks"),
    [priority, setPriority] = useState("All priorities"),
    [search, setSearch] = useState(""),
    [view, setView] = useState("board"),
    [sort, setSort] = useState("deadline"),
    [overdueOnly, setOverdueOnly] = useState(false),
    [error, setError] = useState("")
  const today = now.slice(0, 10),
    scoped = tasks.filter(
      (task) => eventId === "all" || task.eventId === eventId
    ),
    complete = scoped.filter((task) => task.done).length,
    overdue = scoped.filter((task) => !task.done && task.due < today)
  const filtered = scoped
    .filter(
      (task) =>
        (status === "All tasks" || task.status === status) &&
        (priority === "All priorities" || task.priority === priority) &&
        (!overdueOnly || (!task.done && task.due < today)) &&
        `${task.title} ${task.event} ${task.assignee ?? ""}`
          .toLowerCase()
          .includes(search.trim().toLowerCase())
    )
    .sort(
      (a, b) =>
        (sort === "priority"
          ? priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
          : sort === "title"
            ? a.title.localeCompare(b.title)
            : a.due.localeCompare(b.due)) || a.id.localeCompare(b.id)
    )
  function update(task: Task, next: "To do" | "In progress" | "Done") {
    try {
      saveRecord(
        "task",
        {
          title: task.title,
          eventId: task.eventId ?? "",
          due: task.due,
          priority: task.priority,
          status: next,
          assignee: task.assignee,
          notes: task.notes,
        },
        task.id,
        task.revision
      )
      setError("")
    } catch (problem) {
      setError(
        problem instanceof Error ? problem.message : "Unable to update task."
      )
    }
  }
  function clear() {
    setSearch("")
    setStatus("All tasks")
    setPriority("All priorities")
    setOverdueOnly(false)
    setEventId("all")
  }
  function card(task: Task) {
    return (
      <article
        className={`planning-task-card ${task.done ? "completed-card" : ""}`}
        key={task.id}
      >
        <div className="task-card-top">
          <span className={`priority ${task.priority.toLowerCase()}`}>
            {task.priority}
          </span>
          <RecordActions kind="task" id={task.id} title={task.title} />
        </div>
        <h3>{task.title}</h3>
        <p>{task.event}</p>
        {task.notes && <p className="task-notes">{task.notes}</p>}
        <div
          className={`deadline-label ${!task.done && task.due < today ? "overdue" : ""}`}
        >
          <Clock size={14} />
          {formatDate(task.due)}
          {!task.done && task.due < today && " · Overdue"}
        </div>
        <div className="task-card-bottom">
          <span className="task-owner">
            <span>{(task.assignee || "?").slice(0, 2).toUpperCase()}</span>
            {task.assignee || "Unassigned"}
          </span>
          <select
            aria-label={`Status for ${task.title}`}
            value={task.status ?? (task.done ? "Done" : "To do")}
            onChange={(event) =>
              update(
                task,
                event.target.value as "To do" | "In progress" | "Done"
              )
            }
          >
            {taskStatuses.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
      </article>
    )
  }
  return (
    <>
      <PageHeading
        title="The details make the difference"
        description="Give every little to-do a clear owner, a deadline and a place to move forward."
        action={
          <button
            className="primary-button"
            disabled={!hydrated || !events.length}
            onClick={() =>
              openRecord("task", undefined, {
                eventId: eventId === "all" ? undefined : eventId,
              })
            }
          >
            <Plus size={17} />
            Add task
          </button>
        }
      />
      <ScopeBanner
        eventId={eventId}
        title="Small steps. Exceptional experiences."
        description="A living checklist for the details that make a gathering feel effortless."
      >
        <EventScope value={eventId} onChange={setEventId} />
      </ScopeBanner>
      <MetricGrid
        items={[
          {
            label: "Tasks in the plan",
            value: hydrated ? scoped.length : "—",
            hint: "Across your selected event scope",
            onClick: () => {
              setStatus("All tasks")
              setOverdueOnly(false)
            },
          },
          {
            label: "In progress",
            value: hydrated
              ? scoped.filter((task) => task.status === "In progress").length
              : "—",
            hint: "Good things are moving",
            color: chartColors[2],
            onClick: () => {
              setStatus("In progress")
              setOverdueOnly(false)
            },
          },
          {
            label: "Completed",
            value: hydrated ? complete : "—",
            hint: `${scoped.length ? Math.round((complete / scoped.length) * 100) : 0}% of this plan is done`,
            color: chartColors[1],
            onClick: () => {
              setStatus("Done")
              setOverdueOnly(false)
            },
          },
          {
            label: "Overdue",
            value: hydrated ? overdue.length : "—",
            hint: "Deadlines before today · IST",
            color: chartColors[3],
            onClick: () => {
              setStatus("All tasks")
              setOverdueOnly(true)
            },
          },
        ]}
      />
      <div className="management-bento">
        <DistributionChart
          title="Focus on what matters next"
          subtitle="Select a priority to focus the board below."
          items={priorities.map((label) => ({
            label,
            color:
              label === "High"
                ? chartColors[3]
                : label === "Medium"
                  ? chartColors[2]
                  : chartColors[1],
            value: scoped.filter(
              (task) => task.priority === label && !task.done
            ).length,
          }))}
          center="open tasks"
          onSelect={setPriority}
          selected={priority}
        />
        <section className="panel attention-panel">
          <div className="panel-heading">
            <div>
              <h2>Your next little victories</h2>
              <p>Closest open deadlines in this event scope</p>
            </div>
            <CheckCircle2 size={23} />
          </div>
          <div className="attention-list">
            {scoped
              .filter((task) => !task.done)
              .sort((a, b) => a.due.localeCompare(b.due))
              .slice(0, 3)
              .map((task) => (
                <button
                  key={task.id}
                  onClick={() => openRecord("task", task.id)}
                >
                  <span
                    className={`attention-marker ${task.due < today ? "late" : ""}`}
                  />
                  <span>
                    <strong>{task.title}</strong>
                    <small>
                      {task.assignee || "Unassigned"} · {formatDate(task.due)}
                    </small>
                  </span>
                  <span className={`priority ${task.priority.toLowerCase()}`}>
                    {task.priority}
                  </span>
                </button>
              ))}
            {!scoped.some((task) => !task.done) && (
              <p className="detail-empty">
                A little breathing room. No open tasks in this view.
              </p>
            )}
          </div>
        </section>
      </div>
      <section className="panel task-workbench">
        <div className="events-toolbar">
          <div>
            <h2>Your planning checklist</h2>
            <p className="muted">
              Switch a task’s status to move it across the board.
            </p>
          </div>
          <div className="view-switch" aria-label="Task view">
            <button
              aria-pressed={view === "board"}
              onClick={() => setView("board")}
            >
              <LayoutGrid size={16} />
              Board
            </button>
            <button
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
            >
              <List size={16} />
              List
            </button>
          </div>
        </div>
        <div className="workbench-filters">
          <label className="search-field">
            <Search size={16} />
            <input
              aria-label="Search tasks"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search task, event or owner"
            />
          </label>
          <select
            aria-label="Task status filter"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option>All tasks</option>
            {taskStatuses.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select
            aria-label="Task priority filter"
            value={priority}
            onChange={(event) => setPriority(event.target.value)}
          >
            <option>All priorities</option>
            {priorities.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select
            aria-label="Sort tasks"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="deadline">Deadline · earliest</option>
            <option value="priority">Priority · highest</option>
            <option value="title">Title · A–Z</option>
          </select>
          <label className="overdue-toggle">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(event) => setOverdueOnly(event.target.checked)}
            />
            Overdue only
          </label>
          <button
            className="icon-button"
            aria-label="Clear task filters"
            onClick={clear}
          >
            <RotateCcw size={16} />
          </button>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {!hydrated ? (
          <div className="empty-state" role="status">
            Loading your saved checklist…
          </div>
        ) : !filtered.length ? (
          <EmptyRecords
            kind="task"
            eventId={eventId}
            filtered={Boolean(
              search ||
              status !== "All tasks" ||
              priority !== "All priorities" ||
              overdueOnly ||
              eventId !== "all"
            )}
            onClear={clear}
            title="Room for your next small step"
            description="Add a task, choose an event and give it a deadline. Or clear your filters to see more of the plan."
          />
        ) : view === "board" ? (
          <div className="kanban-board">
            {taskStatuses.map((column) => (
              <section
                className={`kanban-column column-${column.replaceAll(" ", "-").toLowerCase()}`}
                key={column}
              >
                <h3>
                  <span />
                  {column}
                  <small>
                    {filtered.filter((task) => task.status === column).length}
                  </small>
                </h3>
                {filtered.filter((task) => task.status === column).map(card)}
                {!filtered.some((task) => task.status === column) && (
                  <p className="column-empty">No matching tasks here.</p>
                )}
              </section>
            ))}
          </div>
        ) : (
          <div className="task-card-list">{filtered.map(card)}</div>
        )}
        <div className="panel-bottom" aria-live="polite">
          {filtered.length} matching tasks · Changes persist on this browser.
        </div>
      </section>
    </>
  )
}
