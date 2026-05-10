import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { setSessionCookie, toSafeUser } from "@/lib/auth/session";
import { withApiErrors } from "@/lib/api/with-errors";
import { signupSchema } from "@/lib/schemas/auth";
import { ConflictError } from "@/lib/auth/errors";

export const POST = withApiErrors(async (req: Request) => {
  const body = signupSchema.parse(await req.json());

  const existing = await prisma.user.findUnique({ where: { email: body.email } });
  if (existing) throw new ConflictError("An account with this email already exists");

  const passwordHash = await hashPassword(body.password);
  const user = await prisma.user.create({
    data: { name: body.name, email: body.email, passwordHash },
  });

  await setSessionCookie(user);
  return NextResponse.json({ user: toSafeUser(user) }, { status: 201 });
});
