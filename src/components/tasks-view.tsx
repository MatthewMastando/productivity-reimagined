"use client";
import { AddTask } from "./add-task";
import { TaskRow, useShell, type TaskLite } from "./shell";

export function TasksView() {
  const { tasks, today } = useShell();
  const open = tasks.filter((t) => !t.done);
  const groups: [string, TaskLite[]][] = [
    ["Today", open.filter((t) => t.due && t.due <= today)],
    ["Upcoming", open.filter((t) => t.due && t.due > today)],
    ["No date", open.filter((t) => !t.due)],
    ["Done", tasks.filter((t) => t.done).sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? "")).slice(0, 30)],
  ];
  return (
    <div className="page">
      <h1>Tasks</h1>
      <p>Drag any task onto the schedule to give it a time.</p>
      <div className="grp">
        <AddTask />
      </div>
      {tasks.length === 0 && (
        <div className="empty">
          <b>No tasks yet</b>Add one above, or capture with [] at the start. Try &ldquo;Call Sam @fri&rdquo;.
        </div>
      )}
      {groups.map(([label, list]) =>
        list.length ? (
          <div className="grp" key={label}>
            <h3>
              {label}
              <span>{list.length}</span>
            </h3>
            {list.map((t) => (
              <TaskRow key={t.id} task={t} />
            ))}
          </div>
        ) : null,
      )}
    </div>
  );
}
