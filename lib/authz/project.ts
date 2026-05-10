import { ProjectRole, type ProjectMember, type Task } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ForbiddenError, NotFoundError } from "@/lib/auth/errors";

export async function getMembership(userId: string, projectId: string): Promise<ProjectMember | null> {
  return prisma.projectMember.findUnique({
    where: { userId_projectId: { userId, projectId } },
  });
}

export async function requireProjectMember(userId: string, projectId: string): Promise<ProjectMember> {
  const project = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true } });
  if (!project) throw new NotFoundError("Project not found");
  const m = await getMembership(userId, projectId);
  if (!m) throw new ForbiddenError("You are not a member of this project");
  return m;
}

export async function requireProjectAdmin(userId: string, projectId: string): Promise<ProjectMember> {
  const m = await requireProjectMember(userId, projectId);
  if (m.role !== ProjectRole.ADMIN) throw new ForbiddenError("Admin role required");
  return m;
}

export interface TaskEditRights {
  full: boolean;
  statusOnly: boolean;
}

export async function canEditTask(userId: string, task: Pick<Task, "projectId" | "assigneeId">): Promise<TaskEditRights> {
  const m = await getMembership(userId, task.projectId);
  if (!m) return { full: false, statusOnly: false };
  if (m.role === ProjectRole.ADMIN) return { full: true, statusOnly: true };
  if (task.assigneeId === userId) return { full: false, statusOnly: true };
  return { full: false, statusOnly: false };
}

export async function adminCount(projectId: string, tx = prisma): Promise<number> {
  return tx.projectMember.count({
    where: { projectId, role: ProjectRole.ADMIN },
  });
}
