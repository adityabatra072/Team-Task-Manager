import { z } from "zod";
import { ProjectRole } from "@prisma/client";

export const addMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  role: z.nativeEnum(ProjectRole).optional(),
});

export const updateMemberSchema = z.object({
  role: z.nativeEnum(ProjectRole),
});

export type AddMemberInput = z.infer<typeof addMemberSchema>;
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;
