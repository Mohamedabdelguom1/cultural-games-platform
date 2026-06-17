import { eq, desc, and, isNull, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { nanoid } from "nanoid";
import {
  users,
  gameRooms,
  roomPlayers,
  questions,
  answers,
  chatMessages,
  gameResults,
  type InsertUser,
  type InsertAnswer,
} from "../drizzle/schema";
import type { GameCategory, GameMode } from "../shared/types";

// ==================== DB CONNECTION ====================

type DrizzleDb = ReturnType<typeof drizzle>;
let _db: DrizzleDb | null = null;

export async function getDb(): Promise<DrizzleDb | null> {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (err) {
      console.warn("[Database] Failed to connect:", err);
    }
  }
  return _db;
}

// ==================== USERS ====================

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return null;
  const [user] = await db.select().from(users).where(eq(users.openId, openId));
  return user ?? null;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [user] = await db.select().from(users).where(eq(users.id, id));
  return user ?? null;
}

export async function upsertUser(data: InsertUser) {
  const db = await getDb();
  if (!db) return null;

  const [existing] = await db.select().from(users).where(eq(users.openId, data.openId));

  if (existing) {
    await db
      .update(users)
      .set({ lastSignedIn: new Date(), name: data.name ?? existing.name, email: data.email ?? existing.email })
      .where(eq(users.id, existing.id));
    return existing;
  }

  const AVATARS = ["🦁", "🐯", "🦊", "🐺", "🦅", "🦉", "🐉", "🦋", "⚡", "🌙"];
  const avatar = AVATARS[Math.floor(Math.random() * AVATARS.length)];

  await db.insert(users).values({ ...data, avatar });
  const [user] = await db.select().from(users).where(eq(users.openId, data.openId));
  return user ?? null;
}

export async function getUserStats(userId: number) {
  const db = await getDb();
  if (!db) return null;
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  return user ?? null;
}

// ==================== ROOMS ====================

export async function createRoom(
  hostId: number,
  data: {
    name: string;
    mode: GameMode;
    category: GameCategory;
    maxPlayers: number;
    questionCount: number;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const code = nanoid(6).toUpperCase();
  await db.insert(gameRooms).values({ code, name: data.name, hostId, mode: data.mode, category: data.category, maxPlayers: data.maxPlayers, questionCount: data.questionCount });
  const [room] = await db.select().from(gameRooms).where(eq(gameRooms.code, code));
  return room!;
}

export async function getRoomByCode(code: string) {
  const db = await getDb();
  if (!db) return null;
  const [room] = await db.select().from(gameRooms).where(eq(gameRooms.code, code.toUpperCase()));
  return room ?? null;
}

export async function getRoomById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [room] = await db.select().from(gameRooms).where(eq(gameRooms.id, id));
  return room ?? null;
}

export async function getActiveRooms() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(gameRooms).where(eq(gameRooms.status, "waiting")).orderBy(desc(gameRooms.createdAt)).limit(20);
}

export async function updateRoomStatus(roomId: number, status: "waiting" | "starting" | "playing" | "finished") {
  const db = await getDb();
  if (!db) return;
  await db.update(gameRooms).set({ status, ...(status === "finished" ? { finishedAt: new Date() } : {}) }).where(eq(gameRooms.id, roomId));
}

export async function updateRoomRound(roomId: number, round: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(gameRooms).set({ currentRound: round }).where(eq(gameRooms.id, roomId));
}

// ==================== ROOM PLAYERS ====================

export async function joinRoom(roomId: number, userId: number, isHost = false) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const [existing] = await db.select().from(roomPlayers).where(and(eq(roomPlayers.roomId, roomId), eq(roomPlayers.userId, userId)));

  if (existing) {
    if (existing.leftAt) {
      await db.update(roomPlayers).set({ leftAt: null, score: 0, streak: 0, correctAnswers: 0, wrongAnswers: 0 }).where(eq(roomPlayers.id, existing.id));
    }
    return existing;
  }

  await db.insert(roomPlayers).values({ roomId, userId, isHost, isReady: isHost });
  const [player] = await db.select().from(roomPlayers).where(and(eq(roomPlayers.roomId, roomId), eq(roomPlayers.userId, userId)));
  return player!;
}

