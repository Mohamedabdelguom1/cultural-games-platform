import { eq, desc, and, gte, lte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, gameRooms, roomPlayers, questions, answers, gameResults, leaderboard, chatMessages, voiceSessions, roundQuestions } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============ Game Rooms ============

export async function createGameRoom(data: {
  roomCode: string;
  roomName: string;
  creatorId: number;
  gameMode: "race" | "rounds" | "challenge";
  maxPlayers: number;
  category: string;
  questionCount: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(gameRooms).values(data);
  return result;
}

export async function getRoomByCode(roomCode: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(gameRooms).where(eq(gameRooms.roomCode, roomCode)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getRoomById(roomId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(gameRooms).where(eq(gameRooms.id, roomId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updateRoomStatus(roomId: number, status: "waiting" | "playing" | "finished") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(gameRooms).set({ status }).where(eq(gameRooms.id, roomId));
}

export async function updateRoomPlayerCount(roomId: number, count: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(gameRooms).set({ currentPlayers: count }).where(eq(gameRooms.id, roomId));
}

// ============ Room Players ============

export async function addPlayerToRoom(roomId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(roomPlayers).values({ roomId, userId });
}

export async function getRoomPlayers(roomId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(roomPlayers).where(eq(roomPlayers.roomId, roomId));
}

export async function updatePlayerScore(roomPlayerId: number, score: number, correctAnswers: number, wrongAnswers: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(roomPlayers).set({ score, correctAnswers, wrongAnswers }).where(eq(roomPlayers.id, roomPlayerId));
}

export async function removePlayerFromRoom(roomId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(roomPlayers).set({ leftAt: new Date() }).where(and(eq(roomPlayers.roomId, roomId), eq(roomPlayers.userId, userId)));
}

// ============ Questions ============

export async function getQuestionsByCategory(category: string, limit: number = 10) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(questions).where(eq(questions.category, category)).limit(limit);
}

export async function addQuestion(data: {
  category: string;
  question: string;
  options: string[];
  correctAnswer: string;
  difficulty: "easy" | "medium" | "hard";
  isAIGenerated: boolean;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(questions).values({
    ...data,
    options: JSON.stringify(data.options),
  });
}

export async function getQuestionById(questionId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(questions).where(eq(questions.id, questionId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

// ============ Answers ============

export async function recordAnswer(data: {
  roomId: number;
  userId: number;
  questionId: number;
  selectedAnswer: string;
  isCorrect: boolean;
  timeSpent: number;
  pointsEarned: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(answers).values(data);
}

export async function getPlayerAnswers(roomId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(answers).where(and(eq(answers.roomId, roomId), eq(answers.userId, userId)));
}

// ============ Game Results ============

export async function saveGameResult(data: {
  roomId: number;
  userId: number;
  finalScore: number;
  rank: number;
  totalCorrect: number;
  totalWrong: number;
  averageTime: string | number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(gameResults).values([{
    ...data,
    averageTime: typeof data.averageTime === 'number' ? data.averageTime.toString() : data.averageTime,
  }] as any)
}

export async function getRoomResults(roomId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(gameResults).where(eq(gameResults.roomId, roomId)).orderBy(gameResults.rank);
}

// ============ Leaderboard ============

export async function updateLeaderboard(userId: number, totalScore: number, totalWins: number, totalLosses: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const winRate = totalWins + totalLosses > 0 ? (totalWins / (totalWins + totalLosses)) * 100 : 0;

  return await db.insert(leaderboard).values({
    userId,
    rank: 0, // سيتم تحديثه لاحقاً
    totalScore,
    totalWins,
    winRate: winRate.toString() as any,
  }).onDuplicateKeyUpdate({
    set: {
      totalScore,
      totalWins,
      winRate: winRate.toString() as any,
    },
  });
}

export async function getLeaderboard(limit: number = 100) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(leaderboard).orderBy(desc(leaderboard.totalScore)).limit(limit);
}

export async function getUserLeaderboardPosition(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(leaderboard).where(eq(leaderboard.userId, userId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

// ============ Chat Messages ============

export async function addChatMessage(roomId: number, userId: number, message: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(chatMessages).values({ roomId, userId, message });
}

export async function getRoomChatMessages(roomId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(chatMessages).where(eq(chatMessages.roomId, roomId)).orderBy(desc(chatMessages.createdAt)).limit(limit);
}

// ============ Voice Sessions ============

export async function startVoiceSession(roomId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(voiceSessions).values({ roomId, userId, isActive: true });
}

export async function endVoiceSession(roomId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(voiceSessions).set({ isActive: false, leftAt: new Date() }).where(and(eq(voiceSessions.roomId, roomId), eq(voiceSessions.userId, userId)));
}

export async function getActiveVoiceSessions(roomId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(voiceSessions).where(and(eq(voiceSessions.roomId, roomId), eq(voiceSessions.isActive, true)));
}

// ============ Round Questions ============

export async function addRoundQuestion(roomId: number, questionId: number, roundNumber: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(roundQuestions).values({ roomId, questionId, roundNumber });
}

export async function getRoundQuestions(roomId: number, roundNumber: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(roundQuestions).where(and(eq(roundQuestions.roomId, roomId), eq(roundQuestions.roundNumber, roundNumber)));
}
