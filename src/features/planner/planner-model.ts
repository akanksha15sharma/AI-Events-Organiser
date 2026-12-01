import { indiaNow } from "../workspace/workspace-model.ts"
import {
  applyRecordCommand,
  cents,
  validRecordDate,
} from "../workspace/management-model.ts"
import type {
  Expense,
  OrganiserEvent,
  WorkspaceData,
} from "../workspace/types.ts"
import type {
  PlannerInput,
  PlannerPlan,
  ApplyPlanOptions,
} from "./planner-types.ts"
import { parsePlannerPlan, validTime } from "./planner-schema.ts"
export const toMinutes = (value: string) =>
  Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5))
export const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`
export function daysBefore(date: string, days: number) {
  const value = new Date(`${date}T12:00:00Z`)
  value.setUTCDate(value.getUTCDate() - days)
  return value.toISOString().slice(0, 10) < "2000-01-01"
    ? "2000-01-01"
    : value.toISOString().slice(0, 10)
}
export function plannerAvailableBudget(
  event: OrganiserEvent,
  expenses: Expense[],
  budget = event.budget ?? 0
) {
  const pending = expenses
    .filter((item) => item.eventId === event.id && item.status === "Pending")
    .reduce((sum, item) => sum + cents(item.amount), 0)
  return Math.max(0, cents(budget) - cents(event.spent ?? 0) - pending) / 100
}
export function validatePlannerInput(
  input: PlannerInput,
  event: OrganiserEvent
): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!input.brief.trim() || input.brief.length > 1000)
    errors.brief = "Describe the event’s purpose in 1–1,000 characters."
  if (
    !Number.isInteger(input.guests) ||
    input.guests < Math.max(1, event.attendees) ||
    input.guests > event.capacity
  )
    errors.guests = `Plan for between ${Math.max(1, event.attendees)} and ${event.capacity} guests to cover current registrations and capacity.`
  if (
    !Number.isFinite(input.budget) ||
    input.budget < 0 ||
    input.budget > 100000000 ||
    cents(input.budget) / 100 !== input.budget
  )
    errors.budget =
      "Enter an allocated budget from ₹0 to ₹10,00,00,000, with at most two decimals."
  const availableMinutes =
    (event.endTime ? toMinutes(event.endTime) : 1439) - toMinutes(event.time)
  if (
    !Number.isInteger(input.duration) ||
    input.duration < 30 ||
    input.duration > 720 ||
    input.duration > availableMinutes
  )
    errors.duration = `Use a whole-minute duration between 30 and ${Math.min(720, availableMinutes)} minutes within this event’s same-day time window.`
  if (!["Balanced", "Experience-first", "Lean"].includes(input.style))
    errors.style = "Choose a supported planning approach."
  return errors
}
const agendas = {
  Conference: [
    "Welcome & registration",
    "Opening keynote & shared vision",
    "Panel conversations & questions",
    "A break to connect",
    "Focused discussions & takeaways",
    "Closing reflections & next steps",
  ],
  Workshop: [
    "Welcome & creative warm-up",
    "Guided demonstration",
    "Hands-on practice",
    "Refreshment & reflection break",
    "Share work & gather feedback",
    "Wrap-up & next steps",
  ],
  Networking: [
    "Arrivals & easy introductions",
    "Hosted icebreakers",
    "Small-group conversations",
    "Refreshments & open networking",
    "Focused connection circles",
    "Closing introductions & follow-up",
  ],
  Celebration: [
    "Guest arrivals & welcome",
    "Opening toast & shared stories",
    "The main celebration",
    "A little breathing room",
    "Dinner & time together",
    "A thoughtful closing moment",
  ],
} as const
export function generatePlan(
  event: OrganiserEvent,
  input: PlannerInput,
  expenses: Expense[],
  id: string,
  now: string,
  previous?: PlannerPlan
): PlannerPlan {
  const errors = validatePlannerInput(input, event)
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0])
  const online = /online|virtual|meet\b|zoom|teams\b/i.test(event.location)
  const accessible = /accessib|inclusive|wheelchair|mobility/i.test(input.brief)
  const sustainable = /sustainab|eco.friend|low.waste|reusab/i.test(input.brief)
  const titles =
    input.duration < 90
      ? [
          agendas[event.category][0],
          agendas[event.category][1],
          agendas[event.category][2],
          agendas[event.category][5],
        ]
      : [...agendas[event.category]]
  const base = Math.floor(input.duration / titles.length),
    remainder = input.duration % titles.length
  let cursor = toMinutes(event.time)
  const schedule = titles.map((title, index) => {
    const start = cursor
    cursor += base + (index < remainder ? 1 : 0)
    return {
      id: `slot-${index + 1}`,
      title,
      start: toTime(start),
      end: toTime(cursor),
      notes:
        index === 0
          ? `Welcome approximately ${input.guests} guests${online ? " and check virtual access" : " at the venue"}.`
          : index === titles.length - 1
            ? "Capture takeaways and the next small step."
            : "Adjust the host, activity and materials to your audience.",
    }
  })
  const available = plannerAvailableBudget(event, expenses, input.budget)
  const weights = online
    ? [0, 10, 60, 20, 10]
    : input.style === "Lean"
      ? [25, 25, 20, 10, 20]
      : input.style === "Experience-first"
        ? [25, 30, 25, 10, 10]
        : [35, 25, 20, 10, 10]
  const estimateTitles = [
    online ? "Virtual platform & setup" : "Venue & technical setup",
    "Food & refreshments",
    event.category === "Workshop"
      ? "Workshop materials & facilitation"
      : "Programme & experience",
    "Guest communications",
    "Contingency reserve",
  ]
  const categories: Expense["category"][] = [
    online ? "Equipment" : "Venue",
    "Catering",
    event.category === "Workshop" ? "Equipment" : "Speakers",
    "Marketing",
    "Other",
  ]
  let allocated = 0
  const estimates = weights.map((weight, index) => {
    const amount =
      index === weights.length - 1
        ? cents(available) - allocated
        : Math.floor((cents(available) * weight) / 100)
    allocated += amount
    return {
      id: `estimate-${index + 1}`,
      title: estimateTitles[index],
      category: categories[index],
      amount: amount / 100,
      selected: amount > 0,
    }
  })
  const today = indiaNow(new Date(now)).slice(0, 10)
  const deadline = (days: number) =>
    event.date < today
      ? daysBefore(event.date, days)
      : [today, daysBefore(event.date, days)].sort()[1]
  const tasks: PlannerPlan["tasks"] = [
    {
      id: "task-logistics",
      title: online
        ? "Confirm meeting access, captions and technical host"
        : "Confirm venue access, seating and technical setup",
      due: deadline(14),
      priority: "High",
      assignee: "",
      notes: `Check capacity for ${input.guests} guests and review ${event.location}.`,
      selected: true,
    },
    {
      id: "task-programme",
      title:
        event.category === "Workshop"
          ? "Prepare workshop materials and facilitator notes"
          : event.category === "Conference"
            ? "Confirm speakers and the running order"
            : event.category === "Networking"
              ? "Prepare introductions and conversation prompts"
              : "Confirm the celebration running order",
      due: deadline(10),
      priority: "High",
      assignee: "",
      notes: "Review the editable agenda with the people delivering it.",
      selected: true,
    },
    {
      id: "task-guests",
      title:
        input.guests > 100
          ? "Organise registration lanes and guest communications"
          : "Review the guest list and arrival information",
      due: deadline(7),
      priority: "Medium",
      assignee: "",
      notes:
        "Use the attendee directory to record RSVPs; this planner sends no invitations.",
      selected: true,
    },
    {
      id: "task-budget",
      title: "Validate cost estimates with vendors",
      due: deadline(7),
      priority: "High",
      assignee: "",
      notes: `Rule-based estimates are placeholders, not quotes. Approach: ${input.style}.`,
      selected: true,
    },
    {
      id: "task-final",
      title: "Review the final checklist and contingency plan",
      due: deadline(1),
      priority: "Medium",
      assignee: "",
      notes: "Confirm contacts, timing, access and what to do if plans change.",
      selected: true,
    },
  ]
  if (accessible)
    tasks.push({
      id: "task-access",
      title: "Review accessibility needs and inclusive participation",
      due: deadline(10),
      priority: "High",
      assignee: "",
      notes:
        "Check access, captions, seating and communication preferences with guests.",
      selected: true,
    })
  if (sustainable)
    tasks.push({
      id: "task-sustainability",
      title: "Plan reusable materials and reduce avoidable waste",
      due: deadline(7),
      priority: "Medium",
      assignee: "",
      notes:
        "Discuss material reuse and waste collection with the venue and vendors.",
      selected: true,
    })
  return parsePlannerPlan({
    id: previous?.id ?? id,
    eventId: event.id,
    revision: previous?.revision ?? 0,
    sourceEventRevision: event.revision ?? 1,
    category: event.category,
    input: { ...input, brief: input.brief.trim() },
    signals: [
      `${event.category} structure`,
      `${input.guests > 100 ? "Large" : "Small-to-medium"} gathering`,
      online ? "Online venue" : "In-person venue",
      `${input.style} allocation`,
      ...(accessible ? ["Accessibility request"] : []),
      ...(sustainable ? ["Sustainability request"] : []),
    ],
    schedule,
    tasks,
    estimates,
    checklist: [
      {
        id: "check-purpose",
        title:
          "Confirm the purpose and the experience guests should leave with.",
        done: false,
      },
      {
        id: "check-venue",
        title: online
          ? "Test the joining link, captions and backup host."
          : "Check venue access, transport and arrival signage.",
        done: false,
      },
      {
        id: "check-people",
        title: "Review RSVPs, dietary requirements and accessibility needs.",
        done: false,
      },
      {
        id: "check-budget",
        title:
          "Replace planning estimates with verified quotes before spending.",
        done: false,
      },
      {
        id: "check-timing",
        title: "Share the running order and contact list with the event team.",
        done: false,
      },
      {
        id: "check-backup",
        title: "Review a backup plan for delays or technical difficulties.",
        done: false,
      },
    ],
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
    appliedAt: previous?.appliedAt,
  })
}
export function savePlannerDraft(
  data: WorkspaceData,
  value: PlannerPlan,
  now: string
): { data: WorkspaceData; plan: PlannerPlan } {
  const plan = parsePlannerPlan(value)
  if (!data.events.some((event) => event.id === plan.eventId))
    throw new Error("The target event no longer exists.")
  const current = data.plans.find((item) => item.eventId === plan.eventId)
  if (
    (current && current.id !== plan.id) ||
    plan.revision !== (current?.revision ?? 0)
  )
    throw new Error(
      "This planner draft changed in another tab. Reload its latest saved version before continuing."
    )
  const saved = {
    ...plan,
    revision: (current?.revision ?? 0) + 1,
    updatedAt: now,
  }
  return {
    data: {
      ...data,
      plans: [
        ...data.plans.filter((item) => item.eventId !== plan.eventId),
        saved,
      ],
    },
    plan: saved,
  }
}
export function planRecordExists(
  data: WorkspaceData,
  kind: "task" | "expense",
  planId: string,
  itemId: string
) {
  return (kind === "task" ? data.tasks : data.expenses).some(
    (item) => item.planId === planId && item.planItemId === itemId
  )
}
export function reviewPlan(
  data: WorkspaceData,
  value: PlannerPlan,
  options: ApplyPlanOptions
) {
  const plan = parsePlannerPlan(value),
    event = data.events.find((item) => item.id === plan.eventId)
  if (!event) throw new Error("The target event no longer exists.")
  if (event.status === "Cancelled" || event.status === "Completed")
    throw new Error(
      "Reactivate this event as Draft or Confirmed before applying a plan."
    )
  if ((event.revision ?? 1) !== plan.sourceEventRevision)
    throw new Error(
      "The event changed since this plan was generated or applied. Regenerate from the latest event context, then review again."
    )
  const issues = validatePlannerInput(plan.input, event)
  if (Object.keys(issues).length) throw new Error(Object.values(issues)[0])
  if (
    !options.saveEventPlan &&
    !options.addTasks &&
    !options.addEstimates &&
    !options.updateBudget
  )
    throw new Error("Choose at least one part of the plan to apply.")
  if (
    options.saveEventPlan &&
    (!plan.schedule.length || !plan.checklist.length)
  )
    throw new Error(
      "Add at least one schedule slot and checklist item before applying them."
    )
  for (const slot of plan.schedule)
    if (slot.start < event.time || slot.end > (event.endTime ?? "23:59"))
      throw new Error(
        "The schedule must stay inside this event’s start/end time window."
      )
  for (const task of plan.tasks)
    if (task.due > event.date)
      throw new Error(
        "Suggested task deadlines must be on or before the event date."
      )
  const tasks = options.addTasks
    ? plan.tasks.filter(
        (item) =>
          item.selected && !planRecordExists(data, "task", plan.id, item.id)
      )
    : []
  const estimates = options.addEstimates
    ? plan.estimates.filter(
        (item) =>
          item.selected && !planRecordExists(data, "expense", plan.id, item.id)
      )
    : []
  const newCosts =
    estimates.reduce((sum, item) => sum + cents(item.amount), 0) / 100
  const available = plannerAvailableBudget(
    event,
    data.expenses,
    options.updateBudget ? plan.input.budget : (event.budget ?? 0)
  )
  if (cents(newCosts) > cents(available))
    throw new Error(
      "Selected new estimates exceed the uncommitted event budget. Reduce estimates, deselect some, or explicitly apply a larger allocation."
    )
  return { plan, event, tasks, estimates, newCosts, available }
}
function uniqueRecordId(base: string, records: { id: string }[]) {
  let id = base,
    index = 1
  while (records.some((record) => record.id === id)) id = `${base}-${++index}`
  return id
}
export function applyPlannerPlan(
  data: WorkspaceData,
  value: PlannerPlan,
  options: ApplyPlanOptions,
  now: string
): {
  data: WorkspaceData
  plan: PlannerPlan
  addedTasks: number
  addedEstimates: number
} {
  const review = reviewPlan(data, value, options),
    { plan } = review
  // Check saved draft revision before any proposed change; the original snapshot remains untouched on failure.
  savePlannerDraft(data, plan, now)
  let next = data
  for (const item of review.tasks) {
    const id = uniqueRecordId(`task-${plan.id}-${item.id}`, next.tasks)
    if (next.tasks.some((record) => record.id === id))
      throw new Error("A generated task ID conflicts with an existing record.")
    next = applyRecordCommand(next, {
      kind: "task",
      action: "save",
      id,
      input: {
        title: item.title,
        eventId: plan.eventId,
        due: item.due,
        priority: item.priority,
        status: "To do",
        assignee: item.assignee,
        notes: item.notes,
      },
      now,
    })
    next = {
      ...next,
      tasks: next.tasks.map((record) =>
        record.id === id
          ? { ...record, planId: plan.id, planItemId: item.id }
          : record
      ),
    }
  }
  for (const item of review.estimates) {
    const id = uniqueRecordId(`cost-${plan.id}-${item.id}`, next.expenses)
    if (next.expenses.some((record) => record.id === id))
      throw new Error(
        "A generated expense ID conflicts with an existing record."
      )
    next = applyRecordCommand(next, {
      kind: "expense",
      action: "save",
      id,
      input: {
        title: item.title,
        eventId: plan.eventId,
        amount: item.amount,
        category: item.category,
        status: "Pending",
        date: review.event.date,
        vendor: "",
        notes:
          "Rule-based planning estimate. Verify with vendors before committing.",
      },
      now,
    })
    next = {
      ...next,
      expenses: next.expenses.map((record) =>
        record.id === id
          ? { ...record, planId: plan.id, planItemId: item.id }
          : record
      ),
    }
  }
  next = {
    ...next,
    events: next.events.map((event) =>
      event.id === plan.eventId
        ? {
            ...event,
            ...(options.updateBudget ? { budget: plan.input.budget } : {}),
            ...(options.saveEventPlan
              ? {
                  schedule: [...plan.schedule].sort((a, b) =>
                    a.start.localeCompare(b.start)
                  ),
                  planningChecklist: plan.checklist,
                  appliedPlanId: plan.id,
                  endTime:
                    event.endTime ??
                    [...plan.schedule].sort((a, b) =>
                      b.end.localeCompare(a.end)
                    )[0]?.end,
                }
              : {}),
            revision: (event.revision ?? 1) + 1,
            updatedAt: now,
          }
        : event
    ),
  }
  const applied = {
    ...plan,
    sourceEventRevision: next.events.find((event) => event.id === plan.eventId)!
      .revision!,
    appliedAt: now,
  }
  const saved = savePlannerDraft(next, applied, now)
  return {
    ...saved,
    addedTasks: review.tasks.length,
    addedEstimates: review.estimates.length,
  }
}
export function plannerInputFromEvent(event: OrganiserEvent): PlannerInput {
  const duration = event.endTime
    ? toMinutes(event.endTime) - toMinutes(event.time)
    : Math.min(180, 1439 - toMinutes(event.time))
  return {
    brief:
      event.description ||
      `Plan a thoughtful ${event.category.toLowerCase()} for ${event.title}.`,
    guests: Math.max(1, event.attendees, event.capacity),
    budget: event.budget ?? 0,
    duration,
    style: "Balanced",
  }
}
export function isPlannerTimeWindow(event: OrganiserEvent) {
  return (
    validTime(event.time) &&
    (!event.endTime || validTime(event.endTime)) &&
    validRecordDate(event.date)
  )
}
