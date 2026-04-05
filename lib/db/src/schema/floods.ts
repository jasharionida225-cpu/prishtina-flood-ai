import { pgTable, serial, text, real, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const floodsTable = pgTable("floods", {
  id: serial("id").primaryKey(),
  location: text("location").notNull(),
  street: text("street").notNull(),
  district: text("district").notNull(),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  severity: text("severity").notNull().$type<"low" | "medium" | "high" | "critical">(),
  status: text("status").notNull().default("active").$type<"active" | "resolved">(),
  waterLevelCm: real("water_level_cm").notNull(),
  description: text("description"),
  reportedAt: timestamp("reported_at").notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertFloodSchema = createInsertSchema(floodsTable).omit({ id: true, createdAt: true });
export type InsertFlood = z.infer<typeof insertFloodSchema>;
export type Flood = typeof floodsTable.$inferSelect;
