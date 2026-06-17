import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { GAME_CATEGORIES, GAME_MODES } from "@shared/const";
import { toast } from "sonner";

export default function CreateRoom() {
  const [, navigate] = useLocation();
  const { user } = useAuth({ redirectOnUnauthenticated: true });

  const [name, setName] = useState("");
  const [mode, setMode] = useState<"race" | "rounds" | "duel">("race");
  const [category, setCategory] = useState<string>("sudanese");
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [questionCount, setQuestionCount] = useState(10);

  const createMutation = trpc.game.createRoom.useMutation({
    onSuccess: (room) => {
      toast.success("تم إنشاء الغرفة!");
      navigate(`/room/${room.code}`);
    },
    onError: (err) => {
      toast.error(err.message ?? "حدث خطأ");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("أدخل اسم الغرفة");
      return;
    }
    createMutation.mutate({ name: name.trim(), mode, category: category as any, maxPlayers, questionCount });
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: "var(--border)" }}>
        <button onClick={() => navigate("/lobby")} className="flex items-center gap-2 text-gold hover:opacity-80">
          <span>→</span>
          <span className="text-sm">الغرف</span>
        </button>
        <span className="text-gold font-bold" style={{ fontFamily: "Amiri, serif" }}>🕌 إنشاء غرفة</span>
        <div />
      </nav>

      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-lg animate-fade-in-up">
          {/* Title */}
          <div className="text-center mb-8">
            <div className="text-5xl mb-3 animate-float">🎮</div>
            <h1 className="text-2xl font-bold text-gold-light mb-1" style={{ fontFamily: "Amiri, serif" }}>
              غرفة جديدة
            </h1>
            <p className="text-cream-dark text-sm">اضبط إعدادات غرفتك وادعُ أصدقاءك</p>
          </div>

          <form onSubmit={handleSubmit} className="card-islamic p-6 space-y-6">
            {/* Room Name */}
            <div>
              <label className="text-cream text-sm font-semibold block mb-2">اسم الغرفة</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="مثال: غرفة الأبطال"
                maxLength={50}
                className="w-full px-4 py-3 rounded-lg text-sm"
              />
            </div>

            {/* Category */}
            <div>
              <label className="text-cream text-sm font-semibold block mb-3">الفئة</label>
              <div className="grid grid-cols-4 gap-2">
                {GAME_CATEGORIES.map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className="p-3 rounded-lg border text-center transition-all"
                    style={{
                      borderColor: category === cat.id ? cat.color : "var(--border)",
                      background: category === cat.id ? `${cat.color}20` : "var(--navy-light)",
                    }}
                  >
                    <div className="text-xl mb-1">{cat.icon}</div>
                    <div className="text-xs text-cream-dark leading-tight">{cat.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Game Mode */}
            <div>
              <label className="text-cream text-sm font-semibold block mb-3">وضع اللعب</label>
              <div className="grid grid-cols-3 gap-2">
                {GAME_MODES.map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id as any)}
                    className="p-3 rounded-lg border text-center transition-all"
                    style={{
                      borderColor: mode === m.id ? "var(--gold)" : "var(--border)",
                      background: mode === m.id ? "rgba(200,160,64,0.15)" : "var(--navy-light)",
                    }}
                  >
                    <div className="text-xl mb-1">{m.icon}</div>
                    <div className="text-xs text-cream-dark">{m.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Settings Row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-cream text-sm font-semibold block mb-2">
                  عدد اللاعبين: <span className="text-gold">{maxPlayers}</span>
                </label>
                <input
                  type="range"
                  min={2}
                  max={8}
                  value={maxPlayers}
                  onChange={e => setMaxPlayers(Number(e.target.value))}
                  className="w-full accent-yellow-500"
                />
                <div className="flex justify-between text-xs text-cream-dark mt-1">
                  <span>2</span><span>8</span>
                </div>
              </div>
              <div>
                <label className="text-cream text-sm font-semibold block mb-2">
                  عدد الأسئلة: <span className="text-gold">{questionCount}</span>
                </label>
                <input
                  type="range"
                  min={5}
                  max={20}
                  step={5}
                  value={questionCount}
                  onChange={e => setQuestionCount(Number(e.target.value))}
                  className="w-full accent-yellow-500"
                />
                <div className="flex justify-between text-xs text-cream-dark mt-1">
                  <span>5</span><span>20</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={createMutation.isPending}
              className="btn-gold w-full py-3 text-base"
            >
              {createMutation.isPending ? "جاري الإنشاء..." : "إنشاء الغرفة 🚀"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
