import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";

export default function JoinRoom() {
  const [, navigate] = useLocation();
  const { user } = useAuth({ redirectOnUnauthenticated: true });
  const [code, setCode] = useState("");

  const checkRoom = trpc.game.getRoomByCode.useQuery(
    { code: code.toUpperCase() },
    { enabled: code.length === 6 }
  );

  function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (code.length !== 6) {
      toast.error("الكود يجب أن يكون 6 أحرف");
      return;
    }
    if (!checkRoom.data) {
      toast.error("الغرفة غير موجودة");
      return;
    }
    navigate(`/room/${code.toUpperCase()}`);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <nav className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: "var(--border)" }}>
        <button onClick={() => navigate("/lobby")} className="flex items-center gap-2 text-gold hover:opacity-80">
          <span>→</span>
          <span className="text-sm">الغرف</span>
        </button>
        <span className="text-gold font-bold" style={{ fontFamily: "Amiri, serif" }}>🕌 الانضمام بكود</span>
        <div />
      </nav>

      <div className="flex-1 flex items-center justify-center px-4">
        <div className="w-full max-w-md animate-fade-in-up">
          <div className="text-center mb-8">
            <div className="text-6xl mb-3 animate-float">🔑</div>
            <h1 className="text-2xl font-bold text-gold-light mb-1" style={{ fontFamily: "Amiri, serif" }}>
              انضم بكود الغرفة
            </h1>
            <p className="text-cream-dark text-sm">أدخل الكود المكوّن من 6 أحرف</p>
          </div>

          <div className="card-islamic p-6">
            <form onSubmit={handleJoin} className="space-y-5">
              {/* Code Input */}
              <div>
                <input
                  value={code}
                  onChange={e => setCode(e.target.value.toUpperCase().slice(0, 6))}
                  placeholder="مثال: ABC123"
                  maxLength={6}
                  className="w-full px-4 py-4 rounded-lg text-center text-2xl font-bold tracking-widest uppercase"
                  style={{ letterSpacing: "0.3em" }}
                />
              </div>

              {/* Room Preview */}
              {code.length === 6 && (
                <div className="animate-fade-in-up">
                  {checkRoom.isLoading ? (
                    <div className="text-center text-cream-dark text-sm py-2">جاري البحث...</div>
                  ) : checkRoom.data ? (
                    <div className="p-4 rounded-lg border" style={{ borderColor: "var(--green-light)", background: "rgba(26,107,60,0.1)" }}>
                      <div className="text-green font-bold">{checkRoom.data.name}</div>
                      <div className="text-cream-dark text-xs mt-1">
                        {checkRoom.data.category} · {checkRoom.data.questionCount} سؤال
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-red-400 text-sm py-2">
                      ❌ الغرفة غير موجودة أو انتهت
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={code.length !== 6 || !checkRoom.data}
                className="btn-gold w-full py-3 text-base"
              >
                انضم الآن →
              </button>
            </form>

            <div className="mt-4 text-center">
              <span className="text-cream-dark text-sm">أو </span>
              <button onClick={() => navigate("/lobby")} className="text-gold text-sm underline">
                تصفح الغرف المتاحة
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
