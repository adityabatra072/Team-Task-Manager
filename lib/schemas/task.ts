import { z } from "zod";
import { TaskPriority, TaskStatus } from "@prisma/client";

const dateFromIso = z
  .union([z.string(), z.date(), z.null()])
  .transform((v) => {
    if (v === null || v === "") return null;
    if (v instanceof Date) return v;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid date");
    return d;
  });

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().max(2000).optional(),
  dueDate: dateFromIso.optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  assigneeId: z.string().min(1).nullable().optional(),
});

export const fullTaskUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    dueDate: dateFromIso.optional(),
    priority: z.nativeEnum(TaskPriority).optional(),
    status: z.nativeEnum(TaskStatus).optional(),
    assigneeId: z.string().min(1).nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: "Provide at least one field to update",
  });

// Enforces member-only status updates: any other key is a ZodError → 400.
export const statusOnlyTaskUpdateSchema = z
  .object({
    status: z.nativeEnum(TaskStatus),
  })
  .strict();

export const taskQuerySchema = z.object({
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  assigneeId: z.string().optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type FullTaskUpdateInput = z.infer<typeof fullTaskUpdateSchema>;
export type StatusOnlyTaskUpdateInput = z.infer<typeof statusOnlyTaskUpdateSchema>;
