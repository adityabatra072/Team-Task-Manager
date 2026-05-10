import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { withApiErrors } from "@/lib/api/with-errors";
import { buildDashboard } from "@/lib/dashboard";

export const GET = withApiErrors(async () => {
  const user = await requireUser();
  const data = await buildDashboard(user.id, prisma);
  return NextResponse.json(data);
});
