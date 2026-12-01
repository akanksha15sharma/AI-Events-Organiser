"use client"
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react"
import { savePlannerDraft, applyPlannerPlan } from "../planner/planner-model"
import type { PlannerPlan, ApplyPlanOptions } from "../planner/planner-types"
import { applyRecordCommand } from "./management-model"
import { applyEventCommand } from "./workspace-model"
import {
  createDemoSession,
  DEMO_SESSION_KEY,
  restoreDemoSession,
  signOutDemo,
  synchronizeProfile,
} from "./auth-model"
import {
  subscribe,
  getSnapshot,
  getServerSnapshot,
  connectWorkspace,
  commitWorkspace,
  retrySave,
} from "./workspace-store"
import type {
  EventDraftDefaults,
  EventInput,
  Profile,
  RecordKind,
  RecordDialog,
  RecordInput,
} from "./types"
function useWorkspaceState() {
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  )
  useEffect(connectWorkspace, [])
  const { events, tasks, attendees, expenses, plans, profile } = snapshot.data
  const [plannerEventId, setPlannerEventId] = useState("")
  const [recordDialog, setRecordDialog] = useState<RecordDialog | null>(null)
  const [recordDelete, setRecordDelete] = useState<RecordDialog | null>(null)
  const [search, setSearch] = useState("")
  const [createOpen, rawSetCreateOpen] = useState(false)
  const [createDefaults, setCreateDefaults] = useState<EventDraftDefaults>({})
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingRevision, setEditingRevision] = useState<number | undefined>()
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleteRevision, setDeleteRevision] = useState<number | undefined>()
  const [eventCategory, setEventCategory] = useState("All categories")
  const [notice, setNotice] = useState("")
  const [session, setSession] = useState<{
    name: string
    email: string
  } | null>(null)
  const [sessionReady, setSessionReady] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setSession(restoreDemoSession(localStorage))
      } catch {}
      setSessionReady(true)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])
  function signIn(name: string, email: string) {
    const next = createDemoSession(name, email)
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(next))
    setSession(next)
    commitWorkspace((data) => ({
      ...data,
      profile: synchronizeProfile(data.profile, next),
    }))
  }
  function signOut() {
    signOutDemo(localStorage)
    setSession(null)
  }
  function setCreateOpen(open: boolean) {
    rawSetCreateOpen(open)
    setCreateDefaults({})
    setEditingId(null)
    setEditingRevision(undefined)
  }
  function openCreateEvent(defaults: EventDraftDefaults = {}) {
    setCreateDefaults(defaults)
    setEditingId(null)
    setEditingRevision(undefined)
    rawSetCreateOpen(true)
  }
  function openEditEvent(id: string) {
    const event = events.find((item) => item.id === id)
    if (!event) return
    setCreateDefaults(event)
    setEditingId(id)
    setEditingRevision(event.revision)
    rawSetCreateOpen(true)
  }
  function addEvent(input: EventInput) {
    const id = crypto.randomUUID()
    commitWorkspace((data) =>
      applyEventCommand(data, {
        type: "create",
        input,
        id,
        now: new Date().toISOString(),
      })
    )
    setNotice(`“${input.title}” was created.`)
    return id
  }
  function updateEvent(id: string, input: EventInput) {
    commitWorkspace((data) =>
      applyEventCommand(data, {
        type: "edit",
        id,
        input,
        revision: editingRevision,
        now: new Date().toISOString(),
      })
    )
    setNotice(`“${input.title}” was updated.`)
  }
  function duplicateEvent(id: string) {
    const newId = crypto.randomUUID()
    commitWorkspace((data) =>
      applyEventCommand(data, {
        type: "duplicate",
        id,
        newId,
        now: new Date().toISOString(),
      })
    )
    setNotice(
      "A fresh draft was created. Registrations and spending were reset; linked tasks and attendee profiles were not copied."
    )
    return newId
  }
  function requestDeleteEvent(id: string) {
    const event = events.find((item) => item.id === id)
    setDeleteId(id)
    setDeleteRevision(event?.revision)
  }
  function deleteEvent(id: string) {
    commitWorkspace((data) =>
      applyEventCommand(data, { type: "delete", id, revision: deleteRevision })
    )
    setDeleteId(null)
    setNotice(
      "Event and its linked task, guest and expense records were removed from this workspace."
    )
  }
  function openRecord(
    kind: RecordKind,
    id?: string,
    defaults: { eventId?: string; due?: string } = {}
  ) {
    const records =
      kind === "attendee" ? attendees : kind === "task" ? tasks : expenses
    const record = records.find((item) => item.id === id)
    setRecordDialog({ kind, id, ...defaults, revision: record?.revision })
  }
  function requestRecordDelete(kind: RecordKind, id: string) {
    const records =
      kind === "attendee" ? attendees : kind === "task" ? tasks : expenses
    setRecordDelete({
      kind,
      id,
      revision: records.find((item) => item.id === id)?.revision,
    })
  }
  function saveRecord(
    kind: RecordKind,
    input: RecordInput,
    id?: string,
    revision?: number
  ) {
    const nextId = id ?? crypto.randomUUID()
    commitWorkspace((data) =>
      applyRecordCommand(data, {
        kind,
        action: "save",
        id: nextId,
        input,
        revision,
        now: new Date().toISOString(),
      })
    )
    setNotice(
      `${kind === "attendee" ? "Guest" : kind === "task" ? "Task" : "Expense"} ${id ? "updated" : "created"}. Related totals have been refreshed.`
    )
    return nextId
  }
  function deleteRecord(target: RecordDialog) {
    if (!target.id) return
    commitWorkspace((data) =>
      applyRecordCommand(data, {
        kind: target.kind,
        action: "delete",
        id: target.id!,
        revision: target.revision,
        now: new Date().toISOString(),
      })
    )
    setRecordDelete(null)
    setNotice("Record removed. Related totals have been refreshed.")
  }
  function toggleTask(id: string) {
    const task = tasks.find((item) => item.id === id)
    if (!task) return
    saveRecord(
      "task",
      {
        title: task.title,
        eventId: task.eventId ?? "",
        due: task.due,
        priority: task.priority,
        status: task.done ? "To do" : "Done",
        assignee: task.assignee,
        notes: task.notes,
      },
      id,
      task.revision
    )
  }
  function confirmAttendee(id: string) {
    const person = attendees.find((item) => item.id === id)
    if (!person) return
    saveRecord(
      "attendee",
      {
        name: person.name,
        email: person.email,
        eventId: person.eventId ?? "",
        status: "Confirmed",
        phone: person.phone,
        checkedIn: person.checkedIn,
        notes: person.notes,
      },
      id,
      person.revision
    )
  }
  function savePlan(plan: PlannerPlan) {
    const result = commitWorkspace(
      (data) => savePlannerDraft(data, plan, new Date().toISOString()).data
    )
    setNotice(
      "Planner draft updated in your workspace. Nothing was applied to the event yet."
    )
    return result.plans.find((item) => item.id === plan.id)!
  }
  function applyPlan(plan: PlannerPlan, options: ApplyPlanOptions) {
    const result = commitWorkspace(
      (data) =>
        applyPlannerPlan(data, plan, options, new Date().toISOString()).data
    )
    setNotice(
      "Selected plan sections were applied. Existing task and expense records were preserved; estimates are pending, not paid."
    )
    return result.plans.find((item) => item.id === plan.id)!
  }
  function setProfile(value: Profile) {
    commitWorkspace((data) => ({ ...data, profile: value }))
    if (session) {
      const next = { name: value.name, email: value.email }
      localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(next))
      setSession(next)
    }
  }
  return {
    events,
    tasks,
    attendees,
    profile,
    session,
    sessionReady,
    signIn,
    signOut,
    expenses,
    plans,
    plannerEventId,
    setPlannerEventId,
    savePlan,
    applyPlan,
    recordDialog,
    setRecordDialog,
    recordDelete,
    setRecordDelete,
    openRecord,
    requestRecordDelete,
    saveRecord,
    deleteRecord,
    setProfile,
    search,
    setSearch,
    createOpen,
    setCreateOpen,
    createDefaults,
    openCreateEvent,
    editingId,
    openEditEvent,
    addEvent,
    updateEvent,
    duplicateEvent,
    deleteId,
    setDeleteId,
    requestDeleteEvent,
    deleteEvent,
    eventCategory,
    setEventCategory,
    notice,
    setNotice,
    toggleTask,
    confirmAttendee,
    hydrated: snapshot.hydrated,
    now: snapshot.now,
    storageError: snapshot.storageError,
    canRetry: snapshot.canRetry,
    retrySave,
  }
}
const WorkspaceContext = createContext<ReturnType<
  typeof useWorkspaceState
> | null>(null)
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const workspace = useWorkspaceState()
  return (
    <WorkspaceContext.Provider value={workspace}>
      {children}
    </WorkspaceContext.Provider>
  )
}
export function useWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context)
    throw new Error("useWorkspace must be used within WorkspaceProvider")
  return context
}
