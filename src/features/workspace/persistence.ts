import { cleanInput, validateEvent } from "./workspace-model.ts"
import type { EventInput, WorkspaceData } from "./types.ts"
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
  if (!object(envelope) || envelope.version !== 1 || !object(envelope.data))
    throw new Error(
      "The saved workspace format is invalid or newer than this application."
    )
  const data = envelope.data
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
    data.attendees.length > 10000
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
      !string(value.event, 100) ||
      !string(value.due, 10) ||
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
      priority: value.priority as "High" | "Medium" | "Low",
    }
  })
  const attendees = data.attendees.map((value) => {
    if (
      !object(value) ||
      !string(value.id, 100) ||
      !value.id ||
      !string(value.name, 100) ||
      !string(value.email, 254) ||
      !string(value.event, 100) ||
      !string(value.initials, 10) ||
      !["Confirmed", "Pending"].includes(String(value.status)) ||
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
      status: value.status as "Confirmed" | "Pending",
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
  return {
    events,
    tasks,
    attendees,
    profile: {
      name: data.profile.name,
      email: data.profile.email,
      reminders: data.profile.reminders,
    },
  }
}
export function encodeWorkspace(data: WorkspaceData) {
  return JSON.stringify({ version: 1, data })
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
