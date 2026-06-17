import { useEffect, useRef, useState, useCallback } from "react";
import { useLocation, useParams } from "wouter";
import { io, Socket } from "socket.io-client";
import { useAuth } from "@/_core/hooks/useAuth";
import { SOCKET_EVENTS } from "@shared/const";
import type { RoomState, ChatMessagePayload, QuestionState } from "@shared/types";
import { toast } from "sonner";

type Phase = "lobby" | "starting" | "question" | "result" | "ended";

export default function GameRoom() {
  const { code } = useParams<{ code: string }>();
  const [, navigate] = useLocation();
  const { user, loading: authLoading } = useAuth({ redirectOnUnauthenticated: true });

  const socketRef = useRef<Socket | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [phase, setPhase] = useState<Phase>("lobby");
  const [currentQuestion, setCurrentQuestion] = useState<QuestionState | null>(null);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [answerResult, setAnswerResult] = useState<{
    isCorrect: boolean; pointsEarned: number; correctAnswer: string;
  } | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [finalScores, setFinalScores] = useState<any[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessagePayload[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [timeLeft, setTimeLeft] = useState(20);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  useEffect(() => {
    if (authLoading || !user) return;

    const socket = io("/", {
      auth: { userId: (user as any).id },
      transports: ["websocket"],
    });
    socketRef.current = socket;

    socket.emit(SOCKET_EVENTS.JOIN_ROOM, { roomCode: code });

    socket.on(SOCKET_EVENTS.ROOM_STATE, (state: RoomState) => {
      setRoom(state);
      if (state.status === "waiting") setPhase("lobby");
      if (state.status === "playing") setPhase("question");
      if (state.status === "finished") setPhase("ended");
    });

    socket.on(SOCKET_EVENTS.PLAYER_JOINED, () => {
      socket.emit(SOCKET_EVENTS.JOIN_ROOM, { roomCode: code });
    });

    socket.on(SOCKET_EVENTS.GAME_STARTING, ({ countdown: c }: { countdown: number }) => {
      setPhase("starting");
      setCountdown(c);
      const interval = setInterval(() => {
        setCountdown(prev => {
          if (prev === null || prev <= 1) { clearInterval(interval); return null; }
          return prev - 1;
        });
      }, 1000);
    });

    socket.on(SOCKET_EVENTS.GAME_STARTED, () => {
      setPhase("question");
    });

    socket.on(SOCKET_EVENTS.NEW_QUESTION, ({ question, deadline: dl }: { question: QuestionState; deadline: number }) => {
      setCurrentQuestion(question);
      setDeadline(dl);
      setSelectedIndex(null);
      setAnswerResult(null);
      setPhase("question");

      if (timerRef.current) clearInterval(timerRef.current);
      const end = dl;
      const update = () => {
        const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        setTimeLeft(left);
        if (left === 0 && timerRef.current) clearInterval(timerRef.current);
      };
      update();
      timerRef.current = setInterval(update, 200);
    });

    socket.on(SOCKET_EVENTS.ANSWER_RESULT, (result: any) => {
      setAnswerResult(result);
      if (timerRef.current) clearInterval(timerRef.current);
    });

    socket.on(SOCKET_EVENTS.ROUND_ENDED, ({ scores }: { scores: any[] }) => {
      setRoom(prev => prev ? { ...prev, players: prev.players.map(p => {
        const s = scores.find(sc => sc.userId === p.id);
        return s ? { ...p, score: s.score } : p;
      })} : prev);
    });

    socket.on(SOCKET_EVENTS.GAME_ENDED, ({ finalScores: fs }: { finalScores: any[] }) => {
      setFinalScores(fs);
      setPhase("ended");
      if (timerRef.current) clearInterval(timerRef.current);
    });

    socket.on(SOCKET_EVENTS.CHAT_MESSAGE, (msg: ChatMessagePayload) => {
      setChatMessages(prev => [...prev, msg]);
    });

    socket.on(SOCKET_EVENTS.ERROR, ({ message }: { message: string }) => {
      toast.error(message);
      navigate("/lobby");
    });

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      socket.disconnect();
    };
  }, [authLoading, user, code]);

  const handleReady = useCallback(() => {
    socketRef.current?.emit(SOCKET_EVENTS.PLAYER_READY);
  }, []);

  const handleAnswer = useCallback((index: number) => {
    if (selectedIndex !== null || !currentQuestion) return;
    setSelectedIndex(index);
    const timeMs = deadline ? Date.now() - (deadline - currentQuestion.timeLimit * 1000) : 0;
    socketRef.current?.emit(SOCKET_EVENTS.SUBMIT_ANSWER, {
      questionId: currentQuestion.id,
      selectedIndex: index,
      timeMs,
    });
  }, [selectedIndex, currentQuestion, deadline]);

  const handleSendChat = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    socketRef.current?.emit(SOCKET_EVENTS.SEND_CHAT, { text: chatInput.trim() });
    setChatInput("");
  }, [chatInput]);

  const myPlayer = room?.players.find(p => p.id === (user as any)?.id);
  const isHost = myPlayer?.isHost ?? false;
  const allReady = room?.players.every(p => p.isReady) && (room?.players.length ?? 0) >= 2;

  const timerPercent = currentQuestion ? (timeLeft / currentQuestion.timeLimit) * 100 : 100;
  const timerColor = timerPercent > 50 ? "var(--green-light)" : timerPercent > 25 ? "var(--gold)" : "#ef4444";

  if (authLoading || !room) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl animate-float mb-4">🕌</div>
          <div className="text-gold">جاري التحميل...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: "var(--border)", background: "var(--navy-mid)" }}>
        <button onClick={() => navigate("/lobby")} className="text-gold text-sm hover:opacity-80">
          ← خروج
        </button>
        <div className="flex items-center gap-3">
          <span className="text-cream-dark text-xs">الغرفة:</span>
          <span className="text-gold font-bold tracking-widest">{room.code}</span>
          <span className={`status-dot status-${room.status}`} />
        </div>
        <div className="text-cream-dark text-xs">
          {room.players.length}/{room.maxPlayers} لاعب
        </div>
      </div>

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Main Area */}
        <div className="flex-1 flex flex-col p-4">

          {/* LOBBY PHASE */}
          {phase === "lobby" && (
            <div className="flex-1 flex flex-col animate-fade-in-up">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-gold-light mb-1" style={{ fontFamily: "Amiri, serif" }}>
                  {room.name}
                </h2>
                <p className="text-cream-dark text-sm">في انتظار اللاعبين...</p>
              </div>

              {/* Players Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mb-6">
                {room.players.map(p => (
                  <div key={p.id} className={`card-islamic p-4 text-center transition-all ${p.isReady ? "glow-green" : ""}`} style={{ borderColor: p.isReady ? "var(--green-light)" : "var(--border)" }}>
                    <div className="text-4xl mb-2">{p.avatar}</div>
                    <div className="text-cream text-sm font-semibold truncate">{p.name}</div>
                    {p.isHost && <div className="badge-gold mt-1 text-xs">مضيف</div>}
                    {p.isReady && !p.isHost && <div className="badge-green mt-1 text-xs">جاهز ✓</div>}
                    {!p.isReady && !p.isHost && <div className="text-cream-dark text-xs mt-1">في الانتظار...</div>}
                  </div>
                ))}
                {Array.from({ length: Math.max(0, room.maxPlayers - room.players.length) }).map((_, i) => (
                  <div key={`empty-${i}`} className="card-islamic p-4 text-center opacity-30">
                    <div className="text-4xl mb-2">👤</div>
                    <div className="text-cream-dark text-xs">مكان فارغ</div>
                  </div>
                ))}
              </div>

              {/* Room Info */}
              <div className="card-islamic p-4 mb-4">
                <div className="grid grid-cols-3 gap-4 text-center text-sm">
                  <div>
                    <div className="text-gold font-bold">{room.questionCount}</div>
                    <div className="text-cream-dark text-xs">سؤال</div>
                  </div>
                  <div>
                    <div className="text-gold font-bold">{{ race: "سباق", rounds: "جولات", duel: "تحدي" }[room.mode]}</div>
                    <div className="text-cream-dark text-xs">وضع اللعب</div>
                  </div>
                  <div>
                    <div className="text-gold font-bold">{room.category}</div>
                    <div className="text-cream-dark text-xs">الفئة</div>
                  </div>
                </div>
              </div>

              {/* Ready Button */}
              {!myPlayer?.isReady && (
                <button onClick={handleReady} className="btn-green py-3 text-lg w-full">
                  أنا جاهز ✓
                </button>
              )}
              {myPlayer?.isReady && !allReady && (
                <div className="text-center py-3 text-green font-semibold animate-pulse">
                  جاهز! في انتظار بقية اللاعبين...
                </div>
              )}
              {allReady && (
                <div className="text-center py-3 text-green font-bold text-lg animate-pulse-gold">
                  🎮 الجميع جاهز! ستبدأ اللعبة الآن...
                </div>
              )}
            </div>
          )}

          {/* STARTING COUNTDOWN */}
          {phase === "starting" && (
            <div className="flex-1 flex items-center justify-center animate-fade-in-up">
              <div className="text-center">
                <div className="text-9xl font-black text-gold animate-pulse-gold mb-4"
                  style={{ fontFamily: "Amiri, serif" }}>
                  {countdown}
                </div>
                <p className="text-cream text-xl">استعد!</p>
              </div>
            </div>
          )}

          {/* QUESTION PHASE */}
          {phase === "question" && currentQuestion && (
            <div className="flex-1 flex flex-col animate-fade-in-up">
              {/* Timer + Round */}
              <div className="flex items-center justify-between mb-4">
                <div className="text-cream-dark text-sm">
                  سؤال {currentQuestion.roundNumber} / {room.questionCount}
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative w-12 h-12">
                    <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44">
                      <circle cx="22" cy="22" r="18" fill="none" stroke="var(--navy-mid)" strokeWidth="4" />
                      <circle cx="22" cy="22" r="18" fill="none"
                        stroke={timerColor}
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray="113"
                        strokeDashoffset={113 * (1 - timerPercent / 100)}
                        style={{ transition: "stroke-dashoffset 0.2s linear, stroke 0.5s ease" }}
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-xs font-bold" style={{ color: timerColor }}>
                      {timeLeft}
                    </span>
                  </div>
                </div>
              </div>

              {/* Question */}
              <div className="card-islamic p-6 mb-5 text-center">
                <p className="text-cream-light text-xl leading-relaxed font-semibold">
                  {currentQuestion.text}
                </p>
              </div>

              {/* Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                {currentQuestion.options.map((opt, i) => {
                  let cls = "answer-btn";
                  if (answerResult) {
                    if (opt === answerResult.correctAnswer) cls += " correct";
                    else if (i === selectedIndex && !answerResult.isCorrect) cls += " wrong";
                  } else if (i === selectedIndex) {
                    cls += " correct";
                  }
                  return (
                    <button
                      key={i}
                      className={`${cls} px-5 py-4 text-base`}
                      disabled={selectedIndex !== null}
                      onClick={() => handleAnswer(i)}
                    >
                      <span className="text-gold ml-2 font-bold">{["أ", "ب", "ج", "د"][i]})</span>
                      {" "}{opt}
                    </button>
                  );
                })}
              </div>

              {/* Answer Result Feedback */}
              {answerResult && (
                <div className={`p-4 rounded-lg text-center font-bold text-lg animate-fade-in-up ${answerResult.isCorrect ? "text-green-400" : "text-red-400"}`}
                  style={{ background: answerResult.isCorrect ? "rgba(26,107,60,0.2)" : "rgba(192,57,43,0.2)", border: `1px solid ${answerResult.isCorrect ? "var(--green-light)" : "var(--red-err)"}` }}>
                  {answerResult.isCorrect ? `✓ صح! +${answerResult.pointsEarned} نقطة` : `✗ خطأ! الجواب: ${answerResult.correctAnswer}`}
                </div>
              )}

              {/* Live Scores */}
              <div className="mt-4">
                <div className="text-cream-dark text-xs mb-2">النقاط الحالية:</div>
                <div className="flex flex-wrap gap-2">
                  {[...room.players]
                    .sort((a, b) => b.score - a.score)
                    .map((p, i) => (
                      <div key={p.id} className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs ${i === 0 ? "badge-gold" : "badge-green"}`}>
                        <span>{p.avatar}</span>
                        <span>{p.name}</span>
                        <span className="font-bold">{p.score}</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* GAME ENDED */}
          {phase === "ended" && (
            <div className="flex-1 flex flex-col items-center justify-center animate-fade-in-up">
              <div className="text-5xl mb-4 animate-float">🏆</div>
              <h2 className="text-3xl font-black text-gold-light mb-6" style={{ fontFamily: "Amiri, serif" }}>
                انتهت اللعبة!
              </h2>

              <div className="w-full max-w-md space-y-3 mb-8">
                {finalScores.map((p, i) => (
                  <div key={p.userId}
                    className={`card-islamic p-4 flex items-center gap-4 animate-fade-in-up ${i === 0 ? "glow-gold" : ""}`}
                    style={{ animationDelay: `${i * 0.1}s`, borderColor: i === 0 ? "var(--gold)" : "var(--border)" }}>
                    <div className={`text-2xl font-black rank-${Math.min(i + 1, 4)}`}>
                      {["🥇", "🥈", "🥉", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣"][i]}
                    </div>
                    <span className="text-3xl">{p.avatar}</span>
                    <div className="flex-1">
                      <div className="text-cream font-bold">{p.name}</div>
                      <div className="text-cream-dark text-xs">{p.correctAnswers} صح · {p.wrongAnswers} خطأ</div>
                    </div>
                    <div className="text-gold font-black text-xl">{p.score}</div>
                  </div>
                ))}
              </div>

              <div className="flex gap-3">
                <button onClick={() => navigate("/lobby")} className="btn-outline-gold px-6 py-3">
                  الغرف
                </button>
                <button onClick={() => navigate("/")} className="btn-gold px-6 py-3">
                  الرئيسية
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Chat Sidebar */}
        <div className="w-full md:w-72 border-t md:border-t-0 md:border-r flex flex-col"
          style={{ borderColor: "var(--border)", background: "var(--navy-mid)", minHeight: 280 }}>
          <div className="px-4 py-3 border-b text-sm font-semibold text-gold" style={{ borderColor: "var(--border)" }}>
            💬 الدردشة
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2" style={{ maxHeight: "calc(100vh - 240px)" }}>
            {chatMessages.length === 0 && (
              <div className="text-center text-cream-dark text-xs mt-8">لا توجد رسائل بعد</div>
            )}
            {chatMessages.map((msg, i) => {
              const isMe = msg.userId === (user as any)?.id;
              return (
                <div key={i} className={`flex items-start gap-2 ${isMe ? "flex-row-reverse" : ""}`}>
                  <span className="text-xl flex-shrink-0">{msg.avatar}</span>
                  <div>
                    {!isMe && <div className="text-cream-dark text-xs mb-1">{msg.playerName}</div>}
                    <div className={`chat-bubble ${isMe ? "own" : ""} text-sm text-cream-light`}>
                      {msg.text}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>
          <form onSubmit={handleSendChat} className="p-3 border-t" style={{ borderColor: "var(--border)" }}>
            <div className="flex gap-2">
              <input
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                placeholder="اكتب رسالة..."
                maxLength={200}
                className="flex-1 px-3 py-2 rounded-lg text-sm"
                style={{ border: "1px solid var(--border)", background: "var(--navy-light)" }}
              />
              <button type="submit" className="btn-gold px-3 py-2 text-sm">→</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
