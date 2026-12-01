"use client"

import Link from "next/link"
import {
  CalendarDays,
  Users,
  ListTodo,
  Wallet,
  Plus,
  CalendarPlus,
  UserPlus,
  ClipboardList,
} from "lucide-react"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { formatMoney } from "@/features/workspace/demo-data"
import {
  eventTotals,
  upcomingEvents as selectUpcoming,
} from "@/features/workspace/workspace-model"
import { EventList } from "@/features/events/event-list"
import { CalendarPanel } from "@/features/calendar/calendar-panel"
import { TaskList } from "@/features/tasks/task-list"
import { Panel } from "./components/panel"
import {
  DashboardWelcome,
  DashboardInspiration,
} from "./components/dashboard-inspiration"

export function Dashboard() {
  const { events, tasks, setCreateOpen, profile, now, hydrated } =
    useWorkspace()
  const upcomingEvents = selectUpcoming(events, now)
  const hour = Number(now.slice(11, 13))
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
  const complete = tasks.filter((task) => task.done).length
  const {
    budget: allocated,
    spent,
    remaining,
    attendees: registered,
  } = eventTotals(events)
  const stats = [
    {
      label: "Upcoming events",
      value: upcomingEvents.length,
      icon: CalendarDays,
      color: "violet",
      note: `${upcomingEvents.filter((event) => event.status === "Confirmed").length} confirmed and ready`,
      detail: "From now · Asia/Kolkata",
      href: "/events",
    },
    {
      label: "Registered attendees",
      value: registered.toLocaleString("en-IN"),
      icon: Users,
      color: "teal",
      note: "Non-cancelled event records",
      detail: "Registration overview",
      href: "/attendees",
    },
    {
      label: "Tasks completed",
      value: `${complete}/${tasks.length}`,
      icon: ListTodo,
      color: "amber",
      note: `${tasks.length - complete} tasks need your attention`,
      detail: "Every detail counts",
      href: "/tasks",
    },
    {
      label: "Budget remaining",
      value: formatMoney(remaining),
      icon: Wallet,
      color: "blue",
      note: `${allocated ? Math.round((spent / allocated) * 100) : 0}% of total budget used`,
      detail: `Of ${formatMoney(allocated)} allocated`,
      href: "/budget",
    },
  ]
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span /> YOUR WORKSPACE, AT A GLANCE
          </div>
          <h1>
            {greeting}, {profile.name} <span className="greeting-spark">✦</span>
          </h1>
          <p>Great events start with a little clarity. Here’s yours.</p>
        </div>
        <button className="primary-button" onClick={() => setCreateOpen(true)}>
          <Plus size={17} />
          Create event
        </button>
      </div>
      <div className="stats-grid">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="stat-card">
            <div className="stat-top">
              <span>{stat.label}</span>
              <span className={`stat-icon ${stat.color}`}>
                <stat.icon size={19} />
              </span>
            </div>
            <strong className="stat-value">
              {hydrated ? stat.value : "—"}
            </strong>
            <p className="stat-note">
              <span className={`stat-indicator ${stat.color}`} />
              {stat.note}
            </p>
            <small>{stat.detail}</small>
          </Link>
        ))}
      </div>
      <DashboardWelcome />
      <div className="dashboard-columns">
        <div className="dashboard-left">
          <Panel
            title="Upcoming events"
            subtitle="Good things on the horizon."
            href="/events"
            action="View all events"
          >
            <EventList events={upcomingEvents.slice(0, 4)} />
            <div className="panel-bottom">
              <span>{events.length} events in your workspace</span>
              <button
                className="text-button"
                onClick={() => setCreateOpen(true)}
              >
                <Plus size={14} />
                Add event
              </button>
            </div>
          </Panel>
          <Panel
            title="Your planning checklist"
            subtitle="Small steps. Exceptional experiences."
            href="/tasks"
            action="All tasks"
          >
            <TaskList limit={3} />
          </Panel>
        </div>
        <div className="dashboard-right">
          <CalendarPanel />
          <Panel title="Quick actions">
            <div className="quick-actions">
              <button onClick={() => setCreateOpen(true)}>
                <span className="quick-icon violet">
                  <CalendarPlus size={20} />
                </span>
                <span>
                  <strong>Create an event</strong>
                  <small>Make your next idea happen</small>
                </span>
                <Plus size={16} />
              </button>
              <Link href="/attendees">
                <span className="quick-icon teal">
                  <UserPlus size={20} />
                </span>
                <span>
                  <strong>Manage attendees</strong>
                  <small>Keep your people in the loop</small>
                </span>
              </Link>
              <Link href="/tasks">
                <span className="quick-icon amber">
                  <ClipboardList size={20} />
                </span>
                <span>
                  <strong>Review your tasks</strong>
                  <small>Stay one step ahead</small>
                </span>
              </Link>
            </div>
          </Panel>
        </div>
      </div>
      <DashboardInspiration />
    </>
  )
}
