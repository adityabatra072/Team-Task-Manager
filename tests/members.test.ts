import { describe, expect, it } from "vitest";
import { POST as addMemberHandler } from "@/app/api/projects/[id]/members/route";
import { PATCH as patchMember, DELETE as deleteMember } from "@/app/api/projects/[id]/members/[userId]/route";
import { ProjectRole } from "@prisma/client";
import { addMember, callHandler, createProject, createUser } from "./helpers";

describe("members", () => {
  it("adding non-existent user returns 404", async () => {
    const admin = await createUser({ email: "a@test.test" });
    const project = await createProject(admin.user.id);

    const res = await callHandler(addMemberHandler as any, "POST", `/api/projects/${project.id}/members`, {
      cookie: admin.cookie,
      params: { id: project.id },
      body: { email: "nobody@nope.test" },
    });
    expect(res.status).toBe(404);
  });

  it("last-admin demotion blocked with 400", async () => {
    const admin = await createUser({ email: "a@test.test" });
    const project = await createProject(admin.user.id);

    const res = await callHandler(patchMember as any, "PATCH", `/api/projects/${project.id}/members/${admin.user.id}`, {
      cookie: admin.cookie,
      params: { id: project.id, userId: admin.user.id },
      body: { role: "MEMBER" },
    });
    expect(res.status).toBe(400);
    expect(res.json.error).toMatch(/at least one admin/i);
  });

  it("last-admin removal blocked with 400", async () => {
    const admin = await createUser({ email: "a@test.test" });
    const project = await createProject(admin.user.id);

    const res = await callHandler(deleteMember as any, "DELETE", `/api/projects/${project.id}/members/${admin.user.id}`, {
      cookie: admin.cookie,
      params: { id: project.id, userId: admin.user.id },
    });
    expect(res.status).toBe(400);
  });

  it("admin can demote after promoting another admin", async () => {
    const admin = await createUser({ email: "a@test.test" });
    const other = await createUser({ email: "o@test.test" });
    const project = await createProject(admin.user.id);
    await addMember(project.id, other.user.id, ProjectRole.ADMIN);

    const res = await callHandler(patchMember as any, "PATCH", `/api/projects/${project.id}/members/${admin.user.id}`, {
      cookie: admin.cookie,
      params: { id: project.id, userId: admin.user.id },
      body: { role: "MEMBER" },
    });
    expect(res.status).toBe(200);
  });
});
