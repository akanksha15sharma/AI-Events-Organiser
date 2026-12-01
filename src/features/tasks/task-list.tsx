"use client"

import { useWorkspace } from "@/features/workspace/workspace-provider"
import { formatDate } from "@/features/workspace/demo-data"
export function TaskList({ limit }: { limit?: number }) {
  const { tasks, toggleTask, hydrated } = useWorkspace()
  if (!tasks.length)
    return (
      <div className="empty-state">
        <h3>Your checklist has room to grow</h3>
        <p>
          No linked tasks remain. Your event records are available from Events.
        </p>
      </div>
    )
  return (
    <div className="task-list">
      {tasks.slice(0, limit).map((task) => (
        <label
          key={task.id}
          className={`task-row ${task.done ? "task-done" : ""}`}
        >
          <input
            type="checkbox"
            disabled={!hydrated}
            checked={task.done}
            onChange={() => toggleTask(task.id)}
          />
          <span className="task-copy">
            <strong>{task.title}</strong>
            <small>{task.event}</small>
          </span>
          <span className="task-due">{formatDate(task.due)}</span>
          <span className={`priority ${task.priority.toLowerCase()}`}>
            {task.priority}
          </span>
        </label>
      ))}
    </div>
  )
}
