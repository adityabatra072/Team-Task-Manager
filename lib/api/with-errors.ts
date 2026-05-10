import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "@/lib/auth/errors";

export type ApiHandler<Ctx = unknown> = (req: Request, ctx: Ctx) => Promise<Response> | Response;

export function withApiErrors<Ctx>(handler: ApiHandler<Ctx>): ApiHandler<Ctx> {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        return NextResponse.json({ error: err.message }, { status: 401 });
      }
      if (err instanceof ForbiddenError) {
        return NextResponse.json({ error: err.message }, { status: 403 });
      }
      if (err instanceof NotFoundError) {
        return NextResponse.json({ error: err.message }, { status: 404 });
      }
      if (err instanceof ConflictError) {
        return NextResponse.json({ error: err.message }, { status: 409 });
      }
      if (err instanceof BadRequestError) {
        return NextResponse.json({ error: err.message }, { status: 400 });
      }
      if (err instanceof ZodError) {
        return NextResponse.json(
          { error: "Validation failed", details: err.flatten() },
          { status: 400 },
        );
      }
      if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === "P2002") {
          return NextResponse.json({ error: "Resource already exists" }, { status: 409 });
        }
        if (err.code === "P2025") {
          return NextResponse.json({ error: "Resource not found" }, { status: 404 });
        }
      }
      console.error("[api] unhandled error:", err);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  };
}
