import {
  migrateLegacyWorkspace,
  reconcileWorkspace,
  paidTotal,
} from "./management-model.ts"
import { demoEvents, demoTasks, demoAttendees } from "./demo-data.ts"
import type { EventInput, OrganiserEvent, WorkspaceData } from "./types.ts"
export const statuses = [
  "Draft",
  "Confirmed",
  "Completed",
  "Cancelled",
] as const
export const MAX_COVER_LENGTH = 550000
export function validDate(value: string) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value < "2000-01-01" ||
    value > "2100-12-31"
  )
    return false
  const date = new Date(`${value}T00:00:00Z`)
  return (
    Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value
  )
}
export function validCover(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= MAX_COVER_LENGTH &&
    /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
  )
}
export function validateEvent(input: EventInput): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!input.title?.trim() || input.title.trim().length > 100)
    errors.title = "Enter an event name of 1–100 characters."
  if (
    !["Conference", "Workshop", "Networking", "Celebration"].includes(
      input.category
    )
  )
    errors.category = "Choose a supported event category."
  if (!validDate(input.date))
    errors.date = "Choose a valid date between 2000 and 2100."
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time))
    errors.time = "Enter a valid start time."
  if (
    input.endTime &&
    (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.endTime) ||
      input.endTime <= input.time)
  )
    errors.endTime = "End time must be after the start time on the same day."
  if (!input.location?.trim() || input.location.trim().length > 160)
    errors.location = "Enter a venue or online location of 1–160 characters."
  if (
    !Number.isInteger(input.capacity) ||
    input.capacity < 1 ||
    input.capacity > 100000
  )
    errors.capacity = "Capacity must be a whole number between 1 and 100,000."
  if (
    !Number.isInteger(input.attendees) ||
    input.attendees < 0 ||
    input.attendees > input.capacity
  )
    errors.attendees =
      "Registration count must be between zero and event capacity."
  if (!statuses.includes(input.status))
    errors.status = "Choose a valid event status."
  if ((input.description?.length ?? 0) > 3000)
    errors.description = "Keep the description under 3,000 characters."
  if (input.coverImage && !validCover(input.coverImage))
    errors.coverImage =
      "Choose a JPEG, PNG or WebP cover under 400 KB after compression."
  if (
    !Number.isFinite(input.budget ?? 0) ||
    (input.budget ?? 0) < 0 ||
    (input.budget ?? 0) > 100000000
  )
    errors.budget = "Budget must be between ₹0 and ₹10,00,00,000."
  if (
    !Number.isFinite(input.spent ?? 0) ||
    (input.spent ?? 0) < 0 ||
    (input.spent ?? 0) > 100000000
  )
    errors.spent = "Spending must be between ₹0 and ₹10,00,00,000."
  return errors
}
export function cleanInput(input: EventInput): EventInput {
  return {
    title: input.title.trim(),
    category: input.category,
    date: input.date,
    time: input.time,
    endTime: input.endTime || undefined,
    location: input.location.trim(),
    attendees: input.attendees,
    capacity: input.capacity,
    status: input.status,
    description: input.description?.trim() || "",
    coverImage: input.coverImage || undefined,
    budget: Math.round((input.budget ?? 0) * 100) / 100,
    spent: Math.round((input.spent ?? 0) * 100) / 100,
  }
}
export function seedWorkspace(): WorkspaceData {
  const allocations = [120000, 80000, 45000, 65000, 40000],
    spending = [95000, 48000, 27000, 42000, 18000]
  const events = demoEvents.map((event, index) => ({
    ...event,
    description: `${event.title} brings people together for a thoughtful ${event.category.toLowerCase()} experience. Review the agenda, venue and guest arrangements before confirming your plans.`,
    budget: allocations[index] ?? 0,
    spent: spending[index] ?? 0,
    createdAt: "2026-11-30T00:00:00.000Z",
    updatedAt: "2026-11-30T00:00:00.000Z",
    revision: 1,
  }))
  return migrateLegacyWorkspace({
    events,
    expenses: [],
    plans: [],
    tasks: demoTasks.map((task) => ({
      ...task,
      eventId: events.find((event) => event.title === task.event)?.id,
    })),
    attendees: demoAttendees.map((person) => ({
      ...person,
      eventId: events.find((event) => event.title === person.event)?.id,
    })),
    profile: {
      name: "Akanksha",
      email: "akanksha@example.com",
      reminders: true,
    },
  })
}
export type EventCommand =
  | { type: "create"; input: EventInput; id: string; now: string }
  | {
      type: "edit"
      id: string
      input: EventInput
      revision?: number
      now: string
    }
  | { type: "duplicate"; id: string; newId: string; now: string }
  | { type: "delete"; id: string; revision?: number }
