import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, decimal, json } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  // إحصائيات اللاعب
  totalWins: int("totalWins").default(0).notNull(),
  totalLosses: int("totalLosses").default(0).notNull(),
  totalScore: int("totalScore").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// جدول الغرف
export const gameRooms = mysqlTable("gameRooms", {
  id: int("id").autoincrement().primaryKey(),
  roomCode: varchar("roomCode", { length: 10 }).notNull().unique(),
  roomName: text("roomName").notNull(),
  creatorId: int("creatorId").notNull(),
  gameMode: mysqlEnum("gameMode", ["race", "rounds", "challenge"]).default("race").notNull(),
  maxPlayers: int("maxPlayers").default(4).notNull(),
  currentPlayers: int("currentPlayers").default(1).notNull(),
  status: mysqlEnum("status", ["waiting", "playing", "finished"]).default("waiting").notNull(),
  category: varchar("category", { length: 50 }).notNull(), // الفئة المختارة
  questionCount: int("questionCount").default(10).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type GameRoom = typeof gameRooms.$inferSelect;
export type InsertGameRoom = typeof gameRooms.$inferInsert;

// جدول لاعبي الغرفة
export const roomPlayers = mysqlTable("roomPlayers", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("roomId").notNull(),
  userId: int("userId").notNull(),
  score: int("score").default(0).notNull(),
  correctAnswers: int("correctAnswers").default(0).notNull(),
  wrongAnswers: int("wrongAnswers").default(0).notNull(),
  joinedAt: timestamp("joinedAt").defaultNow().notNull(),
  leftAt: timestamp("leftAt"),
});

export type RoomPlayer = typeof roomPlayers.$inferSelect;
export type InsertRoomPlayer = typeof roomPlayers.$inferInsert;

// جدول الأسئلة
export const questions = mysqlTable("questions", {
  id: int("id").autoincrement().primaryKey(),
  category: varchar("category", { length: 50 }).notNull(), // إسلاميات، علوم، فن، ثقافة عامة، تاريخ، جغرافيا
  question: text("question").notNull(),
  options: json("options").notNull(), // JSON array من الخيارات
  correctAnswer: varchar("correctAnswer", { length: 255 }).notNull(),
  difficulty: mysqlEnum("difficulty", ["easy", "medium", "hard"]).default("medium").notNull(),
  isAIGenerated: boolean("isAIGenerated").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Question = typeof questions.$inferSelect;
export type InsertQuestion = typeof questions.$inferInsert;

// جدول الأسئلة المستخدمة في الجولات
export const roundQuestions = mysqlTable("roundQuestions", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("roomId").notNull(),
  questionId: int("questionId").notNull(),
  roundNumber: int("roundNumber").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RoundQuestion = typeof roundQuestions.$inferSelect;
export type InsertRoundQuestion = typeof roundQuestions.$inferInsert;

// جدول الإجابات
export const answers = mysqlTable("answers", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("roomId").notNull(),
  userId: int("userId").notNull(),
  questionId: int("questionId").notNull(),
  selectedAnswer: varchar("selectedAnswer", { length: 255 }).notNull(),
  isCorrect: boolean("isCorrect").notNull(),
  timeSpent: int("timeSpent").notNull(), // بالثواني
  pointsEarned: int("pointsEarned").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Answer = typeof answers.$inferSelect;
export type InsertAnswer = typeof answers.$inferInsert;

// جدول النتائج النهائية
export const gameResults = mysqlTable("gameResults", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("roomId").notNull(),
  userId: int("userId").notNull(),
  finalScore: int("finalScore").notNull(),
  rank: int("rank").notNull(),
  totalCorrect: int("totalCorrect").notNull(),
  totalWrong: int("totalWrong").notNull(),
  averageTime: decimal("averageTime", { precision: 5, scale: 2 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type GameResult = typeof gameResults.$inferSelect;
export type InsertGameResult = typeof gameResults.$inferInsert;

// جدول الرسائل (الدردشة النصية)
export const chatMessages = mysqlTable("chatMessages", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("roomId").notNull(),
  userId: int("userId").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = typeof chatMessages.$inferInsert;

// جدول جلسات الصوت
export const voiceSessions = mysqlTable("voiceSessions", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("roomId").notNull(),
  userId: int("userId").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  joinedAt: timestamp("joinedAt").defaultNow().notNull(),
  leftAt: timestamp("leftAt"),
});

export type VoiceSession = typeof voiceSessions.$inferSelect;
export type InsertVoiceSession = typeof voiceSessions.$inferInsert;

// جدول لوحة المتصدرين
export const leaderboard = mysqlTable("leaderboard", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  rank: int("rank").notNull(),
  totalScore: int("totalScore").notNull(),
  totalWins: int("totalWins").notNull(),
  winRate: decimal("winRate", { precision: 5, scale: 2 }).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Leaderboard = typeof leaderboard.$inferSelect;
export type InsertLeaderboard = typeof leaderboard.$inferInsert;
