import { z } from "zod";
import { router, publicProcedure, protectedProcedure } from "./_core/trpc";
import { systemRouter } from "./_core/systemRouter";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import {
  getUserStats,
  createRoom,
  getRoomByCode,
  getActiveRooms,
  getLeaderboard,
  getChatHistory,
} from "./db";

const authRouter = router({
  me: publicProcedure.query(opts => opts.ctx.user),
  logout: publicProcedure.mutation(({ ctx }) => {
    const cookieOptions = getSessionCookieOptions(ctx.req);
    ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
    return { success: true } as const;
  }),
});

const gameRouter = router({
  createRoom: protectedProcedure
    .input(
      z.object({
        name: z.string().min(3).max(50),
        mode: z.enum(["race", "rounds", "duel"]),
        category: z.enum(["sudanese", "islamic", "quran", "history", "geography", "science", "arts", "general"]),
        maxPlayers: z.number().int().min(2).max(8),
        questionCount: z.number().int().min(5).max(20),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return createRoom(ctx.user.id, input);
    }),

  getRoomByCode: publicProcedure
    .input(z.object({ code: z.string().length(6) }))
    .query(async ({ input }) => {
      return getRoomByCode(input.code);
    }),

  getActiveRooms: publicProcedure.query(async () => {
    return getActiveRooms();
  }),
});

const profileRouter = router({
  getMyProfile: protectedProcedure.query(async ({ ctx }) => {
    return getUserStats(ctx.user.id);
  }),

  getProfile: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(async ({ input }) => {
      return getUserStats(input.userId);
    }),
});

const leaderboardRouter = router({
  getLeaderboard: publicProcedure
    .input(z.object({ limit: z.number().int().min(5).max(100).default(20) }))
    .query(async ({ input }) => {
      return getLeaderboard(input.limit);
    }),
});

const chatRouter = router({
  getChatHistory: protectedProcedure
    .input(z.object({ roomId: z.number() }))
    .query(async ({ input }) => {
      return getChatHistory(input.roomId);
    }),
});

export const appRouter = router({
  system: systemRouter,
  auth: authRouter,
  game: gameRouter,
  profile: profileRouter,
  leaderboard: leaderboardRouter,
  chat: chatRouter,
});

export type AppRouter = typeof appRouter;
