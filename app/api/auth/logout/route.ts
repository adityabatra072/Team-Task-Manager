import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth/session";
import { withApiErrors } from "@/lib/api/with-errors";

export const POST = withApiErrors(async () => {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
});
