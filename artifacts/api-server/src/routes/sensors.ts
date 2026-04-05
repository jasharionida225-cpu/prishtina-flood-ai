import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, sensorsTable } from "@workspace/db";
import {
  CreateSensorBody,
  GetSensorParams,
  UpdateSensorParams,
  UpdateSensorBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/sensors", async (_req, res): Promise<void> => {
  const sensors = await db.select().from(sensorsTable).orderBy(sensorsTable.name);
  res.json(sensors);
});

router.post("/sensors", async (req, res): Promise<void> => {
  const parsed = CreateSensorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [sensor] = await db.insert(sensorsTable).values({
    ...parsed.data,
    lastReadingAt: new Date(),
  }).returning();

  res.status(201).json(sensor);
});

router.get("/sensors/:id", async (req, res): Promise<void> => {
  const params = GetSensorParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [sensor] = await db.select().from(sensorsTable).where(eq(sensorsTable.id, params.data.id));
  if (!sensor) {
    res.status(404).json({ error: "Sensor not found" });
    return;
  }

  res.json(sensor);
});

router.patch("/sensors/:id", async (req, res): Promise<void> => {
  const params = UpdateSensorParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateSensorBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [sensor] = await db
    .update(sensorsTable)
    .set({ ...body.data, lastReadingAt: new Date() })
    .where(eq(sensorsTable.id, params.data.id))
    .returning();

  if (!sensor) {
    res.status(404).json({ error: "Sensor not found" });
    return;
  }

  res.json(sensor);
});

export default router;
