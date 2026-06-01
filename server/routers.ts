import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { invokeLLM } from "./_core/llm";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ============ Game Rooms ============
  gameRooms: router({
    create: protectedProcedure
      .input(z.object({
        roomName: z.string().min(1).max(100),
        gameMode: z.enum(["race", "rounds", "challenge"]),
        maxPlayers: z.number().min(2).max(8),
        category: z.string(),
        questionCount: z.number().min(5).max(50),
      }))
      .mutation(async ({ input, ctx }) => {
        // توليد رمز الغرفة العشوائي
        const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        
        const result = await db.createGameRoom({
          roomCode,
          roomName: input.roomName,
          creatorId: ctx.user.id,
          gameMode: input.gameMode,
          maxPlayers: input.maxPlayers,
          category: input.category,
          questionCount: input.questionCount,
        });

        const room = await db.getRoomByCode(roomCode);
        if (!room) throw new Error("فشل في إنشاء الغرفة");

        // إضافة منشئ الغرفة كلاعب
        await db.addPlayerToRoom(room.id, ctx.user.id);

        return {
          id: room.id,
          roomCode,
          roomName: input.roomName,
          gameMode: input.gameMode,
          maxPlayers: input.maxPlayers,
          category: input.category,
        };
      }),

    joinByCode: protectedProcedure
      .input(z.object({
        roomCode: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        const room = await db.getRoomByCode(input.roomCode);
        if (!room) throw new Error("الغرفة غير موجودة");
        if (room.status !== "waiting") throw new Error("الغرفة غير متاحة للانضمام");
        if (room.currentPlayers >= room.maxPlayers) throw new Error("الغرفة ممتلئة");

        // التحقق من أن اللاعب لم ينضم بالفعل
        const players = await db.getRoomPlayers(room.id);
        if (players.some(p => p.userId === ctx.user.id)) {
          throw new Error("أنت بالفعل في هذه الغرفة");
        }

        await db.addPlayerToRoom(room.id, ctx.user.id);
        await db.updateRoomPlayerCount(room.id, room.currentPlayers + 1);

        return {
          id: room.id,
          roomCode: room.roomCode,
          roomName: room.roomName,
          gameMode: room.gameMode,
          currentPlayers: room.currentPlayers + 1,
          maxPlayers: room.maxPlayers,
        };
      }),

    getRoom: protectedProcedure
      .input(z.object({
        roomId: z.number(),
      }))
      .query(async ({ input }) => {
        const room = await db.getRoomById(input.roomId);
        if (!room) throw new Error("الغرفة غير موجودة");

        const players = await db.getRoomPlayers(room.id);
        const playerDetails = await Promise.all(
          players.map(async (p) => {
            const user = await db.getUserByOpenId(p.userId.toString());
            return {
              id: p.id,
              userId: p.userId,
              userName: user?.name || "لاعب",
              score: p.score,
              correctAnswers: p.correctAnswers,
              wrongAnswers: p.wrongAnswers,
              joinedAt: p.joinedAt,
            };
          })
        );

        return {
          id: room.id,
          roomCode: room.roomCode,
          roomName: room.roomName,
          gameMode: room.gameMode,
          status: room.status,
          category: room.category,
          currentPlayers: room.currentPlayers,
          maxPlayers: room.maxPlayers,
          questionCount: room.questionCount,
          players: playerDetails,
        };
      }),

    startGame: protectedProcedure
      .input(z.object({
        roomId: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        const room = await db.getRoomById(input.roomId);
        if (!room) throw new Error("الغرفة غير موجودة");
        if (room.creatorId !== ctx.user.id) throw new Error("فقط منشئ الغرفة يمكنه بدء اللعبة");

        await db.updateRoomStatus(input.roomId, "playing");

        return { success: true };
      }),

    endGame: protectedProcedure
      .input(z.object({
        roomId: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        const room = await db.getRoomById(input.roomId);
        if (!room) throw new Error("الغرفة غير موجودة");
        if (room.creatorId !== ctx.user.id) throw new Error("فقط منشئ الغرفة يمكنه إنهاء اللعبة");

        await db.updateRoomStatus(input.roomId, "finished");

        return { success: true };
      }),
  }),

  // ============ Questions ============
  questions: router({
    getByCategory: publicProcedure
      .input(z.object({
        category: z.string(),
        limit: z.number().default(10),
      }))
      .query(async ({ input }) => {
        const questions = await db.getQuestionsByCategory(input.category, input.limit);
        return questions.map(q => ({
          id: q.id,
          question: q.question,
          options: typeof q.options === 'string' ? JSON.parse(q.options) : q.options,
          difficulty: q.difficulty,
        }));
      }),

    generateAI: protectedProcedure
      .input(z.object({
        category: z.string(),
        difficulty: z.enum(["easy", "medium", "hard"]),
        count: z.number().min(1).max(10),
      }))
      .mutation(async ({ input }) => {
        const prompt = `
أنت معلم متخصص في الثقافة والمعرفة العامة. قم بإنشاء ${input.count} أسئلة ثقافية في فئة "${input.category}" بمستوى صعوبة "${input.difficulty}".

يجب أن يكون كل سؤال بصيغة JSON مع المفاتيح التالية:
- question: السؤال بالعربية
- options: مصفوفة من 4 خيارات بالعربية
- correctAnswer: الخيار الصحيح

أرجع النتيجة كمصفوفة JSON فقط، بدون نص إضافي.

الفئات المتاحة: إسلاميات، علوم، فن، ثقافة عامة، تاريخ، جغرافيا
`;

        try {
          const response = await invokeLLM({
            messages: [
              {
                role: "system",
                content: "أنت مساعد يولد أسئلة ثقافية بصيغة JSON صحيحة.",
              },
              {
                role: "user",
                content: prompt,
              },
            ],
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "questions_array",
                strict: true,
                schema: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      question: { type: "string" },
                      options: {
                        type: "array",
                        items: { type: "string" },
                        minItems: 4,
                        maxItems: 4,
                      },
                      correctAnswer: { type: "string" },
                    },
                    required: ["question", "options", "correctAnswer"],
                    additionalProperties: false,
                  },
                  minItems: 1,
                },
              },
            },
          });

          const content = response.choices[0]?.message.content;
          if (!content) throw new Error("لم يتم الحصول على إجابة من الذكاء الاصطناعي");

          const contentStr = typeof content === 'string' ? content : JSON.stringify(content);
          const generatedQuestions = JSON.parse(contentStr);

          // حفظ الأسئلة في قاعدة البيانات
          const savedQuestions = [];
          for (const q of generatedQuestions) {
            await db.addQuestion({
              category: input.category,
              question: q.question,
              options: q.options,
              correctAnswer: q.correctAnswer,
              difficulty: input.difficulty,
              isAIGenerated: true,
            });
            savedQuestions.push({
              question: q.question,
              options: q.options,
              correctAnswer: q.correctAnswer,
            });
          }

          return {
            success: true,
            count: savedQuestions.length,
            questions: savedQuestions,
          };
        } catch (error) {
          console.error("خطأ في توليد الأسئلة:", error);
          throw new Error("فشل في توليد الأسئلة");
        }
      }),
  }),

  // ============ Answers ============
  answers: router({
    submitAnswer: protectedProcedure
      .input(z.object({
        roomId: z.number(),
        questionId: z.number(),
        selectedAnswer: z.string(),
        timeSpent: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        const question = await db.getQuestionById(input.questionId);
        if (!question) throw new Error("السؤال غير موجود");

        const isCorrect = question.correctAnswer === input.selectedAnswer;
        const pointsEarned = isCorrect ? Math.max(0, 100 - input.timeSpent * 2) : 0;

        await db.recordAnswer({
          roomId: input.roomId,
          userId: ctx.user.id,
          questionId: input.questionId,
          selectedAnswer: input.selectedAnswer,
          isCorrect,
          timeSpent: input.timeSpent,
          pointsEarned,
        });

        return {
          isCorrect,
          pointsEarned,
          correctAnswer: question.correctAnswer,
        };
      }),
  }),

  // ============ Leaderboard ============
  leaderboard: router({
    getGlobal: publicProcedure
      .input(z.object({
        limit: z.number().default(100),
      }))
      .query(async ({ input }) => {
        const leaderboardData = await db.getLeaderboard(input.limit);
        return leaderboardData;
      }),

    getUserPosition: publicProcedure
      .input(z.object({
        userId: z.number(),
      }))
      .query(async ({ input }) => {
        const position = await db.getUserLeaderboardPosition(input.userId);
        return position;
      }),
  }),

  // ============ Chat ============
  chat: router({
    sendMessage: protectedProcedure
      .input(z.object({
        roomId: z.number(),
        message: z.string().min(1).max(500),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.addChatMessage(input.roomId, ctx.user.id, input.message);
        return { success: true };
      }),

    getMessages: publicProcedure
      .input(z.object({
        roomId: z.number(),
        limit: z.number().default(50),
      }))
      .query(async ({ input }) => {
        const messages = await db.getRoomChatMessages(input.roomId, input.limit);
        return messages.reverse();
      }),
  }),

  // ============ User Profile ============
  profile: router({
    getStats: protectedProcedure.query(async ({ ctx }) => {
      const user = await db.getUserByOpenId(ctx.user.openId);
      if (!user) throw new Error("المستخدم غير موجود");

      const leaderboardPosition = await db.getUserLeaderboardPosition(user.id);

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        totalWins: user.totalWins,
        totalLosses: user.totalLosses,
        totalScore: user.totalScore,
        winRate: user.totalWins + user.totalLosses > 0 
          ? ((user.totalWins / (user.totalWins + user.totalLosses)) * 100).toFixed(2)
          : "0",
        leaderboardRank: leaderboardPosition?.rank || 0,
      };
    }),
  }),
});

export type AppRouter = typeof appRouter;
