export const UNAUTHED_ERR_MSG = "UNAUTHORIZED";
export const NOT_ADMIN_ERR_MSG = "FORBIDDEN";
export const COOKIE_NAME = "session";
export const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
export const AXIOS_TIMEOUT_MS = 30_000;

export const GAME_CATEGORIES = [
  { id: "sudanese", label: "الثقافة السودانية", icon: "🇸🇩", color: "#c8a956" },
  { id: "islamic", label: "الثقافة الإسلامية", icon: "☪️", color: "#1a6b3c" },
  { id: "quran", label: "القرآن الكريم", icon: "📖", color: "#7c3aed" },
  { id: "history", label: "التاريخ العربي", icon: "🏛️", color: "#b45309" },
  { id: "geography", label: "الجغرافيا", icon: "🌍", color: "#0891b2" },
  { id: "science", label: "العلوم", icon: "🔬", color: "#059669" },
  { id: "arts", label: "الفنون والأدب", icon: "🎨", color: "#db2777" },
  { id: "general", label: "ثقافة عامة", icon: "💡", color: "#d97706" },
] as const;

export const GAME_MODES = [
  { id: "race", label: "سباق الإجابات", description: "أول من يجيب صح يكسب نقاط", icon: "⚡" },
  { id: "rounds", label: "الجولات", description: "عدة جولات والأعلى نقاطاً يفوز", icon: "🔄" },
  { id: "duel", label: "التحدي المباشر", description: "تحدي مباشر بين لاعبين", icon: "⚔️" },
] as const;

export const POINTS_CONFIG = {
  correctFast: 100,   // أسرع إجابة
  correctMedium: 70,
  correctSlow: 40,
  wrongAnswer: -10,
  streak3: 50,        // 3 إجابات متتالية صح
  streak5: 100,
} as const;

export const SOCKET_EVENTS = {
  JOIN_ROOM: "join-room",
  LEAVE_ROOM: "leave-room",
  ROOM_STATE: "room-state",
  PLAYER_JOINED: "player-joined",
  PLAYER_LEFT: "player-left",
  PLAYER_READY: "player-ready",
  GAME_STARTING: "game-starting",
  GAME_STARTED: "game-started",
  NEW_QUESTION: "new-question",
  SUBMIT_ANSWER: "submit-answer",
  ANSWER_RESULT: "answer-result",
  ROUND_ENDED: "round-ended",
  GAME_ENDED: "game-ended",
  CHAT_MESSAGE: "chat-message",
  SEND_CHAT: "send-chat",
  ERROR: "error",
} as const;
