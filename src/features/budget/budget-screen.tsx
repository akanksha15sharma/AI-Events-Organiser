"use client"
import { useState } from "react"
import Link from "next/link"
import { Plus, Search, RotateCcw, Pencil, Wallet } from "lucide-react"
import { PageHeading } from "@/components/layout/page-heading"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { formatMoney, formatDate } from "@/features/workspace/demo-data"
import {
  expenseCategories,
  paymentStatuses,
  paidTotal,
  groupedAmounts,
  cents,
} from "@/features/workspace/management-model"
import type { Expense } from "@/features/workspace/types"
import {
  EventScope,
  ScopeBanner,
  MetricGrid,
  DistributionChart,
  RecordActions,
  EmptyRecords,
  chartColors,
} from "@/features/management/management-ui"
export function BudgetScreen() {
  const { events, expenses, hydrated, openRecord, openEditEvent, saveRecord } =
    useWorkspace()
  const [eventId, setEventId] = useState("all"),
    [category, setCategory] = useState("All categories"),
    [status, setStatus] = useState("All payments"),
    [search, setSearch] = useState(""),
    [sort, setSort] = useState("date-desc"),
    [from, setFrom] = useState(""),
    [through, setThrough] = useState(""),
    [error, setError] = useState("")
  const scopeEvents = events.filter((event) =>
      eventId === "all" ? event.status !== "Cancelled" : event.id === eventId
    ),
    ids = new Set(scopeEvents.map((event) => event.id)),
    scoped = expenses.filter((item) => ids.has(item.eventId))
  const allocated =
      scopeEvents.reduce((sum, event) => sum + cents(event.budget ?? 0), 0) /
      100,
    paid = paidTotal(scoped),
    pending =
      scoped
        .filter((item) => item.status === "Pending")
        .reduce((sum, item) => sum + cents(item.amount), 0) / 100,
    remaining = Math.round((allocated - paid) * 100) / 100
  const categories = expenseCategories
    .map((label) => ({
      label,
      value:
        groupedAmounts(scoped, "category").find((item) => item.label === label)
          ?.value ?? 0,
    }))
    .filter((item) => item.value > 0)
  const trend = groupedAmounts(scoped, "date").slice(-8),
    max = Math.max(1, ...trend.map((item) => item.value))
  const filtered = scoped
    .filter(
      (item) =>
        (category === "All categories" || item.category === category) &&
        (status === "All payments" || item.status === status) &&
        (!from || item.date >= from) &&
        (!through || item.date <= through) &&
        `${item.title} ${item.vendor ?? ""} ${item.notes ?? ""}`
          .toLowerCase()
          .includes(search.trim().toLowerCase())
    )
    .sort(
      (a, b) =>
        (sort === "amount"
          ? b.amount - a.amount
          : sort === "title"
            ? a.title.localeCompare(b.title)
            : sort === "date-asc"
              ? a.date.localeCompare(b.date)
              : b.date.localeCompare(a.date)) || a.id.localeCompare(b.id)
    )
  function clear() {
    setEventId("all")
    setCategory("All categories")
    setStatus("All payments")
    setSearch("")
    setFrom("")
    setThrough("")
  }
  function update(item: Expense, next: Expense["status"]) {
    try {
      saveRecord(
        "expense",
        {
          title: item.title,
          eventId: item.eventId,
          amount: item.amount,
          category: item.category,
          date: item.date,
          status: next,
          vendor: item.vendor,
          notes: item.notes,
        },
        item.id,
        item.revision
      )
      setError("")
    } catch (problem) {
      setError(
        problem instanceof Error ? problem.message : "Unable to update expense."
      )
    }
  }
  return (
    <>
      <PageHeading
        title="Great experiences. Thoughtful spending."
        description="A clear ledger for the money behind the moments. Record costs, track payments and keep a little room to breathe."
        action={
          <button
            className="primary-button"
            disabled={!hydrated || !events.length}
            onClick={() =>
              openRecord("expense", undefined, {
                eventId: eventId === "all" ? undefined : eventId,
              })
            }
          >
            <Plus size={17} />
            Add expense
          </button>
        }
      />
      <ScopeBanner
        eventId={eventId}
        title="Make every detail count."
        description="Paid expenses update your event spending automatically. Pending costs stay visible as commitments."
      >
        <EventScope
          value={eventId}
          onChange={setEventId}
          allLabel="All non-cancelled events"
        />
      </ScopeBanner>
      <MetricGrid
        items={[
          {
            label: "Allocated budget",
            value: hydrated ? formatMoney(allocated) : "—",
            hint: `${scopeEvents.length} events in this scope`,
          },
          {
            label: "Paid expenses",
            value: hydrated ? formatMoney(paid) : "—",
            hint: "Updates dashboard spending",
            color: chartColors[1],
            onClick: () => setStatus("Paid"),
          },
          {
            label: "Pending commitments",
            value: hydrated ? formatMoney(pending) : "—",
            hint: "Not yet counted as paid spending",
            color: chartColors[2],
            onClick: () => setStatus("Pending"),
          },
          {
            label: "Cash remaining",
            value: hydrated ? formatMoney(remaining) : "—",
            hint: `${formatMoney(Math.round((remaining - pending) * 100) / 100)} after pending costs`,
            color: remaining < 0 ? chartColors[3] : chartColors[4],
          },
        ]}
      />
      <div className="management-bento budget-charts">
        <DistributionChart
          title="Where the details add up"
          subtitle="Paid + pending amounts. Select a category to filter the ledger."
          items={categories}
          format={formatMoney}
          center="recorded costs"
          onSelect={setCategory}
          selected={category}
        />
        <section className="panel spending-trend">
          <div className="panel-heading">
            <div>
              <h2>A little perspective over time</h2>
              <p>Latest eight expense dates · paid + pending</p>
            </div>
            <Wallet size={22} />
          </div>
          {trend.length ? (
            <div className="trend-bars" aria-label="Expense amounts by date">
              {trend.map((item, index) => (
                <button
                  key={item.label}
                  aria-label={`${formatDate(item.label)}: ${formatMoney(item.value)}. Filter to this date.`}
                  aria-pressed={from === item.label && through === item.label}
                  onClick={() => {
                    setFrom(item.label)
                    setThrough(item.label)
                  }}
                >
                  <span className="trend-value">{formatMoney(item.value)}</span>
                  <span className="trend-bar-track">
                    <span
                      style={{
                        height: `${Math.max(2, (item.value / max) * 100)}%`,
                        background: chartColors[index % chartColors.length],
                      }}
                    />
                  </span>
                  <small>{formatDate(item.label)}</small>
                </button>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>Add an expense to start your spending timeline.</p>
            </div>
          )}
          <p className="chart-caption">
            Select a bar to inspect that day’s ledger entries.
          </p>
        </section>
      </div>
      <section className="panel allocation-panel">
        <div className="panel-heading">
          <div>
            <h2>Every event, in balance</h2>
            <p>Edit an event to change its allocated budget.</p>
          </div>
        </div>
        <div className="allocation-grid">
          {scopeEvents.map((event) => (
            <article key={event.id}>
              <div>
                <Link href={`/events/${encodeURIComponent(event.id)}`}>
                  {event.title}
                </Link>
                <button
                  className="icon-button"
                  disabled={!hydrated}
                  aria-label={`Edit budget for ${event.title}`}
                  onClick={() => openEditEvent(event.id)}
                >
                  <Pencil size={15} />
                </button>
              </div>
              <p>
                {formatMoney(event.spent ?? 0)}{" "}
                <span>/ {formatMoney(event.budget ?? 0)}</span>
              </p>
              <div className="budget-track">
                <span
                  style={{
                    width: `${event.budget ? Math.min(100, ((event.spent ?? 0) / event.budget) * 100) : 0}%`,
                    background:
                      (event.spent ?? 0) > (event.budget ?? 0)
                        ? chartColors[3]
                        : chartColors[0],
                  }}
                />
              </div>
              <small>
                {formatMoney((event.budget ?? 0) - (event.spent ?? 0))}{" "}
                remaining
              </small>
            </article>
          ))}
        </div>
        {!scopeEvents.length && (
          <p className="detail-empty allocation-empty">
            Create an event to give its budget a home.
          </p>
        )}
      </section>
      <section className="panel expense-ledger">
        <div className="events-toolbar">
          <div>
            <h2>Your expense ledger</h2>
            <p className="muted">Costs and commitments, clearly recorded.</p>
          </div>
        </div>
        <div className="workbench-filters">
          <label className="search-field">
            <Search size={16} />
            <input
              aria-label="Search expenses"
              placeholder="Description, vendor or notes"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <select
            aria-label="Expense category filter"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option>All categories</option>
            {expenseCategories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select
            aria-label="Payment status filter"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option>All payments</option>
            {paymentStatuses.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select
            aria-label="Sort expenses"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="date-desc">Date · latest</option>
            <option value="date-asc">Date · earliest</option>
            <option value="amount">Amount · highest</option>
            <option value="title">Description · A–Z</option>
          </select>
          <label className="compact-date-filter">
            From
            <input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
          </label>
          <label className="compact-date-filter">
            Through
            <input
              type="date"
              value={through}
              min={from || undefined}
              onChange={(event) => setThrough(event.target.value)}
            />
          </label>
          <button
            className="icon-button"
            aria-label="Clear expense filters"
            onClick={clear}
          >
            <RotateCcw size={16} />
          </button>
        </div>
        {from && through && from > through && (
          <p className="form-error" role="alert">
            Choose an end date on or after the start date.
          </p>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {hydrated ? (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Expense</th>
                    <th>Event & category</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Payment</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <details className="expense-notes">
                          <summary>{item.title}</summary>
                          <p>{item.notes || "No additional notes"}</p>
                        </details>
                        <small className="ledger-vendor">
                          {item.vendor || "No vendor recorded"}
                          {item.isOpeningBalance && " · Opening balance"}
                        </small>
                      </td>
                      <td>
                        <Link
                          href={`/events/${encodeURIComponent(item.eventId)}`}
                        >
                          {
                            events.find((event) => event.id === item.eventId)
                              ?.title
                          }
                        </Link>
                        <small className="ledger-vendor">{item.category}</small>
                      </td>
                      <td>{formatDate(item.date)}</td>
                      <td className="ledger-amount">
                        {formatMoney(item.amount)}
                      </td>
                      <td>
                        <select
                          className={`inline-status payment-${item.status.toLowerCase()}`}
                          aria-label={`Payment status for ${item.title}`}
                          value={item.status}
                          onChange={(event) =>
                            update(
                              item,
                              event.target.value as Expense["status"]
                            )
                          }
                        >
                          {paymentStatuses.map((status) => (
                            <option key={status}>{status}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <RecordActions
                          kind="expense"
                          id={item.id}
                          title={item.title}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!filtered.length && (
              <EmptyRecords
                kind="expense"
                eventId={eventId}
                filtered={Boolean(
                  search ||
                  category !== "All categories" ||
                  status !== "All payments" ||
                  from ||
                  through ||
                  eventId !== "all"
                )}
                onClear={clear}
                title="A clear ledger, ready for the details"
                description="Add a cost to an event, or clear your filters to see more records."
              />
            )}
          </>
        ) : (
          <div className="empty-state" role="status">
            Loading your saved ledger…
          </div>
        )}
        <div className="panel-bottom">
          {filtered.length} matching expenses · Cancelled costs are excluded
          from charts. No payments are processed.
        </div>
      </section>
    </>
  )
}
