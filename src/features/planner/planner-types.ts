import type { EventCategory, Expense, Task } from "../workspace/types.ts"
export type PlannerStyle = "Balanced" | "Experience-first" | "Lean"
export type PlannerInput = {
  brief: string
  guests: number
  budget: number
  duration: number
  style: PlannerStyle
}
export type ScheduleItem = {
  id: string
  title: string
  start: string
  end: string
  notes: string
}
export type PlannerTask = {
  id: string
  title: string
  due: string
  priority: Task["priority"]
  assignee: string
  notes: string
  selected: boolean
}
export type BudgetEstimate = {
  id: string
  title: string
  category: Expense["category"]
  amount: number
  selected: boolean
}
export type PlanningChecklistItem = { id: string; title: string; done: boolean }
export type PlannerPlan = {
  id: string
  eventId: string
  revision: number
  sourceEventRevision: number
  category: EventCategory
  input: PlannerInput
  signals: string[]
  schedule: ScheduleItem[]
  tasks: PlannerTask[]
  estimates: BudgetEstimate[]
  checklist: PlanningChecklistItem[]
  createdAt: string
  updatedAt: string
  appliedAt?: string
}
export type ApplyPlanOptions = {
  saveEventPlan: boolean
  addTasks: boolean
  addEstimates: boolean
  updateBudget: boolean
}
