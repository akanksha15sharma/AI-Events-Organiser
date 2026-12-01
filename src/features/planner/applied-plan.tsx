"use client"
import { useRouter } from "next/navigation"
import { Sparkles, Clock, CheckCircle2, CheckSquare } from "lucide-react"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import type { OrganiserEvent } from "@/features/workspace/types"
export function AppliedEventPlan({ event }: { event: OrganiserEvent }) {
  const { setPlannerEventId } = useWorkspace()
  const router = useRouter()
  function open() {
    setPlannerEventId(event.id)
    router.push("/ai-planner")
  }
  if (!event.schedule?.length && !event.planningChecklist?.length)
    return (
      <section className="panel event-plan-invitation">
        <span className="feature-icon">
          <Sparkles size={23} />
        </span>
        <div>
          <h2>A little structure for your next good idea.</h2>
          <p>
            Build an event-specific running order, task suggestions, cost
            estimates and checklist using local rules.
          </p>
        </div>
        <button className="primary-button" onClick={open}>
          Plan this event
        </button>
      </section>
    )
  return (
    <section className="panel applied-plan-panel">
      <div className="panel-heading">
        <div>
          <h2>Your applied event plan</h2>
          <p>
            Reviewed schedule and checklist · generated with local rules, then
            edited by you.
          </p>
        </div>
        <button className="text-button" onClick={open}>
          <Sparkles size={15} />
          Edit in Planner
        </button>
      </div>
      <div className="applied-plan-grid">
        <div>
          <h3>
            <Clock size={17} />
            The running order
          </h3>
          <ol>
            {(event.schedule ?? []).map((item) => (
              <li key={item.id}>
                <span>
                  {item.start} – {item.end}
                </span>
                <div>
                  <strong>{item.title}</strong>
                  {item.notes && <p>{item.notes}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h3>
            <CheckSquare size={17} />
            Planning checkpoints
          </h3>
          <ul>
            {(event.planningChecklist ?? []).map((item) => (
              <li
                key={item.id}
                className={item.done ? "applied-check-done" : ""}
              >
                <CheckCircle2 size={17} />
                <span>
                  {item.title}
                  <small>{item.done ? "Complete" : "To review"}</small>
                </span>
              </li>
            ))}
          </ul>
          <p className="form-note">
            Edit checkpoint text or completion in the Planner and apply the
            reviewed schedule/checklist again. Existing task and expense records
            remain intact.
          </p>
        </div>
      </div>
    </section>
  )
}