export function applyEventCommand(
  data: WorkspaceData,
  command: EventCommand
): WorkspaceData {
  const current =
    command.type === "create"
      ? undefined
      : data.events.find((event) => event.id === command.id)
  if (command.type !== "create" && !current)
    throw new Error(
      "This event no longer exists. Return to Events to see the latest records."
    )
  if (
    (command.type === "edit" || command.type === "delete") &&
    command.revision !== undefined &&
    command.revision !== (current?.revision ?? 1)
  )
    throw new Error(
      "This event changed in another tab. Close this dialog and reopen the latest event before saving."
    )
  if (command.type === "delete")
    return {
      ...data,
      events: data.events.filter((event) => event.id !== command.id),
      expenses: data.expenses.filter((item) => item.eventId !== command.id),
      plans: data.plans.filter((item) => item.eventId !== command.id),
      tasks: data.tasks.filter((task) => task.eventId !== command.id),
      attendees: data.attendees.filter(
        (person) => person.eventId !== command.id
      ),
    }
  let input: EventInput
  if (command.type === "duplicate") {
    const event = current!
    input = {
      ...event,
      title: `${event.title.slice(0, 93)} (copy)`,
      status: "Draft",
      attendees: 0,
      spent: 0,
    }
  } else input = command.input
  const errors = validateEvent(input)
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0])
  const id =
    command.type === "create"
      ? command.id
      : command.type === "duplicate"
        ? command.newId
        : command.id
  if (command.type !== "edit" && data.events.some((event) => event.id === id))
    throw new Error("An event with this identifier already exists.")
  const confirmed =
    command.type === "edit"
      ? data.attendees.filter(
          (person) => person.eventId === id && person.status === "Confirmed"
        ).length
      : 0
  if (input.attendees < confirmed)
    throw new Error(
      `At least ${confirmed} confirmed guest profiles are linked. Update their RSVP status before lowering the summary.`
    )
  let expenses = [...data.expenses]
  if (
    command.type !== "edit" ||
    Math.round((input.spent ?? 0) * 100) !==
      Math.round((current!.spent ?? 0) * 100)
  ) {
    const priorOpening = data.expenses.find(
      (item) =>
        item.eventId === id && item.isOpeningBalance && item.status === "Paid"
    )
    const tracked = paidTotal(
      data.expenses.filter((item) => item.id !== priorOpening?.id),
      id
    )
    if ((input.spent ?? 0) < tracked)
      throw new Error(
        "Paid expense records exceed this spending value. Edit the expense ledger to reduce spending."
      )
    const openingAmount = Math.round(((input.spent ?? 0) - tracked) * 100) / 100
    expenses = data.expenses.filter((item) => item.id !== priorOpening?.id)
    if (openingAmount > 0) {
      const baseId = `opening-${id}`
      expenses.push({
        id:
          priorOpening?.id ??
          (expenses.some((item) => item.id === baseId)
            ? `${baseId}-${current?.revision ?? 1}`
            : baseId),
        eventId: id,
        title: priorOpening?.title ?? "Previous spending balance",
        amount: openingAmount,
        category: priorOpening?.category ?? "Other",
        date: priorOpening?.date ?? input.date,
        vendor: priorOpening?.vendor ?? "",
        status: "Paid",
        notes:
          priorOpening?.notes ??
          "Opening spending balance recorded through the event form.",
        isOpeningBalance: true,
        revision: (priorOpening?.revision ?? 0) + 1,
      })
    }
  }
  const event: OrganiserEvent = {
    ...cleanInput(input),
    unlistedAttendees: input.attendees - confirmed,
    ...(command.type === "edit"
      ? {
          schedule: current!.schedule,
          planningChecklist: current!.planningChecklist,
          appliedPlanId: current!.appliedPlanId,
        }
      : {}),
    id,
    createdAt: command.type === "edit" ? current!.createdAt : command.now,
    updatedAt: command.now,
    revision: command.type === "edit" ? (current!.revision ?? 1) + 1 : 1,
  }
  return reconcileWorkspace({
    ...data,
    expenses,
    events:
      command.type === "edit"
        ? data.events.map((item) => (item.id === id ? event : item))
        : [...data.events, event],
    tasks:
      command.type === "edit"
        ? data.tasks.map((task) =>
            task.eventId === id ? { ...task, event: event.title } : task
          )
        : data.tasks,
    attendees:
      command.type === "edit"
        ? data.attendees.map((person) =>
            person.eventId === id ? { ...person, event: event.title } : person
          )
        : data.attendees,
  })
}
export type EventFilters = {
  search?: string
  category?: string
  status?: string
  from?: string
  to?: string
  sort?: string
}
export function selectEvents(
  events: OrganiserEvent[],
  filters: EventFilters = {}
) {
  const query = (filters.search ?? "").trim().toLowerCase()
  const result = events.filter(
    (event) =>
      (!query ||
        `${event.title} ${event.location} ${event.category} ${event.description ?? ""}`
          .toLowerCase()
          .includes(query)) &&
      (!filters.category ||
        filters.category === "All categories" ||
        event.category === filters.category) &&
      (!filters.status ||
        filters.status === "All events" ||
        event.status === filters.status) &&
      (!filters.from || event.date >= filters.from) &&
      (!filters.to || event.date <= filters.to)
  )
  return result.sort((a, b) => {
    if (filters.sort === "title")
      return a.title.localeCompare(b.title) || a.id.localeCompare(b.id)
    if (filters.sort === "attendees")
      return b.attendees - a.attendees || a.id.localeCompare(b.id)
    if (filters.sort === "recent")
      return (
        (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "") ||
        a.id.localeCompare(b.id)
      )
    const date =
      `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`) ||
      a.id.localeCompare(b.id)
    return filters.sort === "date-desc" ? -date : date
  })
}
export function indiaNow(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date)
  const part = (name: string) =>
    parts.find((item) => item.type === name)?.value ?? ""
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`
}
export function upcomingEvents(events: OrganiserEvent[], now: string) {
  return selectEvents(
    events.filter(
      (event) =>
        event.status !== "Cancelled" &&
        event.status !== "Completed" &&
        `${event.date}T${event.endTime || event.time}` >= now
    )
  )
}
export function eventTotals(events: OrganiserEvent[]) {
  const active = events.filter((event) => event.status !== "Cancelled")
  const budget = active.reduce((sum, event) => sum + (event.budget ?? 0), 0),
    spent = active.reduce((sum, event) => sum + (event.spent ?? 0), 0)
  return {
    budget,
    spent,
    remaining: budget - spent,
    attendees: active.reduce((sum, event) => sum + event.attendees, 0),
  }
}
