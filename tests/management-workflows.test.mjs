import test from "node:test"
import assert from "node:assert/strict"
import {
  seedWorkspace,
  applyEventCommand,
  eventTotals,
} from "../src/features/workspace/workspace-model.ts"
import {
  applyRecordCommand,
  validateRecord,
  groupedAmounts,
  paidTotal,
} from "../src/features/workspace/management-model.ts"
import {
  decodeWorkspace,
  encodeWorkspace,
} from "../src/features/workspace/persistence.ts"
const now = "2026-12-02T09:00:00.000Z"
const guest = (eventId = "evt-1") => ({
  eventId,
  name: "Alex Example",
  email: "alex@example.com",
  status: "Pending",
  checkedIn: false,
  phone: "",
  notes: "",
})
const expense = (eventId = "evt-1") => ({
  eventId,
  title: "Fresh flowers",
  amount: 750.25,
  category: "Other",
  date: "2026-12-03",
  vendor: "Florist",
  status: "Pending",
  notes: "Table arrangements",
})
const task = () => ({
  eventId: "evt-1",
  title: "Prepare guest welcome packs",
  due: "2026-12-03",
  priority: "High",
  status: "To do",
  assignee: "Alex",
  notes: "One per guest",
})
const save = (data, kind, id, input, revision) =>
  applyRecordCommand(data, { kind, action: "save", id, input, revision, now })
const remove = (data, kind, id, revision) =>
  applyRecordCommand(data, { kind, action: "delete", id, revision, now })
