import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { db, weatherTable } from "@workspace/db";
import { GetWeatherHistoryQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/weather/current", async (_req, res): Promise<void> => {
  const [latest] = await db.select().from(weatherTable).orderBy(desc(weatherTable.recordedAt)).limit(1);
  if (!latest) {
    res.status(404).json({ error: "No weather data available" });
    return;
  }
  res.json(latest);
});

router.get("/weather/history", async (req, res): Promise<void> => {
  const parsed = GetWeatherHistoryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const limit = parsed.data.hours ?? 24;
  const records = await db.select().from(weatherTable).orderBy(desc(weatherTable.recordedAt)).limit(limit);
  res.json(records);
});

export default router;
