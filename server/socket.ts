import { Server as HttpServer } from "http";
import { Server as SocketServer, Socket } from "socket.io";
import { eq, and, isNull } from "drizzle-orm";
import { SOCKET_EVENTS, POINTS_CONFIG } from "../shared/const";
import type { RoomState, PlayerState, QuestionState } from "../shared/types";
import {
  getRoomById,
  getActivePlayers,
  getUserById,
  joinRoom,
  leaveRoom,
  updatePlayerScore,
  updateRoomStatus,
  updateRoomRound,
  getQuestionsByCategory,
  getRandomQuestions,
  recordAnswer,
  saveGameResults,
  saveMessage,
  getDb,
} from "./db";
import { gameRooms, roomPlayers, questions as questionsTable } from "../drizzle/schema";

// In-memory game state
const roomTimers = new Map<number, ReturnType<typeof setTimeout>>();
const roomQuestions = new Map<number, QuestionState[]>();
const roomAnswered = new Map<number, Set<number>>();

let io: SocketServer;

export function setupSocketIO(server: HttpServer) {
  io = new SocketServer(server, {
    cors: { origin: "*", credentials: true },
    path: "/socket.io",
  });

  io.on("connection", (socket: Socket) => {
    const userId = Number(socket.handshake.auth.userId);
    if (!userId || isNaN(userId)) {
      socket.disconnect();
      return;
    }

    socket.on(SOCKET_EVENTS.JOIN_ROOM, async ({ roomCode }: { roomCode: string }) => {
      try {
        const db = await getDb();
        if (!db) { socket.emit(SOCKET_EVENTS.ERROR, { message: "خطأ في الاتصال" }); return; }

        const [roomRow] = await db.select().from(gameRooms).where(eq(gameRooms.code, roomCode.toUpperCase()));

        if (!roomRow) { socket.emit(SOCKET_EVENTS.ERROR, { message: "الغرفة غير موجودة" }); return; }
        if (roomRow.status === "finished") { socket.emit(SOCKET_EVENTS.ERROR, { message: "انتهت هذه الجلسة" }); return; }

        const activePlayers = await getActivePlayers(roomRow.id);
        if (roomRow.status === "waiting" && activePlayers.length >= roomRow.maxPlayers) {
          socket.emit(SOCKET_EVENTS.ERROR, { message: "الغرفة ممتلئة" });
          return;
        }

        const isHost = roomRow.hostId === userId;
        await joinRoom(roomRow.id, userId, isHost);

        socket.join(`room:${roomRow.id}`);
        (socket as any).roomId = roomRow.id;

        const state = await buildRoomState(roomRow.id);
        socket.emit(SOCKET_EVENTS.ROOM_STATE, state);
        socket.to(`room:${roomRow.id}`).emit(SOCKET_EVENTS.PLAYER_JOINED, {
          player: state.players.find(p => p.id === userId),
        });
      } catch (err) {
        console.error("[socket] join-room:", err);
        socket.emit(SOCKET_EVENTS.ERROR, { message: "حدث خطأ" });
      }
    });

    socket.on(SOCKET_EVENTS.PLAYER_READY, async () => {
      const roomId = (socket as any).roomId as number;
      if (!roomId) return;

      const db = await getDb();
      if (!db) return;

      await db.update(roomPlayers)
        .set({ isReady: true })
        .where(and(eq(roomPlayers.roomId, roomId), eq(roomPlayers.userId, userId)));

      const state = await buildRoomState(roomId);
      io.to(`room:${roomId}`).emit(SOCKET_EVENTS.ROOM_STATE, state);

      const allReady = state.players.every(p => p.isReady);
      if (allReady && state.players.length >= 2) {
        await startGame(roomId);
      }
    });

    socket.on(SOCKET_EVENTS.SUBMIT_ANSWER, async ({ questionId, selectedIndex, timeMs }: {
      questionId: number; selectedIndex: number; timeMs: number;
    }) => {
      const roomId = (socket as any).roomId as number;
      if (!roomId) return;

      const answered = roomAnswered.get(roomId) ?? new Set<number>();
      if (answered.has(userId)) return;
      answered.add(userId);
      roomAnswered.set(roomId, answered);

      const db = await getDb();
      if (!db) return;

      const [q] = await db.select().from(questionsTable).where(eq(questionsTable.id, questionId));
      if (!q) return;

      const isCorrect = q.correctIndex === selectedIndex;
      let points = 0;
      if (isCorrect) {
        if (timeMs < 5000) points = POINTS_CONFIG.correctFast;
        else if (timeMs < 12000) points = POINTS_CONFIG.correctMedium;
        else points = POINTS_CONFIG.correctSlow;
      } else {
        points = POINTS_CONFIG.wrongAnswer;
      }

      await updatePlayerScore(roomId, userId, points, isCorrect);
      await recordAnswer({ roomId, questionId, userId, selectedIndex, isCorrect, timeMs, pointsEarned: points });

      const players = await getActivePlayers(roomId);
      const opts = (q.options as string[]);

      socket.emit(SOCKET_EVENTS.ANSWER_RESULT, {
        isCorrect,
        pointsEarned: points,
        correctAnswer: opts[q.correctIndex],
        scores: players.map(p => ({ userId: p.userId, score: p.score + (p.userId === userId ? points : 0) })),
      });

      if (answered.size >= players.length) {
        const t = roomTimers.get(roomId);
        if (t) clearTimeout(t);
        setTimeout(() => advanceRound(roomId), 2000);
      }
    });

    socket.on(SOCKET_EVENTS.SEND_CHAT, async ({ text }: { text: string }) => {
      const roomId = (socket as any).roomId as number;
      if (!roomId || !text?.trim()) return;

      await saveMessage(roomId, userId, text.trim());
      const user = await getUserById(userId);

      io.to(`room:${roomId}`).emit(SOCKET_EVENTS.CHAT_MESSAGE, {
        userId,
        playerName: user?.name ?? "لاعب",
        avatar: user?.avatar ?? "🦁",
        text: text.trim(),
        timestamp: Date.now(),
      });
    });

    socket.on("disconnect", async () => {
      const roomId = (socket as any).roomId as number;
      if (!roomId) return;

      await leaveRoom(roomId, userId);
      const user = await getUserById(userId);

      io.to(`room:${roomId}`).emit(SOCKET_EVENTS.PLAYER_LEFT, {
        userId,
        playerName: user?.name ?? "لاعب",
      });

      const state = await buildRoomState(roomId);
      io.to(`room:${roomId}`).emit(SOCKET_EVENTS.ROOM_STATE, state);
    });
  });
}

