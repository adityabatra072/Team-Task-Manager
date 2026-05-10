import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { withApiErrors } from "@/lib/api/with-errors";

export const GET = withApiErrors(async () => {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user });
});
