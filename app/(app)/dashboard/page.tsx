import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { buildDashboard } from "@/lib/dashboard";
import { StatsCards } from "@/components/stats-cards";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const data = await buildDashboard(user.id, prisma);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back, {user.name}</h1>
        <p className="text-sm text-muted-foreground">
          A summary of tasks across the {data.projects.length}{" "}
          {data.projects.length === 1 ? "project" : "projects"} you&apos;re part of.
        </p>
      </div>

      <StatsCards totals={data.totals} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Overdue tasks</CardTitle>
            <CardDescription>Past their due date and not yet done.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.overdueTasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing overdue. Nice work.</p>
            ) : (
              <ul className="space-y-3">
                {data.overdueTasks.map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-3 rounded-md border p-3">
                    <div className="min-w-0">
                      <Link href={`/projects/${t.projectId}`} className="block truncate text-sm font-medium hover:underline">
                        {t.title}
                      </Link>
                      <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{t.projectName}</span>
                        <span>·</span>
                        <span>{t.assigneeName ?? "Unassigned"}</span>
                      </div>
                    </div>
                    <Badge variant="destructive" className="shrink-0">
                      {formatDistanceToNow(t.dueDate, { addSuffix: true })}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Projects</CardTitle>
            <CardDescription>Task count and role for each of your projects.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.projects.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                You&apos;re not a member of any projects yet.{" "}
                <Link className="underline" href="/projects">
                  Create one
                </Link>
                .
              </p>
            ) : (
              <ul className="space-y-2">
                {data.projects.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/projects/${p.id}`}
                      className="flex items-center justify-between rounded-md border p-3 hover:bg-accent"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium">{p.name}</span>
                          <Badge variant={p.myRole === "ADMIN" ? "default" : "secondary"}>
                            {p.myRole.toLowerCase()}
                          </Badge>
                        </div>
                        <div className="mt-1 flex gap-3 text-xs text-muted-foreground">
                          <span>{p.taskCount} tasks</span>
                          <span>{p.statusCounts.IN_PROGRESS} in progress</span>
                          {p.overdueCount > 0 && (
                            <span className="text-destructive">{p.overdueCount} overdue</span>
                          )}
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {data.projects.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Tasks per member</CardTitle>
            <CardDescription>How work is distributed within each project.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {data.projects.map((p) => (
              <div key={p.id}>
                <div className="mb-2 flex items-center justify-between">
                  <Link href={`/projects/${p.id}`} className="text-sm font-medium hover:underline">
                    {p.name}
                  </Link>
                  <span className="text-xs text-muted-foreground">{p.taskCount} total</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {p.tasksByUser.length === 0 ? (
                    <span className="text-xs text-muted-foreground">No tasks yet.</span>
                  ) : (
                    p.tasksByUser.map((u) => (
                      <Badge key={u.userId ?? "none"} variant="outline">
                        {u.name}: {u.count}
                      </Badge>
                    ))
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
