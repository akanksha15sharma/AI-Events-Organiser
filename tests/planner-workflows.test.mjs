import test from "node:test"
import assert from "node:assert/strict"
import {
  seedWorkspace,
  applyEventCommand,
} from "../src/features/workspace/workspace-model.ts"
import { applyRecordCommand } from "../src/features/workspace/management-model.ts"
import {
  decodeWorkspace,
  encodeWorkspace,
} from "../src/features/workspace/persistence.ts"
import {
  generatePlan,
  plannerInputFromEvent,
  savePlannerDraft,
  applyPlannerPlan,
  reviewPlan,
  validatePlannerInput,
  plannerAvailableBudget,
} from "../src/features/planner/planner-model.ts"
import {
  parsePlannerPlan,
  parseSchedule,
} from "../src/features/planner/planner-schema.ts"
const now = "2026-12-01T10:00:00.000Z"
const options = {
  saveEventPlan: true,
  addTasks: true,
  addEstimates: true,
  updateBudget: false,
}
function setup() {
  const data = seedWorkspace(),
    event = data.events[0],
    input = plannerInputFromEvent(event),
    plan = generatePlan(event, input, data.expenses, "plan-one", now)
  return { data, event, input, plan }
}
test("generation is deterministic and specific to category, duration, venue, audience and keywords", () => {
  const { data, event, input, plan } = setup()
  assert.deepEqual(
    generatePlan(event, input, data.expenses, "plan-one", now),
    plan
  )
  assert.equal(plan.schedule[0].start, event.time)
  assert.equal(plan.schedule.at(-1).end, "12:00")
  assert.equal(
    plan.tasks[0].due,
    "2026-12-01",
    "near-term tasks are clamped to today rather than generating unnecessary overdue work"
  )
  const workshop = { ...data.events[1], location: "Online · Zoom" },
    brief = {
      ...plannerInputFromEvent(workshop),
      brief: "An accessible, sustainable workshop",
      duration: 60,
    }
  const generated = generatePlan(
    workshop,
    brief,
    data.expenses,
    "workshop-plan",
    now
  )
  assert.equal(generated.schedule.length, 4)
  assert.ok(
    generated.schedule.some((item) => item.title.includes("demonstration"))
  )
  assert.ok(generated.tasks.some((item) => item.id === "task-access"))
  assert.ok(generated.tasks.some((item) => item.id === "task-sustainability"))
  assert.equal(generated.estimates[0].amount, 0)
  assert.equal(generated.schedule.at(-1).end, "11:30")
  assert.equal(
    generated.estimates.reduce(
      (sum, item) => sum + Math.round(item.amount * 100),
      0
    ),
    Math.round(
      plannerAvailableBudget(workshop, data.expenses, brief.budget) * 100
    )
  )
})
test("input validation respects registrations, event time windows and zero budgets", () => {
  const { event, input } = setup()
  assert.ok(
    validatePlannerInput({ ...input, guests: event.attendees - 1 }, event)
      .guests
  )
  assert.ok(
    validatePlannerInput({ ...input, guests: event.capacity + 1 }, event).guests
  )
  assert.ok(validatePlannerInput({ ...input, duration: 20 }, event).duration)
  assert.ok(validatePlannerInput({ ...input, brief: " " }, event).brief)
  assert.ok(validatePlannerInput({ ...input, budget: NaN }, event).budget)
  assert.ok(validatePlannerInput({ ...input, budget: 0.001 }, event).budget)
  assert.deepEqual(validatePlannerInput({ ...input, budget: 0 }, event), {})
  assert.ok(
    validatePlannerInput(
      { ...input, duration: 180 },
      { ...event, endTime: "10:00" }
    ).duration
  )
})
test("edited schedules reject overlaps, reversed times, duplicate IDs and invalid suggestions", () => {
  const { plan } = setup()
  assert.throws(
    () => parseSchedule([{ ...plan.schedule[0], end: "08:00" }]),
    /increasing times/
  )
  assert.throws(
    () =>
      parseSchedule([
        plan.schedule[0],
        { ...plan.schedule[1], start: plan.schedule[0].start },
      ]),
    /overlap/
  )
  assert.throws(
    () => parseSchedule([plan.schedule[0], plan.schedule[0]]),
    /Duplicate/
  )
  assert.throws(
    () =>
      parsePlannerPlan({
        ...plan,
        tasks: [{ ...plan.tasks[0], due: "2026-02-30" }],
      }),
    /task suggestion/
  )
  assert.throws(
    () =>
      parsePlannerPlan({
        ...plan,
        estimates: [{ ...plan.estimates[0], amount: 0, selected: true }],
      }),
    /Budget estimates/
  )
  assert.throws(
    () =>
      parsePlannerPlan({
        ...plan,
        checklist: [{ ...plan.checklist[0], title: " " }],
      }),
    /Checklist/
  )
})
test("saving a draft persists edits without changing the event, tasks or ledger", () => {
  const { data, plan } = setup(),
    before = JSON.stringify(data.events)
  const edited = {
    ...plan,
    schedule: plan.schedule.map((item, index) =>
      index ? item : { ...item, title: "Edited welcome" }
    ),
    checklist: plan.checklist.map((item, index) =>
      index ? item : { ...item, done: true }
    ),
  }
  const saved = savePlannerDraft(data, edited, now)
  assert.equal(saved.plan.revision, 1)
  assert.equal(JSON.stringify(saved.data.events), before)
  assert.equal(saved.data.tasks.length, data.tasks.length)
  assert.equal(saved.data.expenses.length, data.expenses.length)
  const restored = decodeWorkspace(encodeWorkspace(saved.data))
  assert.equal(restored.plans[0].schedule[0].title, "Edited welcome")
  assert.equal(restored.plans[0].checklist[0].done, true)
  assert.equal(data.plans.length, 0)
})
test("applying a plan atomically adds selected tasks, pending estimates and an event snapshot", () => {
  const { data, event, plan } = setup(),
    before = JSON.stringify(data)
  const edited = {
    ...plan,
    tasks: plan.tasks.map((item, index) => ({ ...item, selected: index < 2 })),
    checklist: plan.checklist.map((item, index) => ({
      ...item,
      done: index === 0,
    })),
  }
  const applied = applyPlannerPlan(data, edited, options, now)
  assert.equal(applied.addedTasks, 2)
  assert.equal(applied.addedEstimates, 5)
  assert.equal(applied.data.events[0].spent, event.spent)
  assert.equal(applied.data.events[0].attendees, event.attendees)
  assert.equal(applied.data.events[0].schedule.length, plan.schedule.length)
  assert.equal(applied.data.events[0].planningChecklist[0].done, true)
  assert.equal(applied.data.events[0].endTime, "12:00")
  assert.ok(
    applied.data.expenses
      .filter((item) => item.planId === plan.id)
      .every((item) => item.status === "Pending")
  )
  assert.equal(
    decodeWorkspace(encodeWorkspace(applied.data)).plans[0].appliedAt,
    now
  )
  assert.equal(JSON.stringify(data), before)
})
test("reapplying does not duplicate generated records", () => {
  const { data, plan } = setup(),
    first = applyPlannerPlan(data, plan, options, now),
    again = applyPlannerPlan(first.data, first.plan, options, now)
  assert.equal(again.addedTasks, 0)
  assert.equal(again.addedEstimates, 0)
  assert.equal(again.data.tasks.length, first.data.tasks.length)
  assert.equal(again.data.expenses.length, first.data.expenses.length)
  assert.equal(again.data.plans.length, 1)
  assert.equal(again.plan.revision, 2)
})
test("manual edits and completed/paid records retain provenance and survive regeneration", () => {
  const { data, plan } = setup(),
    first = applyPlannerPlan(data, plan, options, now)
  const task = first.data.tasks.find((item) => item.planId === plan.id),
    cost = first.data.expenses.find((item) => item.planId === plan.id)
  let changed = applyRecordCommand(first.data, {
    kind: "task",
    action: "save",
    id: task.id,
    revision: task.revision,
    input: {
      title: "Manually refined task",
      eventId: task.eventId,
      due: task.due,
      priority: "Low",
      status: "Done",
      assignee: "Alex",
      notes: "Keep my edits",
    },
    now,
  })
  changed = applyRecordCommand(changed, {
    kind: "expense",
    action: "save",
    id: cost.id,
    revision: cost.revision,
    input: { ...cost, title: "Verified venue quote", status: "Paid" },
    now,
  })
  assert.equal(
    changed.tasks.find((item) => item.id === task.id).planId,
    plan.id
  )
  const regenerated = generatePlan(
    changed.events[0],
    plan.input,
    changed.expenses,
    plan.id,
    now,
    first.plan
  )
  const result = applyPlannerPlan(changed, regenerated, options, now)
  assert.equal(result.addedTasks, 0)
  assert.equal(result.addedEstimates, 0)
  assert.equal(
    result.data.tasks.find((item) => item.id === task.id).title,
    "Manually refined task"
  )
  assert.equal(result.data.tasks.find((item) => item.id === task.id).done, true)
  assert.equal(
    result.data.expenses.find((item) => item.id === cost.id).status,
    "Paid"
  )
  assert.equal(
    result.data.expenses.find((item) => item.id === cost.id).title,
    "Verified venue quote"
  )
})
test("stale event contexts and stale saved drafts are rejected without changing records", () => {
  const { data, event, plan } = setup(),
    changed = applyEventCommand(data, {
      type: "edit",
      id: event.id,
      input: { ...event, title: "Changed elsewhere" },
      revision: 1,
      now,
    })
  assert.throws(
    () => applyPlannerPlan(changed, plan, options, now),
    /event changed/
  )
  const saved = savePlannerDraft(data, plan, now)
  assert.throws(() => savePlannerDraft(saved.data, plan, now), /draft changed/)
  assert.throws(
    () => applyPlannerPlan(saved.data, plan, options, now),
    /draft changed/
  )
  assert.equal(data.tasks.length, 5)
})
test("apply options preserve allocations, spending and unrelated records", () => {
  const { data, plan, event } = setup(),
    larger = generatePlan(
      event,
      { ...plan.input, budget: 200000 },
      data.expenses,
      "plan-one",
      now
    )
  assert.throws(
    () => applyPlannerPlan(data, larger, options, now),
    /uncommitted/
  )
  const result = applyPlannerPlan(
    data,
    larger,
    { ...options, updateBudget: true },
    now
  )
  assert.equal(result.data.events[0].budget, 200000)
  assert.equal(result.data.events[0].spent, event.spent)
  assert.deepEqual(result.data.events[1], data.events[1])
  const scheduleOnly = applyPlannerPlan(
    data,
    plan,
    {
      saveEventPlan: true,
      addTasks: false,
      addEstimates: false,
      updateBudget: false,
    },
    now
  )
  assert.equal(scheduleOnly.data.tasks.length, data.tasks.length)
  assert.equal(scheduleOnly.data.expenses.length, data.expenses.length)
  assert.equal(scheduleOnly.data.events[0].budget, event.budget)
  assert.throws(
    () =>
      reviewPlan(data, plan, {
        saveEventPlan: false,
        addTasks: false,
        addEstimates: false,
        updateBudget: false,
      }),
    /at least one/
  )
})
test("zero remaining budget, invalid schedule windows, deadlines and inactive events are handled", () => {
  const { data, event, input, plan } = setup()
  const zero = generatePlan(
    event,
    { ...input, budget: 0 },
    data.expenses,
    "zero-plan",
    now
  )
  assert.ok(zero.estimates.every((item) => item.amount === 0 && !item.selected))
  assert.equal(applyPlannerPlan(data, zero, options, now).addedEstimates, 0)
  const outside = {
    ...plan,
    schedule: [{ ...plan.schedule[0], start: "08:00", end: "08:30" }],
  }
  assert.throws(
    () => applyPlannerPlan(data, outside, options, now),
    /time window/
  )
  assert.throws(
    () =>
      applyPlannerPlan(
        data,
        { ...plan, tasks: [{ ...plan.tasks[0], due: "2027-01-01" }] },
        options,
        now
      ),
    /on or before/
  )
  assert.throws(
    () =>
      applyPlannerPlan(
        {
          ...data,
          events: data.events.map((item) => ({ ...item, status: "Cancelled" })),
        },
        plan,
        options,
        now
      ),
    /Reactivate/
  )
})
test("event deletion removes drafts and generated records; ordinary edits preserve applied content", () => {
  const { data, plan } = setup(),
    first = applyPlannerPlan(data, plan, options, now),
    event = first.data.events[0]
  const edited = applyEventCommand(first.data, {
    type: "edit",
    id: event.id,
    input: { ...event, location: "A better location" },
    revision: event.revision,
    now,
  })
  assert.deepEqual(edited.events[0].schedule, event.schedule)
  assert.deepEqual(edited.events[0].planningChecklist, event.planningChecklist)
  const deleted = applyEventCommand(edited, { type: "delete", id: event.id })
  assert.equal(deleted.plans.length, 0)
  assert.ok(!deleted.tasks.some((item) => item.eventId === event.id))
  assert.ok(!deleted.expenses.some((item) => item.eventId === event.id))
  assert.doesNotThrow(() => decodeWorkspace(encodeWorkspace(deleted)))
})
test("v2 snapshots migrate without losing records; invalid planner links are preserved as read errors", () => {
  const { data, plan } = setup(),
    old = { ...data }
  delete old.plans
  const migrated = decodeWorkspace(JSON.stringify({ version: 2, data: old }))
  assert.equal(migrated.plans.length, 0)
  assert.equal(migrated.events.length, data.events.length)
  assert.equal(migrated.expenses.length, data.expenses.length)
  const saved = savePlannerDraft(data, plan, now).data
  assert.throws(
    () =>
      decodeWorkspace(
        encodeWorkspace({
          ...saved,
          plans: [{ ...saved.plans[0], eventId: "missing" }],
        })
      ),
    /broken event/
  )
  assert.throws(
    () =>
      decodeWorkspace(
        encodeWorkspace({ ...saved, plans: [saved.plans[0], saved.plans[0]] })
      ),
    /duplicate/
  )
})
test("regenerating after a generated task moves preserves it and avoids identifier conflicts", () => {
  const { data, plan } = setup(),
    first = applyPlannerPlan(data, plan, options, now)
  const task = first.data.tasks.find((item) => item.planId === plan.id)
  const moved = applyRecordCommand(first.data, {
    kind: "task",
    action: "save",
    id: task.id,
    revision: task.revision,
    input: {
      title: task.title,
      eventId: "evt-2",
      due: task.due,
      priority: task.priority,
      status: "To do",
      assignee: "",
      notes: "Moved on purpose",
    },
    now,
  })
  assert.equal(
    moved.tasks.find((item) => item.id === task.id).planId,
    undefined
  )
  const regenerated = generatePlan(
    moved.events[0],
    plan.input,
    moved.expenses,
    plan.id,
    now,
    first.plan
  )
  const applied = applyPlannerPlan(moved, regenerated, options, now)
  assert.equal(applied.addedTasks, 1)
  assert.equal(
    applied.data.tasks.find((item) => item.id === task.id).eventId,
    "evt-2"
  )
  assert.equal(
    new Set(applied.data.tasks.map((item) => item.id)).size,
    applied.data.tasks.length
  )
})
