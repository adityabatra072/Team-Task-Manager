import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { requireProjectAdmin } from "@/lib/authz/project";
import { withApiErrors } from "@/lib/api/with-errors";
import { updateMemberSchema } from "@/lib/schemas/member";
import { BadRequestError, NotFoundError } from "@/lib/auth/errors";
import { ProjectRole } from "@prisma/client";

interface RouteContext {
  params: Promise<{ id: string; userId: string }>;
}

export const PATCH = withApiErrors<RouteContext>(async (req, { params }) => {
  const { id, userId } = await params;
  const caller = await requireUser();
  await requireProjectAdmin(caller.id, id);

  const body = updateMemberSchema.parse(await req.json());

  const result = await prisma.$transaction(async (tx) => {
    const target = await tx.projectMember.findUnique({
      where: { userId_projectId: { userId, projectId: id } },
    });
    if (!target) throw new NotFoundError("Member not found");

    // Last-admin check: if we're demoting the only remaining admin.
    if (target.role === ProjectRole.ADMIN && body.role !== ProjectRole.ADMIN) {
      const admins = await tx.projectMember.count({
        where: { projectId: id, role: ProjectRole.ADMIN },
      });
      if (admins <= 1) {
        throw new BadRequestError("Projects must have at least one admin");
      }
    }

    return tx.projectMember.update({
      where: { userId_projectId: { userId, projectId: id } },
      data: { role: body.role },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
  });

  return NextResponse.json({ member: result });
});

export const DELETE = withApiErrors<RouteContext>(async (_req, { params }) => {
  const { id, userId } = await params;
  const caller = await requireUser();
  await requireProjectAdmin(caller.id, id);

  await prisma.$transaction(async (tx) => {
    const target = await tx.projectMember.findUnique({
      where: { userId_projectId: { userId, projectId: id } },
    });
    if (!target) throw new NotFoundError("Member not found");

    if (target.role === ProjectRole.ADMIN) {
      const admins = await tx.projectMember.count({
        where: { projectId: id, role: ProjectRole.ADMIN },
      });
      if (admins <= 1) {
        throw new BadRequestError("Projects must have at least one admin");
      }
    }

    await tx.projectMember.delete({
      where: { userId_projectId: { userId, projectId: id } },
    });
  });

  return NextResponse.json({ ok: true });
});
