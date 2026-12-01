import type { Attendee, BudgetItem, OrganiserEvent, Task } from "./types"

export const demoToday = "2026-11-30"

export const demoEvents: OrganiserEvent[] = [
  {
    id: "evt-1",
    title: "Design Forward Summit",
    category: "Conference",
    date: "2026-12-04",
    time: "09:00",
    location: "The Glasshouse, Mumbai",
    attendees: 248,
    capacity: 300,
    status: "Confirmed",
  },
  {
    id: "evt-2",
    title: "Creative Minds Workshop",
    category: "Workshop",
    date: "2026-12-08",
    time: "10:30",
    location: "Studio 42, Bengaluru",
    attendees: 32,
    capacity: 40,
    status: "Confirmed",
  },
  {
    id: "evt-3",
    title: "Founders & Friends",
    category: "Networking",
    date: "2026-12-12",
    time: "18:00",
    location: "The Collective, Delhi",
    attendees: 86,
    capacity: 120,
    status: "Confirmed",
  },
  {
    id: "evt-4",
    title: "Winter Team Celebration",
    category: "Celebration",
    date: "2026-12-18",
    time: "19:00",
    location: "The Terrace, Mumbai",
    attendees: 64,
    capacity: 80,
    status: "Draft",
  },
  {
    id: "evt-5",
    title: "Product Leaders Roundtable",
    category: "Networking",
    date: "2026-12-22",
    time: "14:00",
    location: "Online · Google Meet",
    attendees: 24,
    capacity: 30,
    status: "Confirmed",
  },
]
export const demoTasks: Task[] = [
  {
    id: "task-1",
    title: "Finalize the speaker lineup",
    event: "Design Forward Summit",
    due: "2026-12-01",
    priority: "High",
    done: false,
  },
  {
    id: "task-2",
    title: "Send attendee welcome emails",
    event: "Creative Minds Workshop",
    due: "2026-12-03",
    priority: "Medium",
    done: false,
  },
  {
    id: "task-3",
    title: "Confirm catering menu",
    event: "Design Forward Summit",
    due: "2026-12-02",
    priority: "High",
    done: false,
  },
  {
    id: "task-4",
    title: "Prepare registration desk materials",
    event: "Founders & Friends",
    due: "2026-12-08",
    priority: "Low",
    done: false,
  },
  {
    id: "task-5",
    title: "Book the event venue",
    event: "Design Forward Summit",
    due: "2026-11-28",
    priority: "Medium",
    done: true,
  },
]
export const demoAttendees: Attendee[] = [
  {
    id: "a-1",
    name: "Aarav Sharma",
    email: "aarav@example.com",
    event: "Design Forward Summit",
    status: "Confirmed",
    initials: "AS",
  },
  {
    id: "a-2",
    name: "Priya Mehta",
    email: "priya@example.com",
    event: "Creative Minds Workshop",
    status: "Confirmed",
    initials: "PM",
  },
  {
    id: "a-3",
    name: "Rohan Patel",
    email: "rohan@example.com",
    event: "Founders & Friends",
    status: "Pending",
    initials: "RP",
  },
  {
    id: "a-4",
    name: "Ananya Rao",
    email: "ananya@example.com",
    event: "Design Forward Summit",
    status: "Confirmed",
    initials: "AR",
  },
  {
    id: "a-5",
    name: "Kabir Singh",
    email: "kabir@example.com",
    event: "Winter Team Celebration",
    status: "Pending",
    initials: "KS",
  },
  {
    id: "a-6",
    name: "Diya Kapoor",
    email: "diya@example.com",
    event: "Product Leaders Roundtable",
    status: "Confirmed",
    initials: "DK",
  },
]
export const budgetItems: BudgetItem[] = [
  { label: "Venue & setup", allocated: 120000, spent: 95000, color: "#8461ef" },
  {
    label: "Food & beverages",
    allocated: 80000,
    spent: 48000,
    color: "#b49af7",
  },
  { label: "Marketing", allocated: 45000, spent: 27000, color: "#34b8a2" },
  {
    label: "Speakers & entertainment",
    allocated: 65000,
    spent: 42000,
    color: "#f3b861",
  },
  { label: "Other expenses", allocated: 40000, spent: 18000, color: "#739ae9" },
]
export const categories = [
  "Conference",
  "Workshop",
  "Networking",
  "Celebration",
] as const
export function formatDate(
  date: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }
) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", {
    ...options,
    timeZone: "UTC",
  })
}
export function formatMoney(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(value)
}
