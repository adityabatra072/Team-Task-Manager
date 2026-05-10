import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { requireProjectAdmin, requireProjectMember } from "@/lib/authz/project";
import { withApiErrors } from "@/lib/api/with-errors";
import { addMemberSchema } from "@/lib/schemas/member";
import { ConflictError, NotFoundError } from "@/lib/auth/errors";
import { ProjectRole } from "@prisma/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const GET = withApiErrors<RouteContext>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await requireProjectMember(user.id, id);

  const members = await prisma.projectMember.findMany({
    where: { projectId: id },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { joinedAt: "asc" },
  });

  return NextResponse.json({ members });
});

export const POST = withApiErrors<RouteContext>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await requireProjectAdmin(user.id, id);

  const body = addMemberSchema.parse(await req.json());
  const target = await prisma.user.findUnique({ where: { email: body.email } });
  if (!target) {
    throw new NotFoundError("No user found with that email. They must sign up first.");
  }

  const existing = await prisma.projectMember.findUnique({
    where: { userId_projectId: { userId: target.id, projectId: id } },
  });
  if (existing) throw new ConflictError("User is already a member of this project");

  const member = await prisma.projectMember.create({
    data: {
      userId: target.id,
      projectId: id,
      role: body.role ?? ProjectRole.MEMBER,
    },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  return NextResponse.json({ member }, { status: 201 });
});