test("attendee CRUD, RSVP transitions and check-in keep event summaries in sync", () => {
  let data = seedWorkspace()
  const before = data.events[0].attendees
  data = save(data, "attendee", "alex", guest())
  assert.equal(data.events[0].attendees, before)
  data = save(
    data,
    "attendee",
    "alex",
    { ...guest(), status: "Confirmed", checkedIn: true },
    1
  )
  assert.equal(data.events[0].attendees, before + 1)
  assert.equal(
    data.attendees.find((person) => person.id === "alex").checkedIn,
    true
  )
  data = save(data, "attendee", "alex", { ...guest(), status: "Declined" }, 2)
  assert.equal(data.events[0].attendees, before)
  data = remove(data, "attendee", "alex", 3)
  assert.ok(!data.attendees.some((person) => person.id === "alex"))
  assert.equal(
    decodeWorkspace(encodeWorkspace(data)).events[0].attendees,
    before
  )
})
test("moving a confirmed guest updates both events and rejects duplicate event emails", () => {
  let data = seedWorkspace()
  const one = data.events[0].attendees,
    two = data.events[1].attendees
  data = save(data, "attendee", "alex", { ...guest(), status: "Confirmed" })
  data = save(
    data,
    "attendee",
    "alex",
    { ...guest("evt-2"), status: "Confirmed" },
    1
  )
  assert.equal(data.events[0].attendees, one)
  assert.equal(data.events[1].attendees, two + 1)
  assert.throws(
    () =>
      save(data, "attendee", "second", {
        ...guest("evt-2"),
        email: "ALEX@example.com",
      }),
    /already on/
  )
  assert.doesNotThrow(() =>
    save(data, "attendee", "different-event", guest("evt-1"))
  )
})
test("capacity, invalid check-in and stale record writes are rejected", () => {
  let data = seedWorkspace()
  data = applyEventCommand(data, {
    type: "edit",
    id: "evt-1",
    input: { ...data.events[0], capacity: data.events[0].attendees },
    revision: 1,
    now,
  })
  assert.throws(
    () => save(data, "attendee", "full", { ...guest(), status: "Confirmed" }),
    /capacity/
  )
  assert.doesNotThrow(() =>
    save(data, "attendee", "waiting", { ...guest(), status: "Waitlisted" })
  )
  assert.throws(
    () => save(data, "attendee", "invalid", { ...guest(), checkedIn: true }),
    /confirmed/
  )
  data = save(data, "attendee", "pending", guest())
  assert.throws(
    () => save(data, "attendee", "pending", guest(), 8),
    /another tab/
  )
  assert.throws(() => remove(data, "attendee", "pending", 8), /another tab/)
})
test("task CRUD preserves workflow status, priority, deadline and assignee", () => {
  let data = save(seedWorkspace(), "task", "new-task", task())
  data = save(
    data,
    "task",
    "new-task",
    { ...task(), priority: "Low", status: "In progress", due: "2026-12-08" },
    1
  )
  let item = data.tasks.find((task) => task.id === "new-task")
  assert.equal(item.done, false)
  assert.equal(item.status, "In progress")
  assert.equal(item.priority, "Low")
  assert.equal(item.assignee, "Alex")
  data = save(data, "task", "new-task", { ...task(), status: "Done" }, 2)
  assert.equal(data.tasks.find((task) => task.id === "new-task").done, true)
  assert.equal(
    decodeWorkspace(encodeWorkspace(data)).tasks.find(
      (task) => task.id === "new-task"
    ).status,
    "Done"
  )
  data = remove(data, "task", "new-task", 3)
  assert.ok(!data.tasks.some((task) => task.id === "new-task"))
  assert.ok(validateRecord("task", { ...task(), due: "2026-02-30" }, data).due)
})
test("expense CRUD and paid/pending/cancelled transitions drive the ledger and dashboard", () => {
  let data = seedWorkspace()
  const before = data.events[0].spent
  data = save(data, "expense", "flowers", expense())
  assert.equal(data.events[0].spent, before)
  data = save(data, "expense", "flowers", { ...expense(), status: "Paid" }, 1)
  assert.equal(data.events[0].spent, before + 750.25)
  data = save(
    data,
    "expense",
    "flowers",
    { ...expense("evt-2"), status: "Paid", amount: 1200 },
    2
  )
  assert.equal(data.events[0].spent, before)
  assert.equal(data.events[1].spent, seedWorkspace().events[1].spent + 1200)
  data = save(
    data,
    "expense",
    "flowers",
    { ...expense("evt-2"), status: "Cancelled" },
    3
  )
  assert.equal(data.events[1].spent, seedWorkspace().events[1].spent)
  assert.ok(
    !groupedAmounts(data.expenses, "category").some(
      (item) => item.value === 1200
    )
  )
  data = remove(data, "expense", "flowers", 4)
  assert.ok(!data.expenses.some((item) => item.id === "flowers"))
  assert.equal(
    eventTotals(data.events).spent,
    seedWorkspace().events.reduce((sum, event) => sum + event.spent, 0)
  )
})
test("money aggregation uses cents and rejects fractional cents or non-positive expenses", () => {
  let data = seedWorkspace()
  data = save(data, "expense", "one", {
    ...expense(),
    amount: 0.1,
    status: "Paid",
  })
  data = save(data, "expense", "two", {
    ...expense(),
    amount: 0.2,
    status: "Paid",
  })
  assert.equal(
    paidTotal(data.expenses.filter((item) => ["one", "two"].includes(item.id))),
    0.3
  )
  assert.equal(
    groupedAmounts(
      data.expenses.filter((item) => ["one", "two"].includes(item.id)),
      "date"
    )[0].value,
    0.3
  )
  for (const amount of [-1, 0, NaN, Infinity, 0.001])
    assert.ok(validateRecord("expense", { ...expense(), amount }, data).amount)
})
test("v1 migration preserves existing summaries and creates transparent opening balances", () => {
  const seed = seedWorkspace()
  const omit = (record, keys) =>
    Object.fromEntries(
      Object.entries(record).filter(([key]) => !keys.includes(key))
    )
  const legacy = {
    events: seed.events.map((event) => omit(event, ["unlistedAttendees"])),
    attendees: seed.attendees.map((person) =>
      omit(person, ["checkedIn", "revision", "phone", "notes"])
    ),
    tasks: seed.tasks.map((task) =>
      omit(task, ["status", "revision", "assignee", "notes"])
    ),
    profile: seed.profile,
  }
  const migrated = decodeWorkspace(JSON.stringify({ version: 1, data: legacy }))
  assert.deepEqual(
    migrated.events.map((event) => event.attendees),
    legacy.events.map((event) => event.attendees)
  )
  assert.deepEqual(
    migrated.events.map((event) => event.spent),
    legacy.events.map((event) => event.spent)
  )
  assert.equal(migrated.expenses.length, 5)
  assert.ok(migrated.expenses.every((item) => item.isOpeningBalance))
  assert.equal(JSON.parse(encodeWorkspace(migrated)).version, 2)
  assert.deepEqual(decodeWorkspace(encodeWorkspace(migrated)), migrated)
})
test("editing an event preserves expense history unless the spending field changes", () => {
  let data = seedWorkspace()
  const opening = data.expenses[0]
  data = save(
    data,
    "expense",
    opening.id,
    {
      ...opening,
      title: "Venue deposit from prior budget",
      category: "Venue",
      vendor: "Local venue",
      status: "Pending",
    },
    opening.revision
  )
  const history = JSON.stringify(data.expenses)
  data = applyEventCommand(data, {
    type: "edit",
    id: "evt-1",
    revision: data.events[0].revision,
    input: { ...data.events[0], title: "Renamed event", budget: 180000 },
    now,
  })
  assert.equal(JSON.stringify(data.expenses), history)
  data = save(data, "expense", "new-paid", {
    ...expense(),
    status: "Paid",
    amount: 1000,
  })
  assert.throws(
    () =>
      applyEventCommand(data, {
        type: "edit",
        id: "evt-1",
        input: { ...data.events[0], spent: 0 },
        revision: data.events[0].revision,
        now,
      }),
    /expense ledger/
  )
})
test("event deletion cascades expenses and snapshots reject orphaned or inconsistent financial records", () => {
  let data = seedWorkspace()
  data = save(data, "expense", "cost", expense())
  const removed = applyEventCommand(data, { type: "delete", id: "evt-1" })
  assert.ok(!removed.expenses.some((item) => item.eventId === "evt-1"))
  assert.doesNotThrow(() => decodeWorkspace(encodeWorkspace(removed)))
  const broken = {
    ...data,
    events: data.events.map((event) =>
      event.id === "evt-1" ? { ...event, spent: 1 } : event
    ),
  }
  assert.throws(() => decodeWorkspace(encodeWorkspace(broken)), /summaries/)
  assert.throws(
    () =>
      decodeWorkspace(
        encodeWorkspace({
          ...data,
          expenses: [{ ...data.expenses[0], eventId: "missing" }],
        })
      ),
    /expense/
  )
})
