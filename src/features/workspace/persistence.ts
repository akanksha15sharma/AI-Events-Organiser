import {
  parsePlannerPlan,
  parseSchedule,
  parseChecklist,
} from "../planner/planner-schema.ts"
import {
  migrateLegacyWorkspace,
  reconcileWorkspace,
  validRecordDate,
  expenseCategories,
  paymentStatuses,
  rsvpStatuses,
  taskStatuses,
} from "./management-model.ts"
import { cleanInput, validateEvent } from "./workspace-model.ts"
import type { EventInput, WorkspaceData, Expense } from "./types.ts"
export const STORAGE_KEY = "ai-event-organiser.workspace.v1"
export interface StorageAdapter {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
const string = (value: unknown, max = 1000): value is string =>
  typeof value === "string" && value.length <= max
export function decodeWorkspace(raw: string): WorkspaceData {
  const envelope: unknown = JSON.parse(raw)
  if (
    !object(envelope) ||
    (envelope.version !== 1 &&
      envelope.version !== 2 &&
      envelope.version !== 3) ||
    !object(envelope.data)
  )
    throw new Error(
      "The saved workspace format is invalid or newer than this application."
    )
  const legacy = envelope.version === 1
  const hasPlans = envelope.version === 3
  if (
    hasPlans &&
    (!Array.isArray(envelope.data.plans) || envelope.data.plans.length > 1000)
  )
    throw new Error(
      "Saved planner drafts are missing or exceed the supported limit."
    )
  const data = envelope.data
  if (!legacy && !Array.isArray(data.expenses))
    throw new Error("Expense records are missing from this workspace.")
  if (
    !Array.isArray(data.events) ||
    !Array.isArray(data.tasks) ||
    !Array.isArray(data.attendees) ||
    !object(data.profile)
  )
    throw new Error("The saved workspace is incomplete.")
  if (
    data.events.length > 1000 ||
    data.tasks.length > 10000 ||
    data.attendees.length > 10000 ||
    (!legacy && (data.expenses as unknown[]).length > 10000)
  )
    throw new Error("The saved workspace exceeds supported record limits.")
  const events = data.events.map((value) => {
    if (
      !object(value) ||
      !string(value.id, 100) ||
      !value.id ||
      !string(value.title, 100) ||
      !string(value.date, 10) ||
      !string(value.time, 5) ||
      !string(value.location, 160) ||
      !string(value.category, 20) ||
      !string(value.status, 20) ||
      typeof value.attendees !== "number" ||
      typeof value.capacity !== "number" ||
      (value.description !== undefined && !string(value.description, 3000)) ||
      (value.coverImage !== undefined && !string(value.coverImage, 550000)) ||
      (value.endTime !== undefined && !string(value.endTime, 5)) ||
      (value.budget !== undefined && typeof value.budget !== "number") ||
      (value.spent !== undefined && typeof value.spent !== "number")
    )
      throw new Error("An event in the saved workspace is invalid.")
    const input = value as unknown as EventInput
    if (Object.keys(validateEvent(input)).length)
      throw new Error("An event in the saved workspace failed validation.")
    if (
      typeof value.revision !== "number" ||
      !Number.isSafeInteger(value.revision) ||
      value.revision < 1 ||
      !string(value.updatedAt, 40) ||
      !string(value.createdAt, 40) ||
      !Number.isFinite(Date.parse(value.updatedAt)) ||
      !Number.isFinite(Date.parse(value.createdAt))
    )
      throw new Error("An event revision is invalid.")
    return {
      ...cleanInput(input),
      id: value.id,
      createdAt: value.createdAt,
      updatedAt: value.updatedAt,
      revision: value.revision,
      schedule:
        value.schedule === undefined
          ? undefined
          : parseSchedule(value.schedule),
      planningChecklist:
        value.planningChecklist === undefined
          ? undefined
          : parseChecklist(value.planningChecklist),
      appliedPlanId:
        typeof value.appliedPlanId === "string"
          ? value.appliedPlanId
          : undefined,
      unlistedAttendees:
        typeof value.unlistedAttendees === "number"
          ? value.unlistedAttendees
          : undefined,
    }
  })
  if (new Set(events.map((event) => event.id)).size !== events.length)
    throw new Error("Duplicate event identifiers were found.")
  const ids = new Set(events.map((event) => event.id))
  const tasks = data.tasks.map((value) => {
    if (
      !object(value) ||
      !string(value.id, 100) ||
      !value.id ||
      !string(value.title, 300) ||
      !value.title.trim() ||
      !string(value.event, 100) ||
      !string(value.due, 10) ||
      !validRecordDate(value.due) ||
      typeof value.done !== "boolean" ||
      !["High", "Medium", "Low"].includes(String(value.priority)) ||
      (value.eventId !== undefined &&
        (!string(value.eventId, 100) || !ids.has(value.eventId)))
    )
      throw new Error("A saved task is invalid.")
    return {
      id: value.id,
      title: value.title,
      event: value.event,
      eventId: value.eventId as string | undefined,
      due: value.due,
      done: value.done,
      status:
        value.status === undefined
          ? value.done
            ? ("Done" as const)
            : ("To do" as const)
          : (value.status as "To do" | "In progress" | "Done"),
      assignee: typeof value.assignee === "string" ? value.assignee : "",
      notes: typeof value.notes === "string" ? value.notes : "",
      revision: typeof value.revision === "number" ? value.revision : 1,
      priority: value.priority as "High" | "Medium" | "Low",
      planId: typeof value.planId === "string" ? value.planId : undefined,
      planItemId:
        typeof value.planItemId === "string" ? value.planItemId : undefined,
    }
  })
  const attendees = data.attendees.map((value) => {
    if (
      !object(value) ||
      !string(value.id, 100) ||
      !value.id ||
      !string(value.name, 100) ||
      !value.name.trim() ||
      !string(value.email, 254) ||
      !/^\S+@\S+\.\S+$/.test(value.email) ||
      !string(value.event, 100) ||
      !string(value.initials, 10) ||
      !rsvpStatuses.includes(
        value.status as "Confirmed" | "Pending" | "Declined" | "Waitlisted"
      ) ||
      (value.eventId !== undefined &&
        (!string(value.eventId, 100) || !ids.has(value.eventId)))
    )
      throw new Error("A saved attendee is invalid.")
    return {
      id: value.id,
      name: value.name,
      email: value.email,
      event: value.event,
      eventId: value.eventId as string | undefined,
      initials: value.initials,
      status: value.status as
        "Confirmed" | "Pending" | "Declined" | "Waitlisted",
      phone: typeof value.phone === "string" ? value.phone : "",
      notes: typeof value.notes === "string" ? value.notes : "",
      checkedIn: value.checkedIn === true,
      revision: typeof value.revision === "number" ? value.revision : 1,
    }
  })
  if (
    !string(data.profile.name, 40) ||
    !data.profile.name.trim() ||
    !string(data.profile.email, 254) ||
    !/^\S+@\S+\.\S+$/.test(data.profile.email) ||
    typeof data.profile.reminders !== "boolean"
  )
    throw new Error("The saved profile is invalid.")
  const expenses: Expense[] = legacy
    ? []
    : (data.expenses as unknown[]).map((value) => {
        if (
          !object(value) ||
          !string(value.id, 100) ||
          !value.id ||
          !string(value.eventId, 100) ||
          !ids.has(value.eventId) ||
          !string(value.title, 150) ||
          !value.title.trim() ||
          typeof value.amount !== "number" ||
          !Number.isFinite(value.amount) ||
          value.amount <= 0 ||
          Math.round(value.amount * 100) / 100 !== value.amount ||
          value.amount > 100000000 ||
          !expenseCategories.includes(value.category as Expense["category"]) ||
          !paymentStatuses.includes(value.status as Expense["status"]) ||
          !string(value.date, 10) ||
          !validRecordDate(value.date) ||
          !string(value.vendor ?? "", 150) ||
          !string(value.notes ?? "", 2000) ||
          !Number.isSafeInteger(value.revision) ||
          Number(value.revision) < 1 ||
          (value.isOpeningBalance !== undefined &&
            typeof value.isOpeningBalance !== "boolean")
        )
          throw new Error("A saved expense is invalid.")
        return {
          id: value.id,
          eventId: value.eventId,
          title: value.title,
          amount: value.amount,
          date: value.date,
          category: value.category as Expense["category"],
          status: value.status as Expense["status"],
          vendor: String(value.vendor ?? ""),
          notes: String(value.notes ?? ""),
          revision: Number(value.revision),
          isOpeningBalance: value.isOpeningBalance === true,
          ...(typeof value.planId === "string"
            ? {
                planId: value.planId,
                planItemId:
                  typeof value.planItemId === "string"
                    ? value.planItemId
                    : undefined,
              }
            : {}),
        }
      })
  for (const records of [data.tasks, data.attendees])
    for (const item of records) {
      if (
        !object(item) ||
        !string(item.notes ?? "", 2000) ||
        (item.revision !== undefined &&
          (!Number.isSafeInteger(item.revision) || Number(item.revision) < 1))
      )
        throw new Error("A record has invalid notes or revision.")
    }
  for (const task of data.tasks) {
    if (
      !object(task) ||
      !string(task.assignee ?? "", 100) ||
      (task.status !== undefined &&
        !taskStatuses.includes(task.status as "To do" | "In progress" | "Done"))
    )
      throw new Error("A task workflow value is invalid.")
  }
  for (const person of data.attendees) {
    if (
      !object(person) ||
      !string(person.phone ?? "", 40) ||
      (person.checkedIn !== undefined &&
        typeof person.checkedIn !== "boolean") ||
      (person.checkedIn && person.status !== "Confirmed")
    )
      throw new Error("An attendee check-in is invalid.")
  }
  for (const records of [tasks, attendees, expenses])
    if (new Set(records.map((item) => item.id)).size !== records.length)
      throw new Error("Duplicate record identifiers were found.")
  const plans = hasPlans ? (data.plans as unknown[]).map(parsePlannerPlan) : []
  if (
    new Set(plans.map((plan) => plan.id)).size !== plans.length ||
    new Set(plans.map((plan) => plan.eventId)).size !== plans.length ||
    plans.some((plan) => !ids.has(plan.eventId) || plan.revision < 1)
  )
    throw new Error(
      "Planner drafts have duplicate IDs, events, or broken event links."
    )
  for (const records of [tasks, expenses])
    for (const item of records) {
      if (
        item.planId !== undefined &&
        (!string(item.planId, 100) || !string(item.planItemId, 100))
      )
        throw new Error("A generated record has invalid planner references.")
    }
  const workspace: WorkspaceData = {
    plans,
    events,
    expenses,
    tasks,
    attendees,
    profile: {
      name: data.profile.name,
      email: data.profile.email,
      reminders: data.profile.reminders,
    },
  }
  if (legacy) {
    const migrated = migrateLegacyWorkspace(workspace)
    if (
      migrated.events.some((event) => Object.keys(validateEvent(event)).length)
    )
      throw new Error(
        "Legacy guest records exceed their event capacity; the original copy has been preserved."
      )
    return migrated
  }
  const reconciled = reconcileWorkspace(workspace)
  for (const event of workspace.events) {
    const actual = reconciled.events.find((item) => item.id === event.id)!
    if (
      !Number.isSafeInteger(event.unlistedAttendees) ||
      (event.unlistedAttendees ?? -1) < 0 ||
      event.attendees !== actual.attendees ||
      Math.round((event.spent ?? 0) * 100) !==
        Math.round((actual.spent ?? 0) * 100)
    )
      throw new Error(
        "Event summaries disagree with their RSVP or expense records."
      )
  }
  for (const task of tasks)
    if (task.done !== (task.status === "Done"))
      throw new Error("A task completion value is inconsistent.")
  return reconciled
}
export function encodeWorkspace(data: WorkspaceData) {
  return JSON.stringify({ version: 3, data })
}
export function readWorkspace(storage: StorageAdapter): WorkspaceData | null {
  const raw = storage.getItem(STORAGE_KEY)
  return raw === null ? null : decodeWorkspace(raw)
}
export function writeWorkspace(storage: StorageAdapter, data: WorkspaceData) {
  // Serialize and validate before committing; setItem failure leaves the old value intact.
  const value = encodeWorkspace(data)
  decodeWorkspace(value)
  storage.setItem(STORAGE_KEY, value)
}
