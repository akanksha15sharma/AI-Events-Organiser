"use client"
import { CheckCircle2, ListTodo } from "lucide-react"
import { PageHeading } from "@/components/layout/page-heading"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { TaskList } from "./task-list"
export function TasksScreen() {
  const { tasks } = useWorkspace()
  const complete = tasks.filter((task) => task.done).length
  return (
    <>
      <PageHeading
        title="The details make the difference"
        description="One checklist. A little less on your mind."
      />
      <div className="task-summary">
        <span className="feature-icon">
          <ListTodo size={23} />
        </span>
        <div>
          <strong>{tasks.length - complete} things to move forward</strong>
          <p>
            {complete} of {tasks.length} tasks complete. You’re making progress.
          </p>
        </div>
        <span className="task-completion">
          <CheckCircle2 size={18} />
          {Math.round((tasks.length ? complete / tasks.length : 0) * 100)}%
        </span>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <h2>Your planning checklist</h2>
          <span className="count-pill">{tasks.length} tasks</span>
        </div>
        <div className="completion-track">
          <span
            style={{
              width: `${(tasks.length ? complete / tasks.length : 0) * 100}%`,
            }}
          />
        </div>
        <TaskList />
        <div className="panel-bottom">
          Check off a task to update your overview. Changes are stored in this
          browser when storage is available.
        </div>
      </section>
    </>
  )
}
