import { AlertTriangle, CheckCircle2, Circle, Clock, ListTodo, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DashboardData } from "@/lib/dashboard";

interface Props {
  totals: DashboardData["totals"];
}

export function StatsCards({ totals }: Props) {
  const items = [
    { label: "Total tasks", value: totals.total, icon: ListTodo },
    { label: "To Do", value: totals.todo, icon: Circle },
    { label: "In Progress", value: totals.inProgress, icon: Clock },
    { label: "Done", value: totals.done, icon: CheckCircle2 },
    { label: "Overdue", value: totals.overdue, icon: AlertTriangle, accent: "text-destructive" as const },
    { label: "Assigned to me", value: totals.assignedToMe, icon: User },
  ];
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {items.map((it) => (
        <Card key={it.label}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4">
            <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {it.label}
            </CardTitle>
            <it.icon className={`h-4 w-4 text-muted-foreground ${it.accent ?? ""}`} />
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className={`text-3xl font-semibold ${it.accent ?? ""}`}>{it.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
