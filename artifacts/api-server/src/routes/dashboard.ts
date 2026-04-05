import { Router, type IRouter } from "express";
import { desc, eq, count, avg, sql } from "drizzle-orm";
import { db, floodsTable, sensorsTable, alertsTable, drainReportsTable, weatherTable } from "@workspace/db";
import { GetFloodHistoryQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [activeFloods] = await db
    .select({ count: count() })
    .from(floodsTable)
    .where(eq(floodsTable.status, "active"));

  const [totalSensors] = await db.select({ count: count() }).from(sensorsTable);
  const [criticalSensors] = await db.select({ count: count() }).from(sensorsTable).where(eq(sensorsTable.status, "critical"));
  const [offlineSensors] = await db.select({ count: count() }).from(sensorsTable).where(eq(sensorsTable.status, "offline"));
  const [activeAlerts] = await db.select({ count: count() }).from(alertsTable).where(eq(alertsTable.isActive, true));
  const [pendingReports] = await db.select({ count: count() }).from(drainReportsTable).where(eq(drainReportsTable.status, "pending"));
  const [latestWeather] = await db.select().from(weatherTable).orderBy(desc(weatherTable.recordedAt)).limit(1);

  const activeFloodCount = activeFloods?.count ?? 0;
  const criticalCount = criticalSensors?.count ?? 0;

  let overallRiskLevel: "low" | "medium" | "high" | "critical" = "low";
  if (activeFloodCount > 3 || criticalCount > 3) overallRiskLevel = "critical";
  else if (activeFloodCount > 1 || criticalCount > 1) overallRiskLevel = "high";
  else if (activeFloodCount > 0 || criticalCount > 0) overallRiskLevel = "medium";

  res.json({
    activeFloodCount,
    totalSensors: totalSensors?.count ?? 0,
    criticalSensors: criticalCount,
    offlineSensors: offlineSensors?.count ?? 0,
    activeAlerts: activeAlerts?.count ?? 0,
    pendingReports: pendingReports?.count ?? 0,
    overallRiskLevel,
    currentRainfallMmPerHr: latestWeather?.rainfallMmPerHr ?? 0,
    lastUpdatedAt: new Date(),
  });
});

router.get("/dashboard/flood-history", async (req, res): Promise<void> => {
  const parsed = GetFloodHistoryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const days = parsed.data.days ?? 30;

  const result = await db.execute(sql`
    SELECT 
      DATE(created_at) as date,
      COUNT(*)::int as flood_count,
      MAX(severity) as max_severity,
      0 as rainfall_mm
    FROM floods
    WHERE created_at >= NOW() - INTERVAL '${sql.raw(String(days))} days'
    GROUP BY DATE(created_at)
    ORDER BY DATE(created_at) ASC
  `);

  res.json((result.rows as Array<{ date: string; flood_count: number; max_severity: string; rainfall_mm: number }>).map(row => ({
    date: String(row.date),
    floodCount: row.flood_count,
    maxSeverity: row.max_severity ?? "low",
    rainfallMm: row.rainfall_mm ?? 0,
  })));
});

router.get("/dashboard/sensor-stats", async (_req, res): Promise<void> => {
  const [totalSensors] = await db.select({ count: count() }).from(sensorsTable);
  const [normalCount] = await db.select({ count: count() }).from(sensorsTable).where(eq(sensorsTable.status, "normal"));
  const [warningCount] = await db.select({ count: count() }).from(sensorsTable).where(eq(sensorsTable.status, "warning"));
  const [criticalCount] = await db.select({ count: count() }).from(sensorsTable).where(eq(sensorsTable.status, "critical"));
  const [offlineCount] = await db.select({ count: count() }).from(sensorsTable).where(eq(sensorsTable.status, "offline"));
  const [avgStats] = await db.select({
    avgWaterLevel: avg(sensorsTable.waterLevelCm),
    avgBlockage: avg(sensorsTable.blockagePercent),
  }).from(sensorsTable);

  res.json({
    totalSensors: totalSensors?.count ?? 0,
    normalCount: normalCount?.count ?? 0,
    warningCount: warningCount?.count ?? 0,
    criticalCount: criticalCount?.count ?? 0,
    offlineCount: offlineCount?.count ?? 0,
    avgWaterLevelCm: parseFloat(String(avgStats?.avgWaterLevel ?? 0)),
    avgBlockagePercent: parseFloat(String(avgStats?.avgBlockage ?? 0)),
  });
});

export default router;
