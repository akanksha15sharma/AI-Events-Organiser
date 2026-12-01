"use client"
import Link from "next/link"
import { useState } from "react"
import {
  CalendarDays,
  Check,
  Users,
  Wallet,
  Sparkles,
  Plus,
  CircleCheck,
  LayoutGrid,
} from "lucide-react"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { formatMoney, formatDate } from "@/features/workspace/demo-data"
import { EventPhoto } from "@/components/media/event-photo"
export function FeaturePreview() {
  const [error, setError] = useState("")
  const [tab, setTab] = useState("Overview")
  const { events, tasks, toggleTask, setCreateOpen, hydrated } = useWorkspace()
  const tabs = [
    { name: "Overview", icon: LayoutGrid },
    { name: "Tasks", icon: CircleCheck },
    { name: "Budget", icon: Wallet },
  ]
  const budgetEvents = events.filter((event) => event.status !== "Cancelled")
  const completed = tasks.filter((task) => task.done).length
  return (
    <div className="feature-preview" data-reveal>
      <div className="preview-toolbar">
        <div className="preview-window-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <span>
          <span className="preview-live-dot" />
          An actual workspace preview
        </span>
        <Link href="/dashboard">Open dashboard</Link>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="preview-tabs" role="tablist" aria-label="Feature preview">
        {tabs.map(({ name, icon: Icon }) => (
          <button
            id={`preview-tab-${name}`}
            role="tab"
            aria-selected={tab === name}
            aria-controls="preview-panel"
            tabIndex={tab === name ? 0 : -1}
            key={name}
            onClick={() => setTab(name)}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                event.preventDefault()
                const index =
                  (tabs.findIndex((item) => item.name === tab) +
                    (event.key === "ArrowRight" ? 1 : 2)) %
                  tabs.length
                setTab(tabs[index].name)
                document
                  .getElementById(`preview-tab-${tabs[index].name}`)
                  ?.focus()
              }
            }}
          >
            <Icon size={16} />
            {name}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id="preview-panel"
        aria-labelledby={`preview-tab-${tab}`}
        tabIndex={0}
        className="preview-content"
      >
        {tab === "Overview" ? (
          <>
            <div className="preview-title">
              <div>
                <span>ALL THE LITTLE DETAILS, TOGETHER</span>
                <h3>A good day to make something happen.</h3>
              </div>
              <button
                className="landing-button landing-button-small"
                onClick={() => setCreateOpen(true)}
              >
                <Plus size={16} />
                New event
              </button>
            </div>
            <div className="preview-stats">
              <div>
                <CalendarDays size={18} />
                <strong>{events.length}</strong>
                <span>Events in your workspace</span>
              </div>
              <div>
                <Users size={18} />
                <strong>
                  {events.reduce((sum, event) => sum + event.attendees, 0)}
                </strong>
                <span>Registered attendees</span>
              </div>
              <div>
                <Check size={18} />
                <strong>
                  {completed}/{tasks.length}
                </strong>
                <span>Tasks completed</span>
              </div>
            </div>
            <div className="preview-event">
              <EventPhoto image="conference" sizes="140px" />
              <div>
                <span className="landing-label">NEXT ON THE CALENDAR</span>
                <h3>{events[0]?.title ?? "Your next great event"}</h3>
                <p>
                  {events[0] &&
                    `${formatDate(events[0].date)} · ${events[0].location}`}
                </p>
              </div>
              <Link href="/events">See events</Link>
            </div>
          </>
        ) : tab === "Tasks" ? (
          <>
            <div className="preview-title">
              <div>
                <span>MAKE ROOM FOR THE BIG PICTURE</span>
                <h3>Small steps. Something extraordinary.</h3>
              </div>
              <span className="preview-count">
                {completed}/{tasks.length} complete
              </span>
            </div>
            <div className="preview-checklist">
              {tasks.slice(0, 4).map((task) => (
                <label className={task.done ? "is-complete" : ""} key={task.id}>
                  <input
                    type="checkbox"
                    disabled={!hydrated}
                    checked={task.done}
                    onChange={() => {
                      try {
                        toggleTask(task.id)
                        setError("")
                      } catch (problem) {
                        setError(
                          problem instanceof Error
                            ? problem.message
                            : "Unable to update task."
                        )
                      }
                    }}
                  />
                  <span>
                    <strong>{task.title}</strong>
                    <small>{task.event}</small>
                  </span>
                  <span className={`priority ${task.priority.toLowerCase()}`}>
                    {task.priority}
                  </span>
                </label>
              ))}
            </div>
            <p className="preview-note">
              Try checking a task. Your dashboard updates too.
            </p>
          </>
        ) : (
          <>
            <div className="preview-title">
              <div>
                <span>A LITTLE CLARITY GOES A LONG WAY</span>
                <h3>A budget with breathing room.</h3>
              </div>
              <Wallet size={25} />
            </div>
            <div className="preview-budget">
              {budgetEvents.slice(0, 3).map((item) => (
                <div key={item.id}>
                  <p>
                    <strong>{item.title}</strong>
                    <span>
                      {formatMoney(item.spent ?? 0)} /{" "}
                      {formatMoney(item.budget ?? 0)}
                    </span>
                  </p>
                  <div>
                    <span
                      style={{
                        width: `${item.budget ? Math.min(100, ((item.spent ?? 0) / item.budget) * 100) : 0}%`,
                        background: "#8461ef",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <Link href="/budget" className="preview-budget-link">
              Explore the full budget
            </Link>
          </>
        )}
      </div>
      <div className="preview-footnote">
        <Sparkles size={14} />
        Sample workspace. Real interactions. No account needed.
      </div>
    </div>
  )
}
