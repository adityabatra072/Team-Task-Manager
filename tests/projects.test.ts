import { describe, expect, it } from "vitest";
import { GET as listProjects, POST as createProjectHandler } from "@/app/api/projects/route";
import { GET as getProject, PATCH as patchProject, DELETE as deleteProject } from "@/app/api/projects/[id]/route";
import { addMember, callHandler, createProject, createUser } from "./helpers";
import { prisma } from "@/lib/db";

describe("projects", () => {
  it("non-member cannot GET project (404 to avoid leaking existence)", async () => {
    const a = await createUser({ email: "a@test.test" });
    const b = await createUser({ email: "b@test.test" });
    const project = await createProject(a.user.id);

    const res = await callHandler(getProject as any, "GET", `/api/projects/${project.id}`, {
      cookie: b.cookie,
      params: { id: project.id },
    });
    expect(res.status).toBe(403);
  });

  it("after admin adds member, member can GET project", async () => {
    const a = await createUser({ email: "admin@test.test" });
    const b = await createUser({ email: "member@test.test" });
    const project = await createProject(a.user.id);
    await addMember(project.id, b.user.id);

    const res = await callHandler(getProject as any, "GET", `/api/projects/${project.id}`, {
      cookie: b.cookie,
      params: { id: project.id },
    });
    expect(res.status).toBe(200);
    expect(res.json.myRole).toBe("MEMBER");
  });

  it("member cannot PATCH project", async () => {
    const a = await createUser({ email: "admin@test.test" });
    const b = await createUser({ email: "member@test.test" });
    const project = await createProject(a.user.id);
    await addMember(project.id, b.user.id);

    const res = await callHandler(patchProject as any, "PATCH", `/api/projects/${project.id}`, {
      cookie: b.cookie,
      params: { id: project.id },
      body: { name: "Hacked" },
    });
    expect(res.status).toBe(403);
  });

  it("admin deletes project cascades tasks and memberships", async () => {
    const a = await createUser({ email: "admin@test.test" });
    const b = await createUser({ email: "member@test.test" });
    const project = await createProject(a.user.id);
    await addMember(project.id, b.user.id);
    await prisma.task.create({
      data: { title: "t", projectId: project.id, createdById: a.user.id },
    });

    const res = await callHandler(deleteProject as any, "DELETE", `/api/projects/${project.id}`, {
      cookie: a.cookie,
      params: { id: project.id },
    });
    expect(res.status).toBe(200);
    expect(await prisma.task.count()).toBe(0);
    expect(await prisma.projectMember.count()).toBe(0);
  });

  it("creating a project makes the creator an ADMIN and list returns it", async () => {
    const a = await createUser({ email: "solo@test.test" });
    const create = await callHandler(createProjectHandler as any, "POST", "/api/projects", {
      cookie: a.cookie,
      body: { name: "Solo" },
    });
    expect(create.status).toBe(201);

    const list = await callHandler(listProjects as any, "GET", "/api/projects", { cookie: a.cookie });
    expect(list.status).toBe(200);
    expect(list.json.projects).toHaveLength(1);
    expect(list.json.projects[0].myRole).toBe("ADMIN");
  });
});
