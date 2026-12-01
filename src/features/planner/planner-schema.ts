import {
  expenseCategories,
  priorities,
  validRecordDate,
} from "../workspace/management-model.ts"
import type {
  PlannerPlan,
  ScheduleItem,
  PlanningChecklistItem,
} from "./planner-types.ts"
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
const text = (value: unknown, max: number, blank = false): value is string =>
  typeof value === "string" &&
  value.length <= max &&
  (blank || Boolean(value.trim()))
const id = (value: unknown): value is string =>
  text(value, 100) && /^[a-zA-Z0-9_-]+$/.test(value)
export const validTime = (value: unknown): value is string =>
  typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
const money = (value: unknown) =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= 100000000 &&
  Math.round(value * 100) / 100 === value
function entries(value: unknown, label: string): Record<string, unknown>[] {
  if (
    !Array.isArray(value) ||
    value.length > 50 ||
    value.some(
      (item) => !object(item) || !id(item.id) || String(item.id).length > 40
    )
  )
    throw new Error(`Invalid ${label} entries in the saved plan.`)
  if (new Set(value.map((item) => item.id)).size !== value.length)
    throw new Error(`Duplicate ${label} identifiers in the saved plan.`)
  return value as Record<string, unknown>[]
}
export function parseSchedule(value: unknown): ScheduleItem[] {
  const result = entries(value, "schedule").map((item) => {
    if (
      !text(item.title, 150) ||
      !validTime(item.start) ||
      !validTime(item.end) ||
      item.end <= item.start ||
      !text(item.notes, 1000, true)
    )
      throw new Error(
        "Schedule entries need a title and valid increasing times."
      )
    return {
      id: String(item.id),
      title: item.title,
      start: item.start,
      end: item.end,
      notes: item.notes,
    }
  })
  const sorted = [...result].sort((a, b) => a.start.localeCompare(b.start))
  if (
    sorted.some(
      (item, index) => index > 0 && item.start < sorted[index - 1].end
    )
  )
    throw new Error(
      "Schedule entries overlap. Adjust their start and end times."
    )
  return result
}
export function parseChecklist(value: unknown): PlanningChecklistItem[] {
  return entries(value, "checklist").map((item) => {
    if (!text(item.title, 200) || typeof item.done !== "boolean")
      throw new Error("Checklist entries need a title and completion value.")
    return { id: String(item.id), title: item.title, done: item.done }
  })
}
export function parsePlannerPlan(value: unknown): PlannerPlan {
  if (
    !object(value) ||
    !id(value.id) ||
    String(value.id).length > 40 ||
    !id(value.eventId) ||
    !Number.isSafeInteger(value.revision) ||
    Number(value.revision) < 0 ||
    !Number.isSafeInteger(value.sourceEventRevision) ||
    Number(value.sourceEventRevision) < 1 ||
    !["Conference", "Workshop", "Networking", "Celebration"].includes(
      String(value.category)
    ) ||
    !object(value.input)
  )
    throw new Error(
      "The saved planner draft has an invalid identity or event reference."
    )
  const input = value.input
  if (
    !text(input.brief, 1000) ||
    !Number.isInteger(input.guests) ||
    Number(input.guests) < 1 ||
    Number(input.guests) > 100000 ||
    !money(input.budget) ||
    !Number.isInteger(input.duration) ||
    Number(input.duration) < 30 ||
    Number(input.duration) > 720 ||
    !["Balanced", "Experience-first", "Lean"].includes(String(input.style))
  )
    throw new Error(
      "The plan brief, guest count, duration or budget is invalid."
    )
  if (
    !text(value.createdAt, 40) ||
    !Number.isFinite(Date.parse(value.createdAt)) ||
    !text(value.updatedAt, 40) ||
    !Number.isFinite(Date.parse(value.updatedAt)) ||
    (value.appliedAt !== undefined &&
      (!text(value.appliedAt, 40) ||
        !Number.isFinite(Date.parse(value.appliedAt))))
  )
    throw new Error("The saved plan has an invalid timestamp.")
  if (
    !Array.isArray(value.signals) ||
    value.signals.length > 12 ||
    !value.signals.every((item) => text(item, 140))
  )
    throw new Error("The plan rules summary is invalid.")
  const schedule = parseSchedule(value.schedule),
    checklist = parseChecklist(value.checklist)
  const tasks = entries(value.tasks, "task suggestion").map((item) => {
    if (
      !text(item.title, 300) ||
      !text(item.due, 10) ||
      !validRecordDate(item.due) ||
      !priorities.includes(item.priority as "High" | "Medium" | "Low") ||
      !text(item.assignee, 100, true) ||
      !text(item.notes, 1000, true) ||
      typeof item.selected !== "boolean"
    )
      throw new Error("A task suggestion is invalid.")
    return {
      id: String(item.id),
      title: item.title,
      due: item.due,
      priority: item.priority as "High" | "Medium" | "Low",
      assignee: item.assignee,
      notes: item.notes,
      selected: item.selected,
    }
  })
  const estimates = entries(value.estimates, "budget estimate").map((item) => {
    if (
      !text(item.title, 150) ||
      !expenseCategories.includes(
        item.category as PlannerPlan["estimates"][number]["category"]
      ) ||
      !money(item.amount) ||
      typeof item.selected !== "boolean" ||
      (item.selected && Number(item.amount) <= 0)
    )
      throw new Error(
        "Budget estimates need a category and positive selected amounts with at most two decimals."
      )
    return {
      id: String(item.id),
      title: item.title,
      category: item.category as PlannerPlan["estimates"][number]["category"],
      amount: Number(item.amount),
      selected: item.selected,
    }
  })
  return {
    id: value.id,
    eventId: value.eventId,
    revision: Number(value.revision),
    sourceEventRevision: Number(value.sourceEventRevision),
    category: value.category as PlannerPlan["category"],
    input: {
      brief: input.brief,
      guests: Number(input.guests),
      budget: Number(input.budget),
      duration: Number(input.duration),
      style: input.style as PlannerPlan["input"]["style"],
    },
    signals: value.signals as string[],
    schedule,
    tasks,
    estimates,
    checklist,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    appliedAt: value.appliedAt as string | undefined,
  }
}
