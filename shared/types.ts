export type GameCategory =
  | "sudanese"
  | "islamic"
  | "quran"
  | "history"
  | "geography"
  | "science"
  | "arts"
  | "general";

export type GameMode = "race" | "rounds" | "duel";
export type GameStatus = "waiting" | "starting" | "playing" | "finished";
export type Difficulty = "easy" | "medium" | "hard";

export interface PlayerState {
  id: number;
  name: string;
  avatar: string;
  score: number;
  isReady: boolean;
  isHost: boolean;
  streak: number;
  correctAnswers: number;
  wrongAnswers: number;
}

export interface QuestionState {
  id: number;
  text: string;
  options: string[];
  category: GameCategory;
  difficulty: Difficulty;
  timeLimit: number;
  roundNumber: number;
}

export interface RoomState {
  id: number;
  code: string;
  name: string;
  mode: GameMode;
  category: GameCategory;
  status: GameStatus;
  maxPlayers: number;
  questionCount: number;
  currentRound: number;
  players: PlayerState[];
  currentQuestion: QuestionState | null;
  questionDeadline: number | null;
}

export interface ChatMessagePayload {
  userId: number;
  playerName: string;
  avatar: string;
  text: string;
  timestamp: number;
}

export interface AnswerResultPayload {
  userId: number;
  isCorrect: boolean;
  pointsEarned: number;
  correctAnswer: string;
  scores: { userId: number; score: number }[];
}

export interface GameEndedPayload {
  finalScores: Array<{
    userId: number;
    name: string;
    avatar: string;
    score: number;
    rank: number;
    correctAnswers: number;
    wrongAnswers: number;
  }>;
}
