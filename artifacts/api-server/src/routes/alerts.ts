import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, alertsTable } from "@workspace/db";
import {
  ListAlertsQueryParams,
  CreateAlertBody,
  DismissAlertParams,
} from "@workspace/api-zod";
import { z } from "zod";

const router: IRouter = Router();

router.get("/alerts", async (req, res): Promise<void> => {
  const parsed = ListAlertsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let query = db.select().from(alertsTable).orderBy(desc(alertsTable.createdAt)).$dynamic();

  const conditions = [];
  if (parsed.data.active !== undefined) {
    conditions.push(eq(alertsTable.isActive, parsed.data.active));
  }
  if (parsed.data.severity) {
    conditions.push(eq(alertsTable.severity, parsed.data.severity));
  }
  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const alerts = await query;
  res.json(alerts);
});

router.post("/alerts", async (req, res): Promise<void> => {
  const parsed = CreateAlertBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [alert] = await db.insert(alertsTable).values({
    ...parsed.data,
    isActive: true,
  }).returning();

  res.status(201).json(alert);
});

const EmergencyAlertBody = z.object({
  lat: z.number(),
  lng: z.number(),
  riskZoneName: z.string().optional(),
  message: z.string().optional(),
});

router.post("/alerts/emergency", async (req, res): Promise<void> => {
  const userId = (req.session as any).userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = EmergencyAlertBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { lat, lng, riskZoneName, message } = parsed.data;
  const locationStr = riskZoneName ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  const alertMessage = message ?? `Qytetar në rrezik — vendndodhja: ${locationStr} (lat: ${lat.toFixed(5)}, lng: ${lng.toFixed(5)})`;

  const [alert] = await db.insert(alertsTable).values({
    title: `🚨 SOS Qytetar — ${locationStr}`,
    message: alertMessage,
    severity: "critical",
    isActive: true,
  }).returning();

  res.status(201).json(alert);
});

router.patch("/alerts/:id/dismiss", async (req, res): Promise<void> => {
  const params = DismissAlertParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [alert] = await db
    .update(alertsTable)
    .set({ isActive: false, dismissedAt: new Date() })
    .where(eq(alertsTable.id, params.data.id))
    .returning();

  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }

  res.json(alert);
});

export default router;
