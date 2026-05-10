import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { withApiErrors } from "@/lib/api/with-errors";
import { createProjectSchema } from "@/lib/schemas/project";
import { ProjectRole } from "@prisma/client";

export const GET = withApiErrors(async () => {
  const user = await requireUser();
  const projects = await prisma.project.findMany({
    where: { members: { some: { userId: user.id } } },
    include: {
      _count: { select: { tasks: true, members: true } },
      members: { where: { userId: user.id }, select: { role: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({
    projects: projects.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      taskCount: p._count.tasks,
      memberCount: p._count.members,
      myRole: p.members[0]?.role ?? null,
    })),
  });
});

export const POST = withApiErrors(async (req: Request) => {
  const user = await requireUser();
  const body = createProjectSchema.parse(await req.json());

  const project = await prisma.project.create({
    data: {
      name: body.name,
      description: body.description,
      createdById: user.id,
      members: { create: { userId: user.id, role: ProjectRole.ADMIN } },
    },
  });

  return NextResponse.json({ project }, { status: 201 });
});
