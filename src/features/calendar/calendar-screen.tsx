"use client"
import { Plus } from "lucide-react"
import { PageHeading } from "@/components/layout/page-heading"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { CalendarPanel } from "./calendar-panel"
export function CalendarScreen() {
  const { setCreateOpen } = useWorkspace()
  return (
    <>
      <PageHeading
        title="A little room for everything"
        description="Your events, dates and possibilities — all in one place."
        action={
          <button
            className="primary-button"
            onClick={() => setCreateOpen(true)}
          >
            <Plus size={17} />
            Create event
          </button>
        }
      />
      <CalendarPanel expanded />
    </>
  )
}