export async function leaveRoom(roomId: number, userId: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(roomPlayers).set({ leftAt: new Date() }).where(and(eq(roomPlayers.roomId, roomId), eq(roomPlayers.userId, userId)));
}

export async function setPlayerReady(roomId: number, userId: number, ready: boolean) {
  const db = await getDb();
  if (!db) return;
  await db.update(roomPlayers).set({ isReady: ready }).where(and(eq(roomPlayers.roomId, roomId), eq(roomPlayers.userId, userId)));
}

export async function getActivePlayers(roomId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(roomPlayers).where(and(eq(roomPlayers.roomId, roomId), isNull(roomPlayers.leftAt)));
}

export async function updatePlayerScore(roomId: number, userId: number, pointsEarned: number, isCorrect: boolean) {
  const db = await getDb();
  if (!db) return;

  const [player] = await db.select().from(roomPlayers).where(and(eq(roomPlayers.roomId, roomId), eq(roomPlayers.userId, userId)));
  if (!player) return;

  const newStreak = isCorrect ? player.streak + 1 : 0;
  await db.update(roomPlayers).set({
    score: player.score + pointsEarned,
    streak: newStreak,
    correctAnswers: isCorrect ? player.correctAnswers + 1 : player.correctAnswers,
    wrongAnswers: !isCorrect ? player.wrongAnswers + 1 : player.wrongAnswers,
  }).where(and(eq(roomPlayers.roomId, roomId), eq(roomPlayers.userId, userId)));
}

// ==================== QUESTIONS ====================

