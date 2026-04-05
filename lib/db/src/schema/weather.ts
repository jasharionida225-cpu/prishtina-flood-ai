import { pgTable, serial, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const weatherTable = pgTable("weather", {
  id: serial("id").primaryKey(),
  tempC: real("temp_c").notNull(),
  humidity: real("humidity").notNull(),
  rainfallMmPerHr: real("rainfall_mm_per_hr").notNull(),
  windSpeedKmh: real("wind_speed_kmh").notNull(),
  condition: text("condition").notNull(),
  description: text("description").notNull(),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
});

export const insertWeatherSchema = createInsertSchema(weatherTable).omit({ id: true });
export type InsertWeather = z.infer<typeof insertWeatherSchema>;
export type Weather = typeof weatherTable.$inferSelect;
