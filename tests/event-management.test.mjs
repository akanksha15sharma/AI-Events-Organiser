import test from "node:test"
import assert from "node:assert/strict"
import {
  seedWorkspace,
  applyEventCommand,
  validateEvent,
  selectEvents,
  eventTotals,
  upcomingEvents,
  indiaNow,
} from "../src/features/workspace/workspace-model.ts"
import {
  decodeWorkspace,
  encodeWorkspace,
  writeWorkspace,
  readWorkspace,
  STORAGE_KEY,
} from "../src/features/workspace/persistence.ts"
const now = "2026-12-01T10:00:00.000Z"
const valid = () => ({
  title: "Community gathering",
  category: "Networking",
  date: "2026-12-10",
  time: "10:00",
  endTime: "12:00",
  location: "Community Studio",
  attendees: 12,
  capacity: 30,
  status: "Draft",
  description: "A thoughtful conversation.",
  budget: 10000,
  spent: 2500,
})
class MemoryStorage {
  map = new Map()
  getItem(key) {
    return this.map.get(key) ?? null
  }
  setItem(key, value) {
    this.map.set(key, value)
  }
  removeItem(key) {
    this.map.delete(key)
  }
}
test("create/edit survives serialization, updates linked labels, and retains identity", () => {
  let data = seedWorkspace()
  data = applyEventCommand(data, {
    type: "create",
    input: valid(),
    id: "new-event",
    now,
  })
  assert.equal(data.events.length, 6)
  assert.equal(
    data.events.find((event) => event.id === "new-event").revision,
    1
  )
  const before = data.events.find((event) => event.id === "evt-1")
  data = applyEventCommand(data, {
    type: "edit",
    id: before.id,
    input: { ...before, title: "Updated summit", date: "2027-01-12" },
    revision: 1,
    now,
  })
  assert.equal(data.events.find((event) => event.id === before.id).revision, 2)
  assert.ok(
    data.tasks
      .filter((task) => task.eventId === before.id)
      .every((task) => task.event === "Updated summit")
  )
  assert.ok(
    data.attendees
      .filter((person) => person.eventId === before.id)
      .every((person) => person.event === "Updated summit")
  )
  const loaded = decodeWorkspace(encodeWorkspace(data))
  assert.equal(
    loaded.events.find((event) => event.id === before.id).date,
    "2027-01-12"
  )
  assert.equal(
    loaded.events.find((event) => event.id === "new-event").description,
    valid().description
  )
})
test("duplicate resets registrations, spending and state without copying linked records", () => {
  const data = seedWorkspace(),
    next = applyEventCommand(data, {
      type: "duplicate",
      id: "evt-1",
      newId: "copy",
      now,
    })
  const duplicate = next.events.find((event) => event.id === "copy")
  assert.equal(duplicate.status, "Draft")
  assert.equal(duplicate.attendees, 0)
  assert.equal(duplicate.spent, 0)
  assert.equal(duplicate.budget, data.events[0].budget)
  assert.equal(duplicate.revision, 1)
  assert.match(duplicate.title, /\(copy\)$/)
  assert.equal(next.tasks.length, data.tasks.length)
  assert.equal(next.attendees.length, data.attendees.length)
  assert.equal(data.events.length, 5)
})
test("delete removes only linked records and an intentionally empty workspace stays empty", () => {
  let data = seedWorkspace(),
    initial = data.events.length
  const next = applyEventCommand(data, {
    type: "delete",
    id: "evt-1",
    revision: 1,
  })
  assert.equal(next.events.length, initial - 1)
  assert.ok(!next.tasks.some((task) => task.eventId === "evt-1"))
  assert.ok(!next.attendees.some((person) => person.eventId === "evt-1"))
  assert.ok(next.tasks.some((task) => task.eventId === "evt-2"))
  for (const event of [...data.events])
    data = applyEventCommand(data, { type: "delete", id: event.id })
  assert.deepEqual(decodeWorkspace(encodeWorkspace(data)).events, [])
  assert.deepEqual(eventTotals(data.events), {
    budget: 0,
    spent: 0,
    remaining: 0,
    attendees: 0,
  })
})
test("stale edits/deletes and unknown IDs are rejected rather than overwriting newer state", () => {
  const data = seedWorkspace(),
    input = { ...data.events[0], title: "First edit" }
  const updated = applyEventCommand(data, {
    type: "edit",
    id: input.id,
    input,
    revision: 1,
    now,
  })
  assert.throws(
    () =>
      applyEventCommand(updated, {
        type: "edit",
        id: input.id,
        input,
        revision: 1,
        now,
      }),
    /changed in another tab/
  )
  assert.throws(
    () =>
      applyEventCommand(updated, { type: "delete", id: input.id, revision: 1 }),
    /changed in another tab/
  )
  assert.throws(
    () =>
      applyEventCommand(updated, {
        type: "duplicate",
        id: "missing",
        newId: "copy",
        now,
      }),
    /no longer exists/
  )
  assert.throws(
    () =>
      applyEventCommand(data, {
        type: "create",
        id: "evt-1",
        input: valid(),
        now,
      }),
    /identifier already exists/
  )
})
test("validation catches impossible dates, inverted times, whitespace, capacity and unsafe covers", () => {
  assert.deepEqual(validateEvent(valid()), {})
  for (const [field, value] of [
    ["title", "   "],
    ["date", "2026-02-30"],
    ["endTime", "09:00"],
    ["capacity", 1.5],
    ["attendees", 31],
    ["location", " "],
    ["budget", NaN],
    ["spent", -1],
    ["coverImage", "data:image/svg+xml;base64,PHN2Zz4="],
    ["status", "invalid"],
  ]) {
    assert.ok(
      validateEvent({ ...valid(), [field]: value })[field],
      `${field} should be rejected`
    )
  }
  assert.ok(
    validateEvent({
      ...valid(),
      coverImage: "data:image/png;base64," + "A".repeat(550000),
    }).coverImage
  )
  assert.equal(
    validateEvent({ ...valid(), spent: 20000 }).spent,
    undefined,
    "Overspending is represented, not silently clamped"
  )
})
test("search/status/category/date filters combine and sorting never mutates source records", () => {
  const data = seedWorkspace(),
    original = data.events.map((event) => event.id)
  assert.equal(
    selectEvents(data.events, { search: "  mUmBaI ", status: "Confirmed" })
      .length,
    1
  )
  assert.equal(
    selectEvents(data.events, {
      category: "Workshop",
      from: "2026-12-01",
      to: "2026-12-09",
    })[0].id,
    "evt-2"
  )
  assert.equal(
    selectEvents(data.events, { from: "2026-12-20", to: "2026-12-01" }).length,
    0
  )
  assert.equal(
    selectEvents(data.events, { sort: "attendees" })[0].attendees,
    248
  )
  assert.equal(selectEvents(data.events, { sort: "date-desc" })[0].id, "evt-5")
  assert.deepEqual(
    data.events.map((event) => event.id),
    original
  )
  assert.equal(selectEvents(data.events, { search: "no such event" }).length, 0)
})
test("upcoming dates and budgets follow edited records, exclude cancellations and use IST", () => {
  const data = seedWorkspace()
  const before = eventTotals(data.events)
  assert.equal(indiaNow(new Date("2026-12-01T20:00:00Z")), "2026-12-02T01:30")
  assert.equal(upcomingEvents(data.events, "2026-12-09T00:00").length, 3)
  const input = { ...data.events[0], status: "Cancelled" }
  const next = applyEventCommand(data, {
    type: "edit",
    id: input.id,
    input,
    revision: 1,
    now,
  })
  assert.equal(upcomingEvents(next.events, "2026-12-01T00:00").length, 4)
  assert.equal(eventTotals(next.events).budget, before.budget - input.budget)
  assert.equal(
    eventTotals(next.events).attendees,
    before.attendees - input.attendees
  )
})
test("persistence rejects corrupt, future, invalid and duplicate records without replacing the stored copy", () => {
  const storage = new MemoryStorage(),
    data = seedWorkspace()
  writeWorkspace(storage, data)
  assert.equal(readWorkspace(storage).events.length, 5)
  for (const raw of [
    "not json",
    JSON.stringify({ version: 99, data }),
    JSON.stringify({
      version: 1,
      data: { ...data, events: [data.events[0], data.events[0]] },
    }),
    JSON.stringify({
      version: 1,
      data: { ...data, events: [{ ...data.events[0], capacity: -1 }] },
    }),
  ]) {
    storage.setItem(STORAGE_KEY, raw)
    assert.throws(() => readWorkspace(storage))
    assert.equal(storage.getItem(STORAGE_KEY), raw)
  }
})
test("storage failure retains the previously saved bytes", () => {
  const storage = new MemoryStorage(),
    data = seedWorkspace()
  writeWorkspace(storage, data)
  const before = storage.getItem(STORAGE_KEY)
  storage.setItem = () => {
    throw new Error("QuotaExceededError")
  }
  assert.throws(
    () =>
      writeWorkspace(storage, {
        ...data,
        events: [],
        expenses: [],
        tasks: [],
        attendees: [],
      }),
    /Quota/
  )
  assert.equal(storage.getItem(STORAGE_KEY), before)
})