const SEED_QUESTIONS = [
  // الثقافة السودانية
  { category: "sudanese", text: "ما هي عاصمة السودان؟", options: ["الخرطوم", "أم درمان", "بورتسودان", "كسلا"], correctIndex: 0, difficulty: "easy" as const },
  { category: "sudanese", text: "ما هو النهر الذي يمر عبر السودان ويصب في البحر المتوسط؟", options: ["نهر النيل", "نهر الكونغو", "نهر الزمبيزي", "نهر النيجر"], correctIndex: 0, difficulty: "easy" as const },
  { category: "sudanese", text: "أين تقع أهرامات مروي السودانية؟", options: ["ولاية نهر النيل", "الخرطوم", "دارفور", "كردفان"], correctIndex: 0, difficulty: "medium" as const },
  { category: "sudanese", text: "ما هي اللغة الرسمية للسودان؟", options: ["العربية", "الإنجليزية", "الفرنسية", "السواحيلية"], correctIndex: 0, difficulty: "easy" as const },
  { category: "sudanese", text: "متى نالت السودان استقلالها؟", options: ["1956", "1960", "1948", "1962"], correctIndex: 0, difficulty: "medium" as const },
  { category: "sudanese", text: "ما هو النبات الشهير الذي ينتج الصمغ العربي في السودان؟", options: ["الهشاب", "القطن", "النخيل", "البرسيم"], correctIndex: 0, difficulty: "medium" as const },
  { category: "sudanese", text: "ما اسم المدينة عند التقاء النيل الأبيض والنيل الأزرق؟", options: ["الخرطوم", "أم درمان", "شندي", "عطبرة"], correctIndex: 0, difficulty: "medium" as const },
  { category: "sudanese", text: "ما هي أشهر رياضة شعبية في السودان؟", options: ["المصارعة النوبية", "كرة القدم", "كرة السلة", "التنس"], correctIndex: 0, difficulty: "easy" as const },
  { category: "sudanese", text: "ما هو الطبق الوطني الشهير في السودان؟", options: ["الفول السوداني", "الكسرة", "العصيدة", "الملاح"], correctIndex: 2, difficulty: "medium" as const },
  { category: "sudanese", text: "أي مدينة سودانية تُعرف بـ 'عروس البحر الأحمر'؟", options: ["بورتسودان", "سواكن", "هيا", "طوكر"], correctIndex: 1, difficulty: "hard" as const },

  // الثقافة الإسلامية
  { category: "islamic", text: "كم عدد أركان الإسلام؟", options: ["خمسة", "أربعة", "ستة", "سبعة"], correctIndex: 0, difficulty: "easy" as const },
  { category: "islamic", text: "في أي مدينة وُلد النبي محمد ﷺ؟", options: ["مكة المكرمة", "المدينة المنورة", "الطائف", "جدة"], correctIndex: 0, difficulty: "easy" as const },
  { category: "islamic", text: "ما هو أول ما نزل من القرآن الكريم؟", options: ["اقرأ باسم ربك", "الحمد لله رب العالمين", "بسم الله الرحمن الرحيم", "قل هو الله أحد"], correctIndex: 0, difficulty: "medium" as const },
  { category: "islamic", text: "كم سنة استغرق نزول القرآن الكريم؟", options: ["23 سنة", "20 سنة", "30 سنة", "15 سنة"], correctIndex: 0, difficulty: "medium" as const },
  { category: "islamic", text: "ما هي أطول سورة في القرآن الكريم؟", options: ["سورة البقرة", "سورة آل عمران", "سورة النساء", "سورة المائدة"], correctIndex: 0, difficulty: "easy" as const },

  // القرآن الكريم
  { category: "quran", text: "كم عدد سور القرآن الكريم؟", options: ["114 سورة", "110 سور", "120 سورة", "100 سورة"], correctIndex: 0, difficulty: "easy" as const },
  { category: "quran", text: "ما هي أقصر سورة في القرآن؟", options: ["سورة الكوثر", "سورة العصر", "سورة الإخلاص", "سورة الناس"], correctIndex: 0, difficulty: "easy" as const },
  { category: "quran", text: "كم عدد أجزاء القرآن الكريم؟", options: ["30 جزءاً", "25 جزءاً", "28 جزءاً", "32 جزءاً"], correctIndex: 0, difficulty: "easy" as const },
  { category: "quran", text: "ما هي السورة التي لا تبدأ بالبسملة؟", options: ["سورة التوبة", "سورة الفاتحة", "سورة البقرة", "سورة النمل"], correctIndex: 0, difficulty: "medium" as const },

  // التاريخ العربي
  { category: "history", text: "من هو أول خليفة في الإسلام؟", options: ["أبو بكر الصديق", "عمر بن الخطاب", "علي بن أبي طالب", "عثمان بن عفان"], correctIndex: 0, difficulty: "easy" as const },
  { category: "history", text: "في أي سنة فُتحت مكة المكرمة؟", options: ["8 هجرية", "6 هجرية", "10 هجرية", "5 هجرية"], correctIndex: 0, difficulty: "medium" as const },
  { category: "history", text: "أين كانت عاصمة الدولة الأموية؟", options: ["دمشق", "بغداد", "القاهرة", "قرطبة"], correctIndex: 0, difficulty: "easy" as const },
  { category: "history", text: "من أسس مدينة بغداد؟", options: ["المنصور", "هارون الرشيد", "المأمون", "المعتضد"], correctIndex: 0, difficulty: "medium" as const },

  // الجغرافيا
  { category: "geography", text: "ما هو أطول نهر في العالم؟", options: ["نهر النيل", "نهر الأمازون", "نهر المسيسيبي", "نهر اليانغتسي"], correctIndex: 0, difficulty: "easy" as const },
  { category: "geography", text: "ما هي أكبر قارة في العالم؟", options: ["آسيا", "أفريقيا", "أمريكا", "أوروبا"], correctIndex: 0, difficulty: "easy" as const },
  { category: "geography", text: "كم عدد الدول العربية؟", options: ["22 دولة", "20 دولة", "18 دولة", "25 دولة"], correctIndex: 0, difficulty: "medium" as const },
  { category: "geography", text: "ما هو أعمق بحيرة في العالم؟", options: ["بحيرة بايكال", "بحيرة تيتيكاكا", "بحيرة فيكتوريا", "بحيرة سوبيريور"], correctIndex: 0, difficulty: "medium" as const },

  // العلوم
  { category: "science", text: "ما هو عنصر الرمز H في الجدول الدوري؟", options: ["الهيدروجين", "الهيليوم", "الهافنيوم", "الهولميوم"], correctIndex: 0, difficulty: "easy" as const },
  { category: "science", text: "ما هي سرعة الضوء تقريباً؟", options: ["300,000 كم/ثانية", "150,000 كم/ثانية", "500,000 كم/ثانية", "1,000,000 كم/ثانية"], correctIndex: 0, difficulty: "medium" as const },
  { category: "science", text: "من اكتشف قانون الجاذبية؟", options: ["إسحاق نيوتن", "ألبرت أينشتاين", "غاليليو", "كيبلر"], correctIndex: 0, difficulty: "easy" as const },
  { category: "science", text: "كم عدد كروموسومات الإنسان الطبيعية؟", options: ["46", "23", "48", "44"], correctIndex: 0, difficulty: "medium" as const },

  // الفنون والأدب
  { category: "arts", text: "ما هو اللقب الشعري لأحمد بن الحسين؟", options: ["المتنبي", "أمير الشعراء", "شاعر العرب", "ملك القوافي"], correctIndex: 0, difficulty: "easy" as const },
  { category: "arts", text: "من ألّف كتاب المقدمة الشهير؟", options: ["ابن خلدون", "ابن بطوطة", "ابن رشد", "ابن سينا"], correctIndex: 0, difficulty: "medium" as const },
  { category: "arts", text: "ما هي رواية ألف ليلة وليلة؟", options: ["قصص شعبية عربية قديمة", "رواية كتبها شاعر واحد", "كتاب فلسفي", "قصائد شعرية"], correctIndex: 0, difficulty: "medium" as const },

  // ثقافة عامة
  { category: "general", text: "ما هو أكبر محيط في العالم؟", options: ["المحيط الهادئ", "المحيط الأطلسي", "المحيط الهندي", "المحيط المتجمد"], correctIndex: 0, difficulty: "easy" as const },
  { category: "general", text: "كم عدد دول العالم تقريباً؟", options: ["195 دولة", "190 دولة", "200 دولة", "180 دولة"], correctIndex: 0, difficulty: "medium" as const },
  { category: "general", text: "ما هي عاصمة الإمارات العربية المتحدة؟", options: ["أبوظبي", "دبي", "الشارقة", "عجمان"], correctIndex: 0, difficulty: "easy" as const },
] as const;

