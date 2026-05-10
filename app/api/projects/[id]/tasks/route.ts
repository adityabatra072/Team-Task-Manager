import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { requireProjectAdmin, requireProjectMember, getMembership } from "@/lib/authz/project";
import { withApiErrors } from "@/lib/api/with-errors";
import { createTaskSchema, taskQuerySchema } from "@/lib/schemas/task";
import { BadRequestError } from "@/lib/auth/errors";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const GET = withApiErrors<RouteContext>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await requireProjectMember(user.id, id);

  const url = new URL(req.url);
  const q = taskQuerySchema.parse({
    status: url.searchParams.get("status") ?? undefined,
    priority: url.searchParams.get("priority") ?? undefined,
    assigneeId: url.searchParams.get("assigneeId") ?? undefined,
  });

  const tasks = await prisma.task.findMany({
    where: {
      projectId: id,
      ...(q.status && { status: q.status }),
      ...(q.priority && { priority: q.priority }),
      ...(q.assigneeId && { assigneeId: q.assigneeId }),
    },
    include: { assignee: { select: { id: true, name: true, email: true } } },
    orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ tasks });
});

export const POST = withApiErrors<RouteContext>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await requireProjectAdmin(user.id, id);

  const body = createTaskSchema.parse(await req.json());

  if (body.assigneeId) {
    const m = await getMembership(body.assigneeId, id);
    if (!m) throw new BadRequestError("Assignee must be a member of this project");
  }

  const task = await prisma.task.create({
    data: {
      title: body.title,
      description: body.description,
      dueDate: body.dueDate,
      priority: body.priority,
      projectId: id,
      assigneeId: body.assigneeId ?? null,
      createdById: user.id,
    },
    include: { assignee: { select: { id: true, name: true, email: true } } },
  });

  return NextResponse.json({ task }, { status: 201 });
});
