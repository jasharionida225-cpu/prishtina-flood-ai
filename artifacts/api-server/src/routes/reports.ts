import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, drainReportsTable } from "@workspace/db";
import {
  ListReportsQueryParams,
  CreateReportBody,
  UpdateReportStatusParams,
  UpdateReportStatusBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/reports", async (req, res): Promise<void> => {
  const parsed = ListReportsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let query = db.select().from(drainReportsTable).orderBy(desc(drainReportsTable.createdAt)).$dynamic();

  if (parsed.data.status) {
    query = query.where(eq(drainReportsTable.status, parsed.data.status));
  }

  const reports = await query;
  res.json(reports);
});

router.post("/reports", async (req, res): Promise<void> => {
  const parsed = CreateReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [report] = await db.insert(drainReportsTable).values({
    ...parsed.data,
    status: "pending",
  }).returning();

  res.status(201).json(report);
});

router.patch("/reports/:id/status", async (req, res): Promise<void> => {
  const params = UpdateReportStatusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateReportStatusBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [report] = await db
    .update(drainReportsTable)
    .set({ status: body.data.status, updatedAt: new Date() })
    .where(eq(drainReportsTable.id, params.data.id))
    .returning();

  if (!report) {
    res.status(404).json({ error: "Report not found" });
    return;
  }

  res.json(report);
});

export default router;
