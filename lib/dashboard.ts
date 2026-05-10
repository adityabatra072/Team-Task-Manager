import { TaskStatus, type PrismaClient } from "@prisma/client";

export interface DashboardData {
  totals: {
    total: number;
    todo: number;
    inProgress: number;
    done: number;
    overdue: number;
    assignedToMe: number;
  };
  projects: Array<{
    id: string;
    name: string;
    myRole: "ADMIN" | "MEMBER";
    taskCount: number;
    statusCounts: Record<TaskStatus, number>;
    overdueCount: number;
    tasksByUser: Array<{ userId: string | null; name: string; count: number }>;
  }>;
  overdueTasks: Array<{
    id: string;
    title: string;
    dueDate: Date;
    projectId: string;
    projectName: string;
    assigneeName: string | null;
  }>;
}

export async function buildDashboard(userId: string, db: PrismaClient): Promise<DashboardData> {
  const now = new Date();

  const memberships = await db.projectMember.findMany({
    where: { userId },
    include: {
      project: {
        include: {
          tasks: {
            include: { assignee: { select: { id: true, name: true } } },
          },
          members: { include: { user: { select: { id: true, name: true } } } },
        },
      },
    },
  });

  let total = 0;
  let todo = 0;
  let inProgress = 0;
  let done = 0;
  let overdue = 0;
  let assignedToMe = 0;

  const projects: DashboardData["projects"] = [];
  const overdueTasks: DashboardData["overdueTasks"] = [];

  for (const m of memberships) {
    const p = m.project;
    const sc: Record<TaskStatus, number> = { TODO: 0, IN_PROGRESS: 0, DONE: 0 };
    let projOverdue = 0;
    const byUser = new Map<string | null, { name: string; count: number }>();

    for (const t of p.tasks) {
      total += 1;
      sc[t.status] += 1;
      if (t.status === "TODO") todo += 1;
      else if (t.status === "IN_PROGRESS") inProgress += 1;
      else if (t.status === "DONE") done += 1;

      if (t.assigneeId === userId) assignedToMe += 1;

      const isOverdue = t.dueDate && t.dueDate < now && t.status !== "DONE";
      if (isOverdue && t.dueDate) {
        overdue += 1;
        projOverdue += 1;
        overdueTasks.push({
          id: t.id,
          title: t.title,
          dueDate: t.dueDate,
          projectId: p.id,
          projectName: p.name,
          assigneeName: t.assignee?.name ?? null,
        });
      }

      const key = t.assigneeId;
      const name = t.assignee?.name ?? "Unassigned";
      const prev = byUser.get(key);
      byUser.set(key, { name, count: (prev?.count ?? 0) + 1 });
    }

    projects.push({
      id: p.id,
      name: p.name,
      myRole: m.role,
      taskCount: p.tasks.length,
      statusCounts: sc,
      overdueCount: projOverdue,
      tasksByUser: Array.from(byUser.entries())
        .map(([userId, v]) => ({ userId, name: v.name, count: v.count }))
        .sort((a, b) => b.count - a.count),
    });
  }

  overdueTasks.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());

  return {
    totals: { total, todo, inProgress, done, overdue, assignedToMe },
    projects: projects.sort((a, b) => b.taskCount - a.taskCount),
    overdueTasks,
  };
}
