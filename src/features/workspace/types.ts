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
}
export type Attendee = {
  id: string
  name: string
  email: string
  event: string
  eventId?: string
  status: "Confirmed" | "Pending"
  initials: string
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
}
