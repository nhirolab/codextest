import { Router } from "express";
import { prisma } from "../db";
import {
  createActivitySchema,
  createLeadSchema,
  listLeadsQuerySchema,
  updateLeadSchema,
} from "../validation";

export const leadsRouter = Router();

leadsRouter.get("/", async (req, res) => {
  const parsed = listLeadsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const { status, q } = parsed.data;

  const leads = await prisma.lead.findMany({
    where: {
      status,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { company: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  res.json(leads);
});

leadsRouter.post("/", async (req, res) => {
  const parsed = createLeadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const lead = await prisma.lead.create({
    data: {
      ...parsed.data,
      activities: {
        create: {
          type: "STATUS_CHANGE",
          content: "リードが作成されました（ステータス: NEW）",
        },
      },
    },
  });

  res.status(201).json(lead);
});

leadsRouter.get("/:id", async (req, res) => {
  const lead = await prisma.lead.findUnique({
    where: { id: req.params.id },
    include: { activities: { orderBy: { createdAt: "desc" } } },
  });

  if (!lead) {
    return res.status(404).json({ error: "Lead not found" });
  }

  res.json(lead);
});

leadsRouter.patch("/:id", async (req, res) => {
  const parsed = updateLeadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const existing = await prisma.lead.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    return res.status(404).json({ error: "Lead not found" });
  }

  const { status, ...rest } = parsed.data;
  const statusChanged = status !== undefined && status !== existing.status;

  const lead = await prisma.lead.update({
    where: { id: req.params.id },
    data: {
      ...rest,
      ...(status !== undefined ? { status } : {}),
      ...(statusChanged
        ? {
            activities: {
              create: {
                type: "STATUS_CHANGE",
                content: `ステータスを ${existing.status} から ${status} に変更しました`,
              },
            },
          }
        : {}),
    },
  });

  res.json(lead);
});

leadsRouter.post("/:id/activities", async (req, res) => {
  const parsed = createActivitySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const existing = await prisma.lead.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    return res.status(404).json({ error: "Lead not found" });
  }

  const activity = await prisma.leadActivity.create({
    data: {
      leadId: req.params.id,
      ...parsed.data,
    },
  });

  res.status(201).json(activity);
});
