import type {
  Attendee,
  Task,
  Expense,
  WorkspaceData,
  RecordKind,
  RecordInput,
  AttendeeInput,
  TaskInput,
  ExpenseInput,
} from "./types.ts"
export const rsvpStatuses = [
  "Pending",
  "Confirmed",
  "Declined",
  "Waitlisted",
] as const
export const taskStatuses = ["To do", "In progress", "Done"] as const
export const priorities = ["High", "Medium", "Low"] as const
export const expenseCategories = [
  "Venue",
  "Catering",
  "Marketing",
  "Speakers",
  "Travel",
  "Equipment",
  "Other",
] as const
export const paymentStatuses = ["Pending", "Paid", "Cancelled"] as const
export function validRecordDate(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    value >= "2000-01-01" &&
    value <= "2100-12-31" &&
    Number.isFinite(new Date(`${value}T00:00:00Z`).valueOf()) &&
    new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value
  )
}
export const cents = (amount: number) => Math.round(amount * 100)
export function paidTotal(expenses: Expense[], eventId?: string) {
  return (
    expenses
      .filter(
        (item) =>
          item.status === "Paid" && (!eventId || item.eventId === eventId)
      )
      .reduce((sum, item) => sum + cents(item.amount), 0) / 100
  )
}
export function reconcileWorkspace(data: WorkspaceData): WorkspaceData {
  const names = new Map(data.events.map((event) => [event.id, event.title]))
  return {
    ...data,
    events: data.events.map((event) => ({
      ...event,
      unlistedAttendees:
        event.unlistedAttendees ??
        Math.max(
          0,
          event.attendees -
            data.attendees.filter(
              (person) =>
                person.eventId === event.id && person.status === "Confirmed"
            ).length
        ),
      attendees:
        (event.unlistedAttendees ??
          Math.max(
            0,
            event.attendees -
              data.attendees.filter(
                (person) =>
                  person.eventId === event.id && person.status === "Confirmed"
              ).length
          )) +
        data.attendees.filter(
          (person) =>
            person.eventId === event.id && person.status === "Confirmed"
        ).length,
      spent: paidTotal(data.expenses, event.id),
    })),
    tasks: data.tasks.map((task) => ({
      ...task,
      event: names.get(task.eventId ?? "") ?? task.event,
      status: task.status ?? (task.done ? "Done" : "To do"),
      done: (task.status ?? (task.done ? "Done" : "To do")) === "Done",
      revision: task.revision ?? 1,
    })),
    attendees: data.attendees.map((person) => ({
      ...person,
      event: names.get(person.eventId ?? "") ?? person.event,
      checkedIn: person.checkedIn ?? false,
      revision: person.revision ?? 1,
    })),
  }
}
export function migrateLegacyWorkspace(data: WorkspaceData): WorkspaceData {
  const expenses: Expense[] = data.events
    .filter((event) => (event.spent ?? 0) > 0)
    .map((event) => ({
      id: `opening-${event.id}`,
      eventId: event.id,
      title: "Previous spending balance",
      amount: event.spent ?? 0,
      category: "Other",
      date: event.date,
      vendor: "",
      status: "Paid",
      notes: "Preserved from the previously recorded event spending total.",
      isOpeningBalance: true,
      revision: 1,
    }))
  return reconcileWorkspace({
    ...data,
    events: data.events.map((event) => ({
      ...event,
      unlistedAttendees: Math.max(
        0,
        event.attendees -
          data.attendees.filter(
            (person) =>
              person.eventId === event.id && person.status === "Confirmed"
          ).length
      ),
    })),
    expenses,
  })
}
export function validateRecord(
  kind: RecordKind,
  input: RecordInput,
  data: WorkspaceData,
  id?: string
): Record<string, string> {
  const errors: Record<string, string> = {}
  if (
    !input.eventId ||
    !data.events.some((event) => event.id === input.eventId)
  )
    errors.eventId = "Choose an existing event."
  if (kind === "attendee") {
    const item = input as AttendeeInput
    if (!item.name?.trim() || item.name.trim().length > 100)
      errors.name = "Enter a guest name of 1–100 characters."
    if (
      !/^\S+@\S+\.\S+$/.test(item.email?.trim() ?? "") ||
      item.email.length > 254
    )
      errors.email = "Enter a valid email address."
    if (
      data.attendees.some(
        (person) =>
          person.id !== id &&
          person.eventId === item.eventId &&
          person.email.toLowerCase() === item.email.trim().toLowerCase()
      )
    )
      errors.email = "This email is already on this event’s guest list."
    if (!rsvpStatuses.includes(item.status))
      errors.status = "Choose a valid RSVP status."
    if ((item.phone?.length ?? 0) > 40)
      errors.phone = "Keep the phone number under 40 characters."
    if (item.checkedIn && item.status !== "Confirmed")
      errors.checkedIn = "Only confirmed guests can be checked in."
    const event = data.events.find((event) => event.id === item.eventId)
    const confirmed = data.attendees.filter(
      (person) =>
        person.id !== id &&
        person.eventId === item.eventId &&
        person.status === "Confirmed"
    ).length
    if (
      event &&
      item.status === "Confirmed" &&
      (event.unlistedAttendees ?? 0) + confirmed + 1 > event.capacity
    )
      errors.status =
        "This event is at capacity. Choose Waitlisted or increase its capacity."
  } else if (kind === "task") {
    const item = input as TaskInput
    if (!item.title?.trim() || item.title.trim().length > 300)
      errors.title = "Enter a task title of 1–300 characters."
    if (!validRecordDate(item.due))
      errors.due = "Choose a valid deadline between 2000 and 2100."
    if (!priorities.includes(item.priority))
      errors.priority = "Choose a valid priority."
    if (!taskStatuses.includes(item.status))
      errors.status = "Choose a valid task status."
    if ((item.assignee?.length ?? 0) > 100)
      errors.assignee = "Keep the assignee name under 100 characters."
  } else {
    const item = input as ExpenseInput
    if (!item.title?.trim() || item.title.trim().length > 150)
      errors.title = "Enter an expense title of 1–150 characters."
    if (
      !Number.isFinite(item.amount) ||
      cents(item.amount) / 100 !== item.amount ||
      item.amount <= 0 ||
      item.amount > 100000000
    )
      errors.amount = "Enter a positive amount up to ₹10,00,00,000."
    if (!expenseCategories.includes(item.category))
      errors.category = "Choose a supported category."
    if (!paymentStatuses.includes(item.status))
      errors.status = "Choose a payment status."
    if (!validRecordDate(item.date))
      errors.date = "Choose a valid expense date between 2000 and 2100."
    if ((item.vendor?.length ?? 0) > 150)
      errors.vendor = "Keep the vendor name under 150 characters."
  }
  if ((input.notes?.length ?? 0) > 2000)
    errors.notes = "Keep notes under 2,000 characters."
  return errors
}
export type RecordCommand = {
  kind: RecordKind
  action: "save" | "delete"
  id: string
  input?: RecordInput
  revision?: number
  now: string
}
export function applyRecordCommand(
  data: WorkspaceData,
  command: RecordCommand
): WorkspaceData {
  const key =
    command.kind === "attendee"
      ? "attendees"
      : command.kind === "task"
        ? "tasks"
        : "expenses"
  const current = data[key].find((item) => item.id === command.id)
  if (command.action === "delete" && !current)
    throw new Error("This record no longer exists.")
  if (
    command.revision !== undefined &&
    (!current || command.revision !== (current.revision ?? 1))
  )
    throw new Error(
      "This record changed in another tab. Reopen it before saving or deleting."
    )
  const affected = new Set([current?.eventId, command.input?.eventId])
  let next: WorkspaceData
  if (command.action === "delete") {
    if (key === "attendees")
      next = {
        ...data,
        attendees: data.attendees.filter((item) => item.id !== command.id),
      }
    else if (key === "tasks")
      next = {
        ...data,
        tasks: data.tasks.filter((item) => item.id !== command.id),
      }
    else
      next = {
        ...data,
        expenses: data.expenses.filter((item) => item.id !== command.id),
      }
  } else {
    if (!command.input) throw new Error("Record details are missing.")
    const errors = validateRecord(
      command.kind,
      command.input,
      data,
      current?.id
    )
    if (Object.keys(errors).length) throw new Error(Object.values(errors)[0])
    const common = {
      id: command.id,
      ...(current?.eventId === command.input.eventId && "planId" in current
        ? {
            planId: current.planId,
            planItemId:
              "planItemId" in current ? current.planItemId : undefined,
          }
        : {}),
      revision: (current?.revision ?? 0) + 1,
      notes: command.input.notes?.trim() ?? "",
    }
    const event = data.events.find(
      (event) => event.id === command.input!.eventId
    )!
    if (command.kind === "attendee") {
      const input = command.input as AttendeeInput
      const item: Attendee = {
        ...common,
        eventId: event.id,
        event: event.title,
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone?.trim() ?? "",
        status: input.status,
        checkedIn: Boolean(input.checkedIn),
        initials: input.name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => Array.from(part)[0])
          .join("")
          .toUpperCase(),
      }
      next = {
        ...data,
        attendees: current
          ? data.attendees.map((record) =>
              record.id === item.id ? item : record
            )
          : [...data.attendees, item],
      }
    } else if (command.kind === "task") {
      const input = command.input as TaskInput
      const item: Task = {
        ...common,
        eventId: event.id,
        event: event.title,
        title: input.title.trim(),
        due: input.due,
        priority: input.priority,
        status: input.status,
        done: input.status === "Done",
        assignee: input.assignee?.trim() ?? "",
      }
      next = {
        ...data,
        tasks: current
          ? data.tasks.map((record) => (record.id === item.id ? item : record))
          : [...data.tasks, item],
      }
    } else {
      const input = command.input as ExpenseInput
      const prior = current as Expense | undefined
      const item: Expense = {
        ...common,
        eventId: event.id,
        title: input.title.trim(),
        amount: cents(input.amount) / 100,
        date: input.date,
        status: input.status,
        category: input.category,
        vendor: input.vendor?.trim() ?? "",
        isOpeningBalance:
          (prior?.isOpeningBalance && prior.eventId === event.id) || false,
      }
      next = {
        ...data,
        expenses: current
          ? data.expenses.map((record) =>
              record.id === item.id ? item : record
            )
          : [...data.expenses, item],
      }
    }
  }
  next = {
    ...next,
    events: next.events.map((event) =>
      affected.has(event.id)
        ? {
            ...event,
            revision: (event.revision ?? 1) + 1,
            updatedAt: command.now,
          }
        : event
    ),
  }
  return reconcileWorkspace(next)
}
export function groupedAmounts(
  expenses: Expense[],
  field: "category" | "date"
) {
  const amounts = new Map<string, number>()
  expenses
    .filter((item) => item.status !== "Cancelled")
    .forEach((item) =>
      amounts.set(
        item[field],
        (amounts.get(item[field]) ?? 0) + cents(item.amount)
      )
    )
  return [...amounts]
    .map(([label, amount]) => ({ label, value: amount / 100 }))
    .sort((a, b) =>
      field === "date" ? a.label.localeCompare(b.label) : b.value - a.value
    )
}
