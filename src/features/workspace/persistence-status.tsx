"use client"
import { AlertTriangle, RefreshCw } from "lucide-react"
import { useWorkspace } from "./workspace-provider"
export function PersistenceStatus() {
  const { hydrated, storageError, canRetry, retrySave } = useWorkspace()
  if (!hydrated)
    return (
      <div className="storage-loading" role="status">
        Loading your saved workspace…
      </div>
    )
  if (!storageError) return null
  return (
    <aside className="storage-warning" role="alert">
      <AlertTriangle size={19} />
      <div>
        <strong>Changes may not be saved</strong>
        <p>{storageError}</p>
      </div>
      {canRetry && (
        <button
          className="secondary-button"
          onClick={() => {
            if (
              window.confirm(
                "Save this tab’s current records to browser storage? This replaces the browser copy, including changes saved by another tab."
              )
            )
              retrySave()
          }}
        >
          <RefreshCw size={14} />
          Retry saving
        </button>
      )}
    </aside>
  )
}
