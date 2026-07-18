import { z } from "zod";

export const leadStatusValues = ["NEW", "IN_PROGRESS", "QUALIFIED", "CLOSED"] as const;
export const leadSourceValues = ["WEB_FORM", "REFERRAL", "EVENT", "OTHER"] as const;
export const activityTypeValues = ["NOTE", "EMAIL", "STATUS_CHANGE"] as const;

export const createLeadSchema = z.object({
  name: z.string().min(1),
  company: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  source: z.enum(leadSourceValues).optional(),
  inquiry: z.string().optional(),
  assignedTo: z.string().optional(),
});

export const updateLeadSchema = z.object({
  name: z.string().min(1).optional(),
  company: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  source: z.enum(leadSourceValues).optional(),
  status: z.enum(leadStatusValues).optional(),
  inquiry: z.string().optional(),
  assignedTo: z.string().optional(),
});

export const createActivitySchema = z.object({
  type: z.enum(activityTypeValues).default("NOTE"),
  content: z.string().min(1),
  createdBy: z.string().optional(),
});

export const listLeadsQuerySchema = z.object({
  status: z.enum(leadStatusValues).optional(),
  q: z.string().optional(),
});
