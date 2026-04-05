import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, floodsTable } from "@workspace/db";
import {
  ListFloodsQueryParams,
  CreateFloodBody,
  GetFloodParams,
  UpdateFloodParams,
  UpdateFloodBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/floods", async (req, res): Promise<void> => {
  const parsed = ListFloodsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let query = db.select().from(floodsTable).orderBy(desc(floodsTable.createdAt)).$dynamic();

  if (parsed.data.status && parsed.data.status !== "all") {
    query = query.where(eq(floodsTable.status, parsed.data.status));
  }

  if (parsed.data.limit) {
    query = query.limit(parsed.data.limit);
  }

  const floods = await query;
  res.json(floods);
});

router.post("/floods", async (req, res): Promise<void> => {
  const parsed = CreateFloodBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [flood] = await db.insert(floodsTable).values({
    ...parsed.data,
    reportedAt: new Date(),
  }).returning();

  res.status(201).json(flood);
});

router.get("/floods/:id", async (req, res): Promise<void> => {
  const params = GetFloodParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [flood] = await db.select().from(floodsTable).where(eq(floodsTable.id, params.data.id));
  if (!flood) {
    res.status(404).json({ error: "Flood event not found" });
    return;
  }

  res.json(flood);
});

router.patch("/floods/:id", async (req, res): Promise<void> => {
  const params = UpdateFloodParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateFloodBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...body.data };
  if (body.data.status === "resolved") {
    updateData.resolvedAt = new Date();
  }

  const [flood] = await db
    .update(floodsTable)
    .set(updateData)
    .where(eq(floodsTable.id, params.data.id))
    .returning();

  if (!flood) {
    res.status(404).json({ error: "Flood event not found" });
    return;
  }

  res.json(flood);
});

export default router;
