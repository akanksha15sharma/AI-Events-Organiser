"use client"
import Link from "next/link"
import { Wallet, CircleDollarSign, ChartPie } from "lucide-react"
import { PageHeading } from "@/components/layout/page-heading"
import { formatMoney } from "@/features/workspace/demo-data"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { eventTotals, selectEvents } from "@/features/workspace/workspace-model"
export function BudgetScreen() {
  const { events, hydrated } = useWorkspace()
  const totals = eventTotals(events)
  const active = selectEvents(
    events.filter((event) => event.status !== "Cancelled")
  )
  return (
    <>
      <PageHeading
        title="Great experiences. Thoughtful spending."
        description="Budget totals come directly from your saved event records. Cancelled events are excluded."
      />
      <div className="budget-stats">
        {[
          { label: "Total allocated", value: totals.budget, icon: Wallet },
          { label: "Total spent", value: totals.spent, icon: CircleDollarSign },
          { label: "Still available", value: totals.remaining, icon: ChartPie },
        ].map((item) => (
          <div className="stat-card" key={item.label}>
            <div className="stat-top">
              <span>{item.label}</span>
              <span className="stat-icon violet">
                <item.icon size={20} />
              </span>
            </div>
            <strong className="stat-value">
              {hydrated ? formatMoney(item.value) : "—"}
            </strong>
            <small>Non-cancelled events · INR</small>
          </div>
        ))}
      </div>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Every gathering, accounted for</h2>
            <p>Edit an event to update its budget and spending.</p>
          </div>
          <span className="count-pill">
            {totals.budget
              ? Math.round((totals.spent / totals.budget) * 100)
              : 0}
            % used
          </span>
        </div>
        <div className="budget-breakdown">
          {active.map((event) => (
            <div className="budget-row" key={event.id}>
              <div className="budget-row-heading">
                <strong>
                  <Link href={`/events/${encodeURIComponent(event.id)}`}>
                    {event.title}
                  </Link>
                </strong>
                <span>
                  {formatMoney(event.spent ?? 0)}{" "}
                  <span className="muted">
                    / {formatMoney(event.budget ?? 0)}
                  </span>
                </span>
              </div>
              <div className="budget-track">
                <span
                  style={{
                    width: `${Math.min(100, (event.budget ?? 0) > 0 ? ((event.spent ?? 0) / (event.budget ?? 1)) * 100 : 0)}%`,
                    background:
                      (event.spent ?? 0) > (event.budget ?? 0)
                        ? "#ce6d76"
                        : "#8461ef",
                  }}
                />
              </div>
              <small>
                {formatMoney((event.budget ?? 0) - (event.spent ?? 0))}{" "}
                remaining
              </small>
            </div>
          ))}
        </div>
        {hydrated && !active.length && (
          <div className="empty-state">
            <Wallet size={28} />
            <h3>No active event budgets yet</h3>
            <p>
              Create an event and give its plan a little financial breathing
              room.
            </p>
            <Link href="/events" className="secondary-button">
              Go to events
            </Link>
          </div>
        )}
        <div className="panel-bottom">
          Recorded amounts only. No payments or accounting integrations are
          connected.
        </div>
      </section>
    </>
  )
}
