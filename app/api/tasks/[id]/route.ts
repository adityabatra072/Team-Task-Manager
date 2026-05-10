import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { canEditTask, getMembership, requireProjectAdmin } from "@/lib/authz/project";
import { withApiErrors } from "@/lib/api/with-errors";
import {
  fullTaskUpdateSchema,
  statusOnlyTaskUpdateSchema,
} from "@/lib/schemas/task";
import { BadRequestError, ForbiddenError, NotFoundError } from "@/lib/auth/errors";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const GET = withApiErrors<RouteContext>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();

  const task = await prisma.task.findUnique({
    where: { id },
    include: { assignee: { select: { id: true, name: true, email: true } } },
  });
  if (!task) throw new NotFoundError("Task not found");

  const m = await getMembership(user.id, task.projectId);
  if (!m) throw new ForbiddenError("You are not a member of this project");

  return NextResponse.json({ task });
});

export const PATCH = withApiErrors<RouteContext>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();

  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) throw new NotFoundError("Task not found");

  const rights = await canEditTask(user.id, task);
  if (!rights.full && !rights.statusOnly) throw new ForbiddenError();

  const raw = await req.json();
  const data = rights.full
    ? fullTaskUpdateSchema.parse(raw)
    : statusOnlyTaskUpdateSchema.parse(raw);

  if ("assigneeId" in data && data.assigneeId) {
    const m = await getMembership(data.assigneeId, task.projectId);
    if (!m) throw new BadRequestError("Assignee must be a member of this project");
  }

  const updated = await prisma.task.update({
    where: { id },
    data,
    include: { assignee: { select: { id: true, name: true, email: true } } },
  });

  return NextResponse.json({ task: updated });
});

export const DELETE = withApiErrors<RouteContext>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();

  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) throw new NotFoundError("Task not found");

  await requireProjectAdmin(user.id, task.projectId);
  await prisma.task.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});
