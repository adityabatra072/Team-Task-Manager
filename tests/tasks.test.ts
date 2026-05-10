import { describe, expect, it } from "vitest";
import { POST as createTaskHandler } from "@/app/api/projects/[id]/tasks/route";
import { PATCH as patchTask } from "@/app/api/tasks/[id]/route";
import { prisma } from "@/lib/db";
import { addMember, callHandler, createProject, createUser } from "./helpers";

describe("tasks RBAC", () => {
  it("member PATCHes own task status → 200", async () => {
    const admin = await createUser({ email: "a@test.test" });
    const member = await createUser({ email: "m@test.test" });
    const project = await createProject(admin.user.id);
    await addMember(project.id, member.user.id);

    const task = await prisma.task.create({
      data: { title: "T1", projectId: project.id, assigneeId: member.user.id, createdById: admin.user.id },
    });

    const res = await callHandler(patchTask as any, "PATCH", `/api/tasks/${task.id}`, {
      cookie: member.cookie,
      params: { id: task.id },
      body: { status: "IN_PROGRESS" },
    });
    expect(res.status).toBe(200);
    expect(res.json.task.status).toBe("IN_PROGRESS");
  });

  it("member PATCHes own task priority → 400 (strict status-only schema rejects extra key)", async () => {
    const admin = await createUser({ email: "a@test.test" });
    const member = await createUser({ email: "m@test.test" });
    const project = await createProject(admin.user.id);
    await addMember(project.id, member.user.id);

    const task = await prisma.task.create({
      data: { title: "T1", projectId: project.id, assigneeId: member.user.id, createdById: admin.user.id },
    });

    const res = await callHandler(patchTask as any, "PATCH", `/api/tasks/${task.id}`, {
      cookie: member.cookie,
      params: { id: task.id },
      body: { priority: "HIGH" },
    });
    expect(res.status).toBe(400);
  });

  it("member cannot PATCH another member's task", async () => {
    const admin = await createUser({ email: "a@test.test" });
    const m1 = await createUser({ email: "m1@test.test" });
    const m2 = await createUser({ email: "m2@test.test" });
    const project = await createProject(admin.user.id);
    await addMember(project.id, m1.user.id);
    await addMember(project.id, m2.user.id);

    const task = await prisma.task.create({
      data: { title: "T1", projectId: project.id, assigneeId: m1.user.id, createdById: admin.user.id },
    });

    const res = await callHandler(patchTask as any, "PATCH", `/api/tasks/${task.id}`, {
      cookie: m2.cookie,
      params: { id: task.id },
      body: { status: "DONE" },
    });
    expect(res.status).toBe(403);
  });

  it("admin can create task with any assignee in project", async () => {
    const admin = await createUser({ email: "a@test.test" });
    const member = await createUser({ email: "m@test.test" });
    const project = await createProject(admin.user.id);
    await addMember(project.id, member.user.id);

    const res = await callHandler(createTaskHandler as any, "POST", `/api/projects/${project.id}/tasks`, {
      cookie: admin.cookie,
      params: { id: project.id },
      body: { title: "New task", assigneeId: member.user.id, priority: "HIGH" },
    });
    expect(res.status).toBe(201);
    expect(res.json.task.assigneeId).toBe(member.user.id);
  });

  it("admin can edit any field", async () => {
    const admin = await createUser({ email: "a@test.test" });
    const project = await createProject(admin.user.id);
    const task = await prisma.task.create({
      data: { title: "T1", projectId: project.id, createdById: admin.user.id },
    });

    const res = await callHandler(patchTask as any, "PATCH", `/api/tasks/${task.id}`, {
      cookie: admin.cookie,
      params: { id: task.id },
      body: { title: "Updated", priority: "HIGH", status: "DONE" },
    });
    expect(res.status).toBe(200);
    expect(res.json.task.title).toBe("Updated");
  });
});
