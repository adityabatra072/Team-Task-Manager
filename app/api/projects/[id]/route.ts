import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { requireProjectAdmin, requireProjectMember } from "@/lib/authz/project";
import { withApiErrors } from "@/lib/api/with-errors";
import { updateProjectSchema } from "@/lib/schemas/project";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const GET = withApiErrors<RouteContext>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const membership = await requireProjectMember(user.id, id);

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      members: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { joinedAt: "asc" },
      },
      _count: { select: { tasks: true } },
    },
  });

  return NextResponse.json({ project, myRole: membership.role });
});

export const PATCH = withApiErrors<RouteContext>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await requireProjectAdmin(user.id, id);

  const body = updateProjectSchema.parse(await req.json());
  const project = await prisma.project.update({ where: { id }, data: body });
  return NextResponse.json({ project });
});

export const DELETE = withApiErrors<RouteContext>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await requireProjectAdmin(user.id, id);

  await prisma.project.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});
