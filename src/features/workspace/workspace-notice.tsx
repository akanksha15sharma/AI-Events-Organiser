"use client"
import Link from "next/link"
import { CheckCircle2, X } from "lucide-react"
import { useWorkspace } from "./workspace-provider"
export function WorkspaceNotice() {
  const { notice, setNotice } = useWorkspace()
  if (!notice) return null
  return (
    <div className="workspace-notice" role="status">
      <CheckCircle2 size={22} />
      <div>
        <strong>Something good is taking shape.</strong>
        <p>{notice}</p>
        <Link href="/events" onClick={() => setNotice("")}>
          View your events
        </Link>
      </div>
      <button
        className="icon-button"
        aria-label="Dismiss confirmation"
        onClick={() => setNotice("")}
      >
        <X size={18} />
      </button>
    </div>
  )
}