export async function seedQuestionsIfEmpty() {
  const db = await getDb();
  if (!db) return;
  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(questions);
  if (count > 0) return;
  await db.insert(questions).values(SEED_QUESTIONS.map(q => ({ ...q, options: [...q.options], isAiGenerated: false })));
  console.log("[DB] Seeded questions");
}

export async function getQuestionsByCategory(category: string, limit: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(questions).where(eq(questions.category, category)).orderBy(sql`RAND()`).limit(limit);
}

export async function getRandomQuestions(limit: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(questions).orderBy(sql`RAND()`).limit(limit);
}

// ==================== ANSWERS ====================

export async function recordAnswer(data: InsertAnswer) {
  const db = await getDb();
  if (!db) return;
  await db.insert(answers).values(data);
}

// ==================== RESULTS ====================

export async function saveGameResults(
  roomId: number,
  players: Array<{ userId: number; score: number; correctAnswers: number; wrongAnswers: number; rank: number }>
) {
  const db = await getDb();
  if (!db || players.length === 0) return;

  await db.insert(gameResults).values(
    players.map(p => ({
      roomId,
      userId: p.userId,
      finalScore: p.score,
      rank: p.rank,
      correctAnswers: p.correctAnswers,
      wrongAnswers: p.wrongAnswers,
    }))
  );

  for (const p of players) {
    await db.update(users).set({
      totalScore: sql`totalScore + ${p.score}`,
      totalGames: sql`totalGames + 1`,
      totalWins: p.rank === 1 ? sql`totalWins + 1` : sql`totalWins`,
    }).where(eq(users.id, p.userId));
  }
}

// ==================== LEADERBOARD ====================

export async function getLeaderboard(limit = 20) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).orderBy(desc(users.totalScore)).limit(limit);
}

// ==================== CHAT ====================

export async function saveMessage(roomId: number, userId: number, text: string) {
  const db = await getDb();
  if (!db) return;
  await db.insert(chatMessages).values({ roomId, userId, text });
}

export async function getChatHistory(roomId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(chatMessages).where(eq(chatMessages.roomId, roomId)).orderBy(chatMessages.createdAt).limit(50);
}
