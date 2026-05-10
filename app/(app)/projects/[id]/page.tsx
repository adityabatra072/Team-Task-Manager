import { notFound } from "next/navigation";
import { ProjectRole } from "@prisma/client";
import { requireUser } from "@/lib/auth/session";
import { getMembership } from "@/lib/authz/project";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TaskBoard } from "@/components/task-board";
import { MembersPanel } from "@/components/members-panel";
import { ProjectSettings } from "@/components/project-settings";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      members: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { joinedAt: "asc" },
      },
      tasks: {
        include: { assignee: { select: { id: true, name: true, email: true } } },
        orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
      },
    },
  });

  if (!project) notFound();
  const membership = await getMembership(user.id, id);
  if (!membership) notFound(); // Treat non-member as 404 to avoid leaking existence

  const isAdmin = membership.role === ProjectRole.ADMIN;
  const boardMembers = project.members.map((m) => ({
    id: m.user.id,
    name: m.user.name,
    email: m.user.email,
  }));

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
          <Badge variant={isAdmin ? "default" : "secondary"}>{membership.role.toLowerCase()}</Badge>
        </div>
        {project.description && (
          <p className="mt-1 text-sm text-muted-foreground">{project.description}</p>
        )}
      </div>

      <Tabs defaultValue="tasks">
        <TabsList>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          {isAdmin && <TabsTrigger value="settings">Settings</TabsTrigger>}
        </TabsList>
        <TabsContent value="tasks">
          <TaskBoard
            projectId={project.id}
            tasks={project.tasks.map((t) => ({
              id: t.id,
              title: t.title,
              description: t.description,
              dueDate: t.dueDate?.toISOString() ?? null,
              priority: t.priority,
              status: t.status,
              assigneeId: t.assigneeId,
              assignee: t.assignee,
            }))}
            members={boardMembers}
            myRole={membership.role}
            currentUserId={user.id}
          />
        </TabsContent>
        <TabsContent value="members">
          <MembersPanel
            projectId={project.id}
            members={project.members.map((m) => ({
              userId: m.userId,
              role: m.role,
              user: m.user,
            }))}
            isAdmin={isAdmin}
            currentUserId={user.id}
          />
        </TabsContent>
        {isAdmin && (
          <TabsContent value="settings">
            <ProjectSettings projectId={project.id} name={project.name} description={project.description} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
