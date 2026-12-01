import { seedWorkspace, indiaNow } from "./workspace-model.ts"
import {
  readWorkspace,
  writeWorkspace,
  STORAGE_KEY,
  decodeWorkspace,
  encodeWorkspace,
} from "./persistence.ts"
import type { WorkspaceData } from "./types"
import type { StorageAdapter } from "./persistence.ts"
type Snapshot = {
  data: WorkspaceData
  hydrated: boolean
  now: string
  storageError: string
  canRetry: boolean
}
const initial: Snapshot = {
  data: seedWorkspace(),
  hydrated: false,
  now: "2026-11-30T00:00",
  storageError: "",
  canRetry: false,
}
let snapshot = initial
let adapter: StorageAdapter | null = null
let persist = true
let corrupt = false
const listeners = new Set<() => void>()
function publish(next: Snapshot) {
  snapshot = next
  listeners.forEach((listener) => listener())
}
export const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export const getSnapshot = () => snapshot
export const getServerSnapshot = () => initial
export function hydrateWorkspace() {
  if (snapshot.hydrated) return
  try {
    adapter = window.localStorage
    let loaded: WorkspaceData | null
    try {
      loaded = readWorkspace(adapter)
    } catch {
      corrupt = true
      throw new Error(
        "The saved workspace could not be read. Its original copy has been preserved. This tab is using sample records in memory; recover or clear the browser copy before reloading."
      )
    }
    const data = loaded ?? seedWorkspace()
    publish({ ...snapshot, data, hydrated: true, now: indiaNow() })
    if (!loaded) {
      try {
        writeWorkspace(adapter, data)
      } catch {
        persist = false
        publish({
          ...snapshot,
          storageError:
            "Browser storage is unavailable or full. Changes in this tab will not survive a refresh until saving succeeds.",
          canRetry: true,
        })
      }
    }
  } catch (error) {
    persist = false
    publish({
      ...snapshot,
      hydrated: true,
      now: indiaNow(),
      storageError:
        corrupt && error instanceof Error
          ? error.message
          : "Browser storage is blocked. You can work in this tab, but changes will not survive a refresh.",
      canRetry: !corrupt,
    })
  }
}
export function commitWorkspace(
  update: (data: WorkspaceData) => WorkspaceData
) {
  if (!snapshot.hydrated)
    throw new Error(
      "Your saved workspace is still loading. Please try again in a moment."
    )
  let base = snapshot.data
  if (persist && adapter) {
    try {
      base = readWorkspace(adapter) ?? base
    } catch {
      persist = false
      corrupt = true
      publish({
        ...snapshot,
        storageError:
          "The stored copy changed to an unreadable format. It has not been overwritten. Further changes stay in this tab.",
        canRetry: false,
      })
    }
  }
  const data = decodeWorkspace(encodeWorkspace(update(base)))
  let storageError = snapshot.storageError
  if (persist && adapter) {
    try {
      writeWorkspace(adapter, data)
      storageError = ""
    } catch {
      persist = false
      storageError =
        "Storage is full or unavailable. These changes exist in this tab only; remove large covers or free browser space, then retry saving."
    }
  }
  publish({
    ...snapshot,
    data,
    now: indiaNow(),
    storageError,
    canRetry: !persist && !corrupt,
  })
  return data
}
export function retrySave() {
  try {
    if (corrupt)
      throw new Error(
        "The unreadable stored copy is preserved. Recover it before replacing browser data."
      )
    adapter = window.localStorage
    writeWorkspace(adapter, snapshot.data)
    persist = true
    publish({ ...snapshot, storageError: "", canRetry: false })
  } catch (error) {
    publish({
      ...snapshot,
      storageError:
        error instanceof Error ? error.message : "Saving is still unavailable.",
    })
  }
}
export function connectWorkspace() {
  hydrateWorkspace()
  const receive = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return
    if (!persist) {
      publish({
        ...snapshot,
        storageError:
          "Another tab changed the browser copy while this tab has unsaved changes. This tab has been kept intact; retry saving only if you want to replace the stored copy.",
      })
      return
    }
    try {
      const data = adapter ? readWorkspace(adapter) : null
      publish({
        ...snapshot,
        data: data ?? seedWorkspace(),
        now: indiaNow(),
        storageError: "",
      })
    } catch {
      persist = false
      corrupt = true
      publish({
        ...snapshot,
        storageError:
          "Another tab stored an unreadable workspace. The original data is preserved; this tab will keep its current records in memory.",
        canRetry: false,
      })
    }
  }
  window.addEventListener("storage", receive)
  const timer = window.setInterval(
    () => publish({ ...snapshot, now: indiaNow() }),
    60000
  )
  return () => {
    window.removeEventListener("storage", receive)
    window.clearInterval(timer)
  }
}
