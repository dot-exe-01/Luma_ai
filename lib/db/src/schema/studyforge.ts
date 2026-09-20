import {
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

export type QuizQuestionData = {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
};

export const studyMaterialsTable = pgTable("study_materials", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  title: varchar("title", { length: 120 }).notNull(),
  extractedText: text("extracted_text").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const quizzesTable = pgTable("quizzes", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  materialId: integer("material_id")
    .notNull()
    .references(() => studyMaterialsTable.id, { onDelete: "cascade" }),
  questions: jsonb("questions").$type<QuizQuestionData[]>().notNull(),
  score: integer("score"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const usageTable = pgTable("usage", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  usageDate: varchar("usage_date", { length: 10 }).notNull(),
  quizGenerations: integer("quiz_generations").notNull().default(0),
}, (table) => [
  uniqueIndex("usage_user_date_idx").on(table.userId, table.usageDate),
]);

export type StudyMaterial = typeof studyMaterialsTable.$inferSelect;
export type Quiz = typeof quizzesTable.$inferSelect;