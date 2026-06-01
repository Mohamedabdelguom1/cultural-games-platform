import { useState, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { ArrowRight, Users, Volume2, VolumeX, MessageSquare } from "lucide-react";

interface GameQuestion {
  id: number;
  question: string;
  options: string[];
  difficulty: string;
}

interface RoomPlayer {
  id: number;
  userId: number;
  userName: string;
  score: number;
  correctAnswers: number;
  wrongAnswers: number;
}

export default function GameRoom({ params }: { params: { roomId: string } }) {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const roomId = parseInt(params.roomId);

  // حالة اللعبة
  const [gameState, setGameState] = useState<"waiting" | "playing" | "finished">("waiting");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [questions, setQuestions] = useState<GameQuestion[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [isMuted, setIsMuted] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [players, setPlayers] = useState<RoomPlayer[]>([]);

  // جلب بيانات الغرفة
  const roomQuery = trpc.gameRooms.getRoom.useQuery({ roomId });

  // جلب الأسئلة
  useEffect(() => {
    if (roomQuery.data?.category) {
      const fetchQuestions = async () => {
        try {
          const result = await trpc.questions.getByCategory.useQuery({
            category: roomQuery.data!.category,
            limit: roomQuery.data!.questionCount,
          });
          setQuestions(result as any);
        } catch (error) {
          toast.error("فشل في تحميل الأسئلة");
        }
      };
      fetchQuestions();
    }
  }, [roomQuery.data?.category]);

  // تحديث لاعبي الغرفة
  useEffect(() => {
    if (roomQuery.data?.players) {
      setPlayers(roomQuery.data.players);
    }
  }, [roomQuery.data?.players]);

  // مؤقت الإجابة
  useEffect(() => {
    if (gameState !== "playing" || showResult) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleTimeUp();
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState, showResult]);

  const handleTimeUp = () => {
    if (!selectedAnswer) {
      setShowResult(true);
      setSelectedAnswer("timeout");
    }
  };

  const handleAnswerSelect = (answer: string) => {
    if (selectedAnswer || showResult) return;
    setSelectedAnswer(answer);
    setShowResult(true);
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setSelectedAnswer(null);
      setShowResult(false);
      setTimeLeft(30);
    } else {
      setGameState("finished");
    }
  };

  const handleStartGame = async () => {
    try {
      const startGameMutation = trpc.gameRooms.startGame.useMutation();
      await startGameMutation.mutateAsync({ roomId });
      setGameState("playing");
      setTimeLeft(30);
    } catch (error) {
      toast.error("فشل في بدء اللعبة");
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="card-cosmic p-8 text-center max-w-md">
          <p className="text-xl text-slate-300 mb-4">يجب تسجيل الدخول أولاً</p>
          <Button className="btn-cosmic" onClick={() => navigate("/")}>
            العودة للرئيسية
          </Button>
        </Card>
      </div>
    );
  }

  if (roomQuery.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin mb-4">
            <Users className="w-12 h-12 text-cyan-400" />
          </div>
          <p className="text-xl text-cyan-400">جاري تحميل الغرفة...</p>
        </div>
      </div>
    );
  }

  if (!roomQuery.data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="card-cosmic p-8 text-center max-w-md">
          <p className="text-xl text-slate-300 mb-4">الغرفة غير موجودة</p>
          <Button className="btn-cosmic" onClick={() => navigate("/")}>
            العودة للرئيسية
          </Button>
        </Card>
      </div>
    );
  }

  const room = roomQuery.data;
  const currentQuestion = questions[currentQuestionIndex];
  const isCreator = user?.id === (room as any).creatorId || false;

  return (
    <div className="min-h-screen relative z-10">
      {/* الشريط العلوي */}
      <header className="border-b border-cyan-400/30 backdrop-blur-sm sticky top-0 z-40">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/")}
              className="text-cyan-400 hover:bg-cyan-400/10"
            >
              <ArrowRight className="w-6 h-6" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold title-cosmic">{room.roomName}</h1>
              <p className="text-sm text-slate-400">الرمز: {room.roomCode}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-cyan-400">{room.currentPlayers}</div>
              <div className="text-xs text-slate-400">من {room.maxPlayers}</div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMuted(!isMuted)}
              className="text-cyan-400 hover:bg-cyan-400/10"
            >
              {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
            </Button>
          </div>
        </div>
      </header>

      <div className="container py-8">
        <div className="grid lg:grid-cols-4 gap-8">
          {/* المنطقة الرئيسية */}
          <div className="lg:col-span-3">
            {gameState === "waiting" && (
              <Card className="card-cosmic p-12 text-center space-y-8">
                <h2 className="text-4xl font-bold title-cosmic">في انتظار بدء اللعبة</h2>
                <p className="text-xl text-slate-300">
                  {isCreator
                    ? "انقر على الزر أدناه لبدء اللعبة"
                    : "في انتظار منشئ الغرفة لبدء اللعبة"}
                </p>
                {isCreator && (
                  <Button
                    className="btn-cosmic text-lg py-6 px-12"
                    onClick={handleStartGame}
                  >
                    ابدأ اللعبة
                  </Button>
                )}
              </Card>
            )}

            {gameState === "playing" && currentQuestion && (
              <div className="space-y-8">
                {/* شريط التقدم */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-400">
                      السؤال {currentQuestionIndex + 1} من {questions.length}
                    </span>
                    <span className={`text-sm font-bold ${
                      timeLeft <= 10 ? "text-red-400" : "text-cyan-400"
                    }`}>
                      {timeLeft} ثانية
                    </span>
                  </div>
                  <div className="progress-cosmic">
                    <div
                      className="progress-cosmic-fill"
                      style={{
                        width: `${((currentQuestionIndex + 1) / questions.length) * 100}%`,
                      }}
                    ></div>
                  </div>
                </div>

                {/* السؤال */}
                <Card className="card-cosmic p-8">
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-2xl font-bold text-white flex-1">
                        {currentQuestion.question}
                      </h3>
                      <span className="category-badge">{currentQuestion.difficulty}</span>
                    </div>

                    {/* الخيارات */}
                    <div className="grid gap-4">
                      {currentQuestion.options.map((option, index) => {
                        const isSelected = selectedAnswer === option;
                        const isCorrect = option === currentQuestion.options[0]; // مثال
                        let className = "p-4 rounded-lg text-right cursor-pointer transition-all border-2 border-transparent";

                        if (showResult && isSelected) {
                          className += isCorrect ? " correct-answer" : " wrong-answer";
                        } else if (showResult && isCorrect) {
                          className += " correct-answer";
                        } else {
                          className += " card-cosmic hover:border-cyan-400";
                        }

                        return (
                          <button
                            key={index}
                            onClick={() => handleAnswerSelect(option)}
                            disabled={showResult}
                            className={className}
                          >
                            <div className="font-bold text-lg">{option}</div>
                          </button>
                        );
                      })}
                    </div>

                    {/* زر المتابعة */}
                    {showResult && (
                      <Button
                        className="btn-cosmic w-full text-lg py-6"
                        onClick={handleNextQuestion}
                      >
                        السؤال التالي
                      </Button>
                    )}
                  </div>
                </Card>
              </div>
            )}

            {gameState === "finished" && (
              <Card className="card-cosmic p-12 text-center space-y-8">
                <h2 className="text-4xl font-bold title-cosmic">انتهت اللعبة!</h2>
                <p className="text-xl text-slate-300">شكراً لمشاركتك في اللعبة</p>
                <Button
                  className="btn-cosmic text-lg py-6 px-12"
                  onClick={() => navigate("/")}
                >
                  العودة للرئيسية
                </Button>
              </Card>
            )}
          </div>

          {/* الشريط الجانبي */}
          <div className="space-y-6">
            {/* لاعبو الغرفة */}
            <Card className="card-cosmic p-6">
              <h3 className="text-lg font-bold text-cyan-400 mb-4 flex items-center gap-2">
                <Users className="w-5 h-5" />
                اللاعبون ({players.length})
              </h3>
              <div className="space-y-3">
                {players.map((player) => (
                  <div key={player.id} className="p-3 bg-slate-800/50 rounded-lg">
                    <div className="font-bold text-white">{player.userName}</div>
                    <div className="text-sm text-cyan-400">{player.score} نقطة</div>
                    <div className="text-xs text-slate-400">
                      ✓ {player.correctAnswers} ✗ {player.wrongAnswers}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* الدردشة */}
            <Card className="card-cosmic p-6">
              <button
                onClick={() => setShowChat(!showChat)}
                className="w-full flex items-center justify-between font-bold text-cyan-400 mb-4"
              >
                <MessageSquare className="w-5 h-5" />
                <span>الدردشة</span>
              </button>
              {showChat && (
                <div className="space-y-3 text-sm">
                  <div className="h-40 bg-slate-800/50 rounded-lg p-3 overflow-y-auto">
                    <p className="text-slate-400">لا توجد رسائل حتى الآن</p>
                  </div>
                  <input
                    type="text"
                    placeholder="اكتب رسالة..."
                    className="input-cosmic text-sm"
                  />
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
