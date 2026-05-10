import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { POST as signupHandler } from "@/app/api/auth/signup/route";
import { POST as loginHandler } from "@/app/api/auth/login/route";
import { GET as meHandler } from "@/app/api/auth/me/route";
import { callHandler } from "./helpers";

describe("auth flow", () => {
  it("signup → login → me returns the user", async () => {
    const signup = await callHandler(signupHandler as any, "POST", "/api/auth/signup", {
      body: { name: "Alice", email: "alice@test.test", password: "Password123!" },
    });
    expect(signup.status).toBe(201);
    expect(signup.json.user.email).toBe("alice@test.test");
    expect(signup.json.user.passwordHash).toBeUndefined();

    const login = await callHandler(loginHandler as any, "POST", "/api/auth/login", {
      body: { email: "alice@test.test", password: "Password123!" },
    });
    expect(login.status).toBe(200);

    const created = await prisma.user.findUnique({ where: { email: "alice@test.test" } });
    expect(created).not.toBeNull();

    // Simulate cookie by signing a token manually (same as login would set).
    const { signSessionToken } = await import("@/lib/auth/jwt");
    const token = await signSessionToken({ sub: created!.id, email: created!.email });
    const me = await callHandler(meHandler as any, "GET", "/api/auth/me", {
      cookie: `token=${token}`,
    });
    expect(me.status).toBe(200);
    expect(me.json.user.email).toBe("alice@test.test");
  });

  it("signup rejects weak passwords", async () => {
    const res = await callHandler(signupHandler as any, "POST", "/api/auth/signup", {
      body: { name: "Alice", email: "alice2@test.test", password: "weak" },
    });
    expect(res.status).toBe(400);
  });

  it("login with wrong password returns 401", async () => {
    await callHandler(signupHandler as any, "POST", "/api/auth/signup", {
      body: { name: "Bob", email: "bob@test.test", password: "Password123!" },
    });
    const res = await callHandler(loginHandler as any, "POST", "/api/auth/login", {
      body: { email: "bob@test.test", password: "WrongPass1!" },
    });
    expect(res.status).toBe(401);
  });

  it("/api/auth/me without cookie returns 401", async () => {
    const res = await callHandler(meHandler as any, "GET", "/api/auth/me");
    expect(res.status).toBe(401);
  });
});
