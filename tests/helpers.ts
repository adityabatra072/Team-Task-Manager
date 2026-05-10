import { AsyncLocalStorage } from "node:async_hooks";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { signSessionToken } from "@/lib/auth/jwt";
import { ProjectRole, type User, type Project } from "@prisma/client";

function getALS(): AsyncLocalStorage<Map<string, string>> {
  return (globalThis as any).__testCookies;
}

export async function createUser(overrides: Partial<{ name: string; email: string; password: string }> = {}): Promise<{ user: User; cookie: string }> {
  const email = overrides.email ?? `user-${Math.random().toString(36).slice(2, 10)}@test.test`;
  const name = overrides.name ?? "Test User";
  const password = overrides.password ?? "Password123!";
  const user = await prisma.user.create({
    data: { name, email, passwordHash: await hashPassword(password) },
  });
  const token = await signSessionToken({ sub: user.id, email: user.email });
  return { user, cookie: `token=${token}` };
}

export async function createProject(adminUserId: string, name = "Test Project"): Promise<Project> {
  return prisma.project.create({
    data: {
      name,
      createdById: adminUserId,
      members: { create: { userId: adminUserId, role: ProjectRole.ADMIN } },
    },
  });
}

export async function addMember(projectId: string, userId: string, role: ProjectRole = ProjectRole.MEMBER) {
  return prisma.projectMember.create({ data: { projectId, userId, role } });
}

type HandlerFn = (req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;

export interface CallOpts {
  body?: unknown;
  cookie?: string;
  params?: Record<string, string>;
  query?: Record<string, string>;
}

function parseCookieString(s: string | undefined): Map<string, string> {
  const map = new Map<string, string>();
  if (!s) return map;
  for (const part of s.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq > 0) map.set(part.slice(0, eq), part.slice(eq + 1));
  }
  return map;
}

export async function callHandler(
  handler: HandlerFn,
  method: string,
  path: string,
  opts: CallOpts = {},
): Promise<{ status: number; json: any }> {
  const url = new URL(`http://localhost${path}`);
  if (opts.query) {
    for (const [k, v] of Object.entries(opts.query)) url.searchParams.set(k, v);
  }
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers["content-type"] = "application/json";
  if (opts.cookie) headers["cookie"] = opts.cookie;

  const req = new Request(url, {
    method,
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });

  const cookieStore = parseCookieString(opts.cookie);
  const als = getALS();

  const res = await als.run(cookieStore, () => handler(req, { params: Promise.resolve(opts.params ?? {}) }));
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  return { status: res.status, json };
}
