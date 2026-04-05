import { pgTable, serial, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const sensorsTable = pgTable("sensors", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  street: text("street").notNull(),
  district: text("district").notNull(),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  type: text("type").notNull().$type<"drain" | "water_level" | "rainfall">(),
  status: text("status").notNull().default("normal").$type<"normal" | "warning" | "critical" | "offline">(),
  waterLevelCm: real("water_level_cm").notNull().default(0),
  blockagePercent: real("blockage_percent").notNull().default(0),
  lastReadingAt: timestamp("last_reading_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertSensorSchema = createInsertSchema(sensorsTable).omit({ id: true, createdAt: true });
export type InsertSensor = z.infer<typeof insertSensorSchema>;
export type Sensor = typeof sensorsTable.$inferSelect;
