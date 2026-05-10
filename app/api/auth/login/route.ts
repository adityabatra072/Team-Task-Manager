import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { setSessionCookie, toSafeUser } from "@/lib/auth/session";
import { withApiErrors } from "@/lib/api/with-errors";
import { loginSchema } from "@/lib/schemas/auth";
import { UnauthorizedError } from "@/lib/auth/errors";

export const POST = withApiErrors(async (req: Request) => {
  const body = loginSchema.parse(await req.json());

  const user = await prisma.user.findUnique({ where: { email: body.email } });
  if (!user) throw new UnauthorizedError("Invalid email or password");

  const ok = await verifyPassword(body.password, user.passwordHash);
  if (!ok) throw new UnauthorizedError("Invalid email or password");

  await setSessionCookie(user);
  return NextResponse.json({ user: toSafeUser(user) });
});
