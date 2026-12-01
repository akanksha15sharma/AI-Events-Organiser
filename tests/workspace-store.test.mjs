import test from "node:test"
import assert from "node:assert/strict"
import {
  seedWorkspace,
  applyEventCommand,
} from "../src/features/workspace/workspace-model.ts"
import {
  encodeWorkspace,
  STORAGE_KEY,
} from "../src/features/workspace/persistence.ts"
class MemoryStorage {
  map = new Map()
  getItem(key) {
    return this.map.get(key) ?? null
  }
  setItem(key, value) {
    this.map.set(key, value)
  }
  removeItem(key) {
    this.map.delete(key)
  }
}
let sequence = 0
async function store(storage) {
  globalThis.window = {
    localStorage: storage,
    addEventListener() {},
    removeEventListener() {},
    setInterval() {
      return 1
    },
    clearInterval() {},
  }
  return import(
    `../src/features/workspace/workspace-store.ts?test=${++sequence}`
  )
}
test("hydration loads persisted empty records before any initial seed can overwrite them", async () => {
  const storage = new MemoryStorage(),
    empty = {
      ...seedWorkspace(),
      events: [],
      tasks: [],
      attendees: [],
      expenses: [],
    }
  storage.setItem(STORAGE_KEY, encodeWorkspace(empty))
  const workspaceStore = await store(storage)
  assert.equal(workspaceStore.getServerSnapshot().hydrated, false)
  workspaceStore.hydrateWorkspace()
  assert.equal(workspaceStore.getSnapshot().hydrated, true)
  assert.equal(workspaceStore.getSnapshot().data.events.length, 0)
  assert.equal(JSON.parse(storage.getItem(STORAGE_KEY)).data.events.length, 0)
})
test("unreadable storage enters an explicit memory mode and preserves original bytes", async () => {
  const storage = new MemoryStorage()
  storage.setItem(STORAGE_KEY, "broken")
  const workspaceStore = await store(storage)
  workspaceStore.hydrateWorkspace()
  assert.ok(workspaceStore.getSnapshot().storageError)
  assert.equal(workspaceStore.getSnapshot().canRetry, false)
  workspaceStore.commitWorkspace((data) => ({
    ...data,
    profile: { ...data.profile, name: "Changed locally" },
  }))
  assert.equal(storage.getItem(STORAGE_KEY), "broken")
  assert.equal(
    workspaceStore.getSnapshot().data.profile.name,
    "Changed locally"
  )
})
test("quota failure exposes unsaved state and retry can persist it after recovery", async () => {
  const storage = new MemoryStorage(),
    workspaceStore = await store(storage)
  workspaceStore.hydrateWorkspace()
  const write = storage.setItem.bind(storage)
  storage.setItem = () => {
    throw new Error("quota")
  }
  workspaceStore.commitWorkspace((data) => ({
    ...data,
    profile: { ...data.profile, name: "Locally updated" },
  }))
  assert.ok(workspaceStore.getSnapshot().storageError)
  assert.equal(workspaceStore.getSnapshot().canRetry, true)
  assert.equal(
    JSON.parse(storage.getItem(STORAGE_KEY)).data.profile.name,
    "Akanksha"
  )
  storage.setItem = write
  workspaceStore.retrySave()
  assert.equal(workspaceStore.getSnapshot().storageError, "")
  assert.equal(
    JSON.parse(storage.getItem(STORAGE_KEY)).data.profile.name,
    "Locally updated"
  )
})
test("commands read the latest browser copy to avoid overwriting another tab's unrelated record", async () => {
  const storage = new MemoryStorage(),
    workspaceStore = await store(storage)
  workspaceStore.hydrateWorkspace()
  const other = applyEventCommand(seedWorkspace(), {
    type: "duplicate",
    id: "evt-1",
    newId: "other-tab-copy",
    now: "2026-12-01T00:00:00Z",
  })
  storage.setItem(STORAGE_KEY, encodeWorkspace(other))
  workspaceStore.commitWorkspace((data) => ({
    ...data,
    profile: { ...data.profile, name: "New name" },
  }))
  assert.ok(
    workspaceStore
      .getSnapshot()
      .data.events.some((event) => event.id === "other-tab-copy")
  )
})
