import { pgTable, serial, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const predictionsTable = pgTable("predictions", {
  id: serial("id").primaryKey(),
  overallRiskScore: real("overall_risk_score").notNull(),
  riskLevel: text("risk_level").notNull().$type<"low" | "medium" | "high" | "critical">(),
  predictedFloodAreas: text("predicted_flood_areas").notNull(),
  confidencePercent: real("confidence_percent").notNull(),
  triggerFactors: text("trigger_factors").notNull(),
  nextUpdateAt: timestamp("next_update_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const riskZonesTable = pgTable("risk_zones", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  district: text("district").notNull(),
  riskLevel: text("risk_level").notNull().$type<"low" | "medium" | "high" | "critical">(),
  riskScore: real("risk_score").notNull(),
  affectedStreets: text("affected_streets").notNull(),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  radius: real("radius").notNull(),
});

export const insertPredictionSchema = createInsertSchema(predictionsTable).omit({ id: true });
export type InsertPrediction = z.infer<typeof insertPredictionSchema>;
export type Prediction = typeof predictionsTable.$inferSelect;
export type RiskZone = typeof riskZonesTable.$inferSelect;
