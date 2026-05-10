"use client";

import * as React from "react";
import { format } from "date-fns";
import { Plus, User as UserIcon, CalendarDays, AlertTriangle } from "lucide-react";
import { TaskPriority, TaskStatus, ProjectRole } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { TaskDialog, type TaskDialogMember, type TaskDialogTask } from "@/components/task-dialog";

interface BoardTask {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  assigneeId: string | null;
  assignee: { id: string; name: string; email: string } | null;
}

interface Props {
  projectId: string;
  tasks: BoardTask[];
  members: TaskDialogMember[];
  myRole: ProjectRole;
  currentUserId: string;
}

const COLUMNS: Array<{ id: TaskStatus; label: string }> = [
  { id: TaskStatus.TODO, label: "To Do" },
  { id: TaskStatus.IN_PROGRESS, label: "In Progress" },
  { id: TaskStatus.DONE, label: "Done" },
];

function priorityBadge(p: TaskPriority) {
  if (p === TaskPriority.HIGH) return <Badge variant="destructive">High</Badge>;
  if (p === TaskPriority.MEDIUM) return <Badge variant="warning">Medium</Badge>;
  return <Badge variant="secondary">Low</Badge>;
}

export function TaskBoard({ projectId, tasks, members, myRole, currentUserId }: Props) {
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<BoardTask | null>(null);

  const grouped = React.useMemo(() => {
    const g: Record<TaskStatus, BoardTask[]> = { TODO: [], IN_PROGRESS: [], DONE: [] };
    for (const t of tasks) g[t.status].push(t);
    return g;
  }, [tasks]);

  const isAdmin = myRole === ProjectRole.ADMIN;

  return (
    <div className="space-y-4">
      {isAdmin && (
        <div className="flex justify-end">
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            New task
          </Button>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => (
          <div key={col.id} className="rounded-xl border bg-muted/30 p-3">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{col.label}</h3>
              <span className="text-xs text-muted-foreground">{grouped[col.id].length}</span>
            </div>
            <div className="space-y-2">
              {grouped[col.id].length === 0 && (
                <p className="py-6 text-center text-xs text-muted-foreground">No tasks</p>
              )}
              {grouped[col.id].map((t) => {
                const overdue = t.dueDate && new Date(t.dueDate) < new Date() && t.status !== TaskStatus.DONE;
                const assigneeIsMe = t.assigneeId === currentUserId;
                const canEdit = isAdmin || assigneeIsMe;
                return (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => setEditing(t)}
                    className={cn(
                      "w-full rounded-lg border bg-background p-3 text-left shadow-sm transition hover:border-primary/40 hover:shadow",
                      !canEdit && "cursor-default",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium leading-snug">{t.title}</span>
                      {priorityBadge(t.priority)}
                    </div>
                    {t.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{t.description}</p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <UserIcon className="h-3 w-3" />
                        {t.assignee?.name ?? "Unassigned"}
                      </span>
                      {t.dueDate && (
                        <span className={cn("inline-flex items-center gap-1", overdue && "text-destructive")}>
                          {overdue ? <AlertTriangle className="h-3 w-3" /> : <CalendarDays className="h-3 w-3" />}
                          {format(new Date(t.dueDate), "MMM d")}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <TaskDialog
        mode="create"
        open={createOpen}
        onOpenChange={setCreateOpen}
        projectId={projectId}
        myRole={myRole}
        currentUserId={currentUserId}
        members={members}
      />

      {editing && (
        <TaskDialog
          mode="edit"
          open={!!editing}
          onOpenChange={(o) => !o && setEditing(null)}
          projectId={projectId}
          task={editing as TaskDialogTask}
          myRole={myRole}
          currentUserId={currentUserId}
          members={members}
        />
      )}
    </div>
  );
}
