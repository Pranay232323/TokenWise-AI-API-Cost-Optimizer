import { z } from "zod";
import { workloadItemSchema } from "@/schemas/workload";

export const workspaceNameSchema = z
  .string({
    required_error: "Workspace name is required.",
    invalid_type_error: "Workspace name must be text.",
  })
  .trim()
  .min(1, "Workspace name is required.")
  .max(120, "Workspace name must be 120 characters or fewer.");

export const saveWorkspacePayloadSchema = z.object({
  name: workspaceNameSchema,
  workloads: z
    .array(workloadItemSchema)
    .min(1, "At least one valid workload is required.")
    .max(50, "A workspace can hold at most 50 workloads."),
});

export const createShareReportSchema = z.object({
  reportTitle: z
    .string()
    .trim()
    .min(1, "Report title cannot be empty.")
    .max(140, "Report title must be 140 characters or fewer.")
    .optional(),
  expiresInDays: z
    .number()
    .int("Expiry days must be a whole number.")
    .min(1, "Expiry must be at least 1 day.")
    .max(365, "Expiry cannot exceed 365 days.")
    .nullable()
    .optional(),
});

export const shareTokenFormatSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{32,128}$/, "Invalid share token format.");

export const uuidParamSchema = z
  .string()
  .uuid("Invalid workspace or report identifier.");