async function buildRoomState(roomId: number): Promise<RoomState> {
  const room = await getRoomById(roomId);
  if (!room) throw new Error("Room not found");

  const activePlayers = await getActivePlayers(roomId);
  const playerDetails: PlayerState[] = await Promise.all(
    activePlayers.map(async p => {
      const user = await getUserById(p.userId);
      return {
        id: p.userId,
        name: user?.name ?? "لاعب",
        avatar: user?.avatar ?? "🦁",
        score: p.score,
        isReady: p.isReady,
        isHost: p.isHost,
        streak: p.streak,
        correctAnswers: p.correctAnswers,
        wrongAnswers: p.wrongAnswers,
      };
    })
  );

  const qs = roomQuestions.get(roomId) ?? [];
  const currentQ = qs[room.currentRound - 1] ?? null;

  return {
    id: room.id,
    code: room.code,
    name: room.name,
    mode: room.mode as any,
    category: room.category as any,
    status: room.status as any,
    maxPlayers: room.maxPlayers,
    questionCount: room.questionCount,
    currentRound: room.currentRound,
    players: playerDetails,
    currentQuestion: currentQ,
    questionDeadline: null,
  };
}

async function startGame(roomId: number) {
  const room = await getRoomById(roomId);
  if (!room) return;

  await updateRoomStatus(roomId, "starting");
  io.to(`room:${roomId}`).emit(SOCKET_EVENTS.GAME_STARTING, { countdown: 3 });

  const qs = room.category === "general"
    ? await getRandomQuestions(room.questionCount)
    : await getQuestionsByCategory(room.category, room.questionCount);

  const questionStates: QuestionState[] = qs.map((q, i) => ({
    id: q.id,
    text: q.text,
    options: q.options as string[],
    category: q.category as any,
    difficulty: q.difficulty as any,
    timeLimit: 20,
    roundNumber: i + 1,
  }));

  roomQuestions.set(roomId, questionStates);

  setTimeout(async () => {
    await updateRoomStatus(roomId, "playing");
    io.to(`room:${roomId}`).emit(SOCKET_EVENTS.GAME_STARTED, {});
    await sendNextQuestion(roomId);
  }, 3000);
}

async function sendNextQuestion(roomId: number) {
  const room = await getRoomById(roomId);
  if (!room || room.status !== "playing") return;

  const qs = roomQuestions.get(roomId) ?? [];
  const nextRound = room.currentRound + 1;

  if (nextRound > qs.length) {
    await endGame(roomId);
    return;
  }

  await updateRoomRound(roomId, nextRound);
  roomAnswered.set(roomId, new Set());

  const q = qs[nextRound - 1]!;
  const deadline = Date.now() + q.timeLimit * 1000;

  io.to(`room:${roomId}`).emit(SOCKET_EVENTS.NEW_QUESTION, { question: q, deadline });

  const timer = setTimeout(() => advanceRound(roomId), q.timeLimit * 1000);
  roomTimers.set(roomId, timer);
}

async function advanceRound(roomId: number) {
  const room = await getRoomById(roomId);
  if (!room || room.status !== "playing") return;

  const qs = roomQuestions.get(roomId) ?? [];
  const q = qs[room.currentRound - 1];
  const players = await getActivePlayers(roomId);

  io.to(`room:${roomId}`).emit(SOCKET_EVENTS.ROUND_ENDED, {
    correctAnswer: q ? (q.options as string[])[0] : "",
    scores: players.map(p => ({ userId: p.userId, score: p.score })),
    round: room.currentRound,
    total: room.questionCount,
  });

  setTimeout(() => sendNextQuestion(roomId), 3000);
}

async function endGame(roomId: number) {
  await updateRoomStatus(roomId, "finished");

  const players = await getActivePlayers(roomId);
  const ranked = [...players].sort((a, b) => b.score - a.score);

  const finalScores = await Promise.all(
    ranked.map(async (p, i) => {
      const user = await getUserById(p.userId);
      return {
        userId: p.userId,
        name: user?.name ?? "لاعب",
        avatar: user?.avatar ?? "🦁",
        score: p.score,
        rank: i + 1,
        correctAnswers: p.correctAnswers,
        wrongAnswers: p.wrongAnswers,
      };
    })
  );

  await saveGameResults(
    roomId,
    finalScores.map(p => ({
      userId: p.userId,
      score: p.score,
      correctAnswers: p.correctAnswers,
      wrongAnswers: p.wrongAnswers,
      rank: p.rank,
    }))
  );

  io.to(`room:${roomId}`).emit(SOCKET_EVENTS.GAME_ENDED, { finalScores });

  roomQuestions.delete(roomId);
  roomAnswered.delete(roomId);
  roomTimers.delete(roomId);
}
