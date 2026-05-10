import { PrismaClient, ProjectRole, TaskPriority, TaskStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "Password123!";

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@demo.test" },
    update: {},
    create: { name: "Demo Admin", email: "admin@demo.test", passwordHash },
  });

  const member = await prisma.user.upsert({
    where: { email: "member@demo.test" },
    update: {},
    create: { name: "Demo Member", email: "member@demo.test", passwordHash },
  });

  const alex = await prisma.user.upsert({
    where: { email: "alex@demo.test" },
    update: {},
    create: { name: "Alex Non-Member", email: "alex@demo.test", passwordHash },
  });

  // Project 1: Website Redesign — admin is ADMIN, member is MEMBER. Alex is NOT a member.
  const website = await prisma.project.upsert({
    where: { id: "seed-project-website" },
    update: {},
    create: {
      id: "seed-project-website",
      name: "Website Redesign",
      description: "Marketing site refresh Q2.",
      createdById: admin.id,
      members: {
        create: [
          { userId: admin.id, role: ProjectRole.ADMIN },
          { userId: member.id, role: ProjectRole.MEMBER },
        ],
      },
    },
  });

  // Project 2: Internal Wiki — member is ADMIN, admin is MEMBER. Proves per-project roles.
  const wiki = await prisma.project.upsert({
    where: { id: "seed-project-wiki" },
    update: {},
    create: {
      id: "seed-project-wiki",
      name: "Internal Wiki",
      description: "Engineering knowledge base.",
      createdById: member.id,
      members: {
        create: [
          { userId: member.id, role: ProjectRole.ADMIN },
          { userId: admin.id, role: ProjectRole.MEMBER },
        ],
      },
    },
  });

  const now = Date.now();
  const d = (days: number) => new Date(now + days * 24 * 60 * 60 * 1000);

  const websiteTasks: Array<{
    id: string;
    title: string;
    description?: string;
    dueDate?: Date;
    priority: TaskPriority;
    status: TaskStatus;
    assigneeId: string | null;
  }> = [
    {
      id: "seed-task-1",
      title: "Draft new homepage hero copy",
      description: "Work with marketing on the new value prop.",
      dueDate: d(1),
      priority: TaskPriority.HIGH,
      status: TaskStatus.TODO,
      assigneeId: member.id,
    },
    {
      id: "seed-task-2",
      title: "Migrate blog to MDX",
      description: "Convert existing posts from WordPress export.",
      dueDate: d(3),
      priority: TaskPriority.MEDIUM,
      status: TaskStatus.IN_PROGRESS,
      assigneeId: member.id,
    },
    {
      id: "seed-task-3",
      title: "Update favicon",
      priority: TaskPriority.LOW,
      status: TaskStatus.DONE,
      assigneeId: admin.id,
    },
    {
      id: "seed-task-4",
      title: "Audit broken redirects",
      description: "Needed before launch.",
      dueDate: d(-1), // Overdue
      priority: TaskPriority.HIGH,
      status: TaskStatus.TODO,
      assigneeId: null,
    },
    {
      id: "seed-task-5",
      title: "Write 404 page",
      priority: TaskPriority.MEDIUM,
      status: TaskStatus.TODO,
      assigneeId: admin.id,
    },
  ];

  for (const t of websiteTasks) {
    await prisma.task.upsert({
      where: { id: t.id },
      update: {},
      create: {
        id: t.id,
        title: t.title,
        description: t.description,
        dueDate: t.dueDate,
        priority: t.priority,
        status: t.status,
        projectId: website.id,
        assigneeId: t.assigneeId,
        createdById: admin.id,
      },
    });
  }

  await prisma.task.upsert({
    where: { id: "seed-task-wiki-1" },
    update: {},
    create: {
      id: "seed-task-wiki-1",
      title: "Document deployment runbook",
      description: "For on-call engineers.",
      dueDate: d(5),
      priority: TaskPriority.MEDIUM,
      status: TaskStatus.TODO,
      projectId: wiki.id,
      assigneeId: admin.id,
      createdById: member.id,
    },
  });

  console.log("Seed complete.");
  console.log("Demo accounts:");
  console.log("  admin@demo.test  / Password123!  (admin of Website Redesign, member of Internal Wiki)");
  console.log("  member@demo.test / Password123!  (member of Website Redesign, admin of Internal Wiki)");
  console.log("  alex@demo.test   / Password123!  (not a member of any project)");
  console.log(`  Unused non-member: ${alex.email}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
