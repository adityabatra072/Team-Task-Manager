import { describe, expect, it } from "vitest";
import { GET as dashboardHandler } from "@/app/api/dashboard/route";
import { prisma } from "@/lib/db";
import { addMember, callHandler, createProject, createUser } from "./helpers";

describe("dashboard", () => {
  it("returns accurate totals and overdue count", async () => {
    const admin = await createUser({ email: "a@test.test" });
    const member = await createUser({ email: "m@test.test" });
    const project = await createProject(admin.user.id);
    await addMember(project.id, member.user.id);

    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.task.createMany({
      data: [
        { title: "T1", status: "TODO", priority: "HIGH", dueDate: yesterday, projectId: project.id, createdById: admin.user.id, assigneeId: admin.user.id },
        { title: "T2", status: "IN_PROGRESS", priority: "MEDIUM", dueDate: tomorrow, projectId: project.id, createdById: admin.user.id, assigneeId: member.user.id },
        { title: "T3", status: "DONE", priority: "LOW", dueDate: yesterday, projectId: project.id, createdById: admin.user.id, assigneeId: admin.user.id },
      ],
    });

    const res = await callHandler(dashboardHandler as any, "GET", "/api/dashboard", { cookie: admin.cookie });
    expect(res.status).toBe(200);
    expect(res.json.totals.total).toBe(3);
    expect(res.json.totals.todo).toBe(1);
    expect(res.json.totals.inProgress).toBe(1);
    expect(res.json.totals.done).toBe(1);
    // Yesterday+TODO = overdue (1); yesterday+DONE doesn't count.
    expect(res.json.totals.overdue).toBe(1);
    expect(res.json.totals.assignedToMe).toBe(2);
    expect(res.json.overdueTasks).toHaveLength(1);
  });

  it("dashboard only includes projects the user is a member of", async () => {
    const a = await createUser({ email: "a@test.test" });
    const b = await createUser({ email: "b@test.test" });
    const projA = await createProject(a.user.id, "A");
    const projB = await createProject(b.user.id, "B");

    await prisma.task.create({ data: { title: "ta", projectId: projA.id, createdById: a.user.id } });
    await prisma.task.create({ data: { title: "tb", projectId: projB.id, createdById: b.user.id } });

    const res = await callHandler(dashboardHandler as any, "GET", "/api/dashboard", { cookie: a.cookie });
    expect(res.status).toBe(200);
    expect(res.json.totals.total).toBe(1);
    expect(res.json.projects).toHaveLength(1);
    expect(res.json.projects[0].name).toBe("A");
  });
});
