import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { db, predictionsTable, riskZonesTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/predictions/current", async (_req, res): Promise<void> => {
  const [prediction] = await db.select().from(predictionsTable).orderBy(desc(predictionsTable.createdAt)).limit(1);
  if (!prediction) {
    res.status(404).json({ error: "No prediction available" });
    return;
  }

  res.json({
    ...prediction,
    predictedFloodAreas: JSON.parse(prediction.predictedFloodAreas),
    triggerFactors: JSON.parse(prediction.triggerFactors),
  });
});

router.get("/predictions/zones", async (_req, res): Promise<void> => {
  const zones = await db.select().from(riskZonesTable);
  res.json(zones.map(z => ({
    ...z,
    affectedStreets: JSON.parse(z.affectedStreets),
  })));
});

export default router;
