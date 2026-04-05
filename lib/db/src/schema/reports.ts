import { pgTable, serial, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const drainReportsTable = pgTable("drain_reports", {
  id: serial("id").primaryKey(),
  reporterName: text("reporter_name"),
  street: text("street").notNull(),
  district: text("district").notNull(),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  description: text("description").notNull(),
  severity: text("severity").notNull().$type<"low" | "medium" | "high">(),
  status: text("status").notNull().default("pending").$type<"pending" | "reviewed" | "resolved">(),
  photoUrl: text("photo_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertDrainReportSchema = createInsertSchema(drainReportsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertDrainReport = z.infer<typeof insertDrainReportSchema>;
export type DrainReport = typeof drainReportsTable.$inferSelect;
