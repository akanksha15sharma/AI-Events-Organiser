import type {
  PlannerPlan,
  ScheduleItem,
  PlanningChecklistItem,
} from "../planner/planner-types.ts"
export type EventCategory =
  "Conference" | "Workshop" | "Networking" | "Celebration"
export type EventStatus = "Confirmed" | "Draft" | "Completed" | "Cancelled"
export type OrganiserEvent = {
  id: string
  title: string
  category: EventCategory
  date: string
  time: string
  location: string
  attendees: number
  capacity: number
  status: EventStatus
  description?: string
  endTime?: string
  coverImage?: string
  budget?: number
  spent?: number
  createdAt?: string
  updatedAt?: string
  revision?: number
  unlistedAttendees?: number
  schedule?: ScheduleItem[]
  planningChecklist?: PlanningChecklistItem[]
  appliedPlanId?: string
}
export type EventInput = Omit<
  OrganiserEvent,
  "id" | "createdAt" | "updatedAt" | "revision"
>
export type Task = {
  id: string
  title: string
  event: string
  eventId?: string
  due: string
  priority: "High" | "Medium" | "Low"
  done: boolean
  status?: "To do" | "In progress" | "Done"
  assignee?: string
  notes?: string
  revision?: number
  planId?: string
  planItemId?: string
}
export type Attendee = {
  id: string
  name: string
  email: string
  event: string
  eventId?: string
  status: "Confirmed" | "Pending" | "Declined" | "Waitlisted"
  initials: string
  phone?: string
  notes?: string
  checkedIn?: boolean
  revision?: number
}
export type BudgetItem = {
  label: string
  allocated: number
  spent: number
  color: string
}
export type EventDraftDefaults = Partial<EventInput>
export type Profile = { name: string; email: string; reminders: boolean }
export type WorkspaceData = {
  events: OrganiserEvent[]
  tasks: Task[]
  attendees: Attendee[]
  profile: Profile
  expenses: Expense[]
  plans: PlannerPlan[]
}

export type Expense = {
  id: string
  eventId: string
  title: string
  amount: number
  category:
    | "Venue"
    | "Catering"
    | "Marketing"
    | "Speakers"
    | "Travel"
    | "Equipment"
    | "Other"
  date: string
  vendor?: string
  status: "Pending" | "Paid" | "Cancelled"
  notes?: string
  revision: number
  isOpeningBalance?: boolean
  planId?: string
  planItemId?: string
}
export type AttendeeInput = Pick<
  Attendee,
  "name" | "email" | "status" | "phone" | "notes" | "checkedIn"
> & { eventId: string }
export type TaskInput = {
  title: string
  eventId: string
  due: string
  priority: Task["priority"]
  status: "To do" | "In progress" | "Done"
  assignee?: string
  notes?: string
}
export type ExpenseInput = Omit<Expense, "id" | "revision" | "isOpeningBalance">
export type RecordInput = AttendeeInput | TaskInput | ExpenseInput
export type RecordKind = "attendee" | "task" | "expense"
export type RecordDialog = {
  kind: RecordKind
  id?: string
  eventId?: string
  due?: string
  revision?: number
}
