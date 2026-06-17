import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { GAME_CATEGORIES } from "@shared/const";

export default function Lobby() {
  const [, navigate] = useLocation();
  const { user } = useAuth({ redirectOnUnauthenticated: true });
  const roomsQuery = trpc.game.getActiveRooms.useQuery(undefined, {
    refetchInterval: 5000,
  });

  const rooms = roomsQuery.data ?? [];

  const getCategoryLabel = (id: string) =>
    GAME_CATEGORIES.find(c => c.id === id)?.label ?? id;
  const getCategoryIcon = (id: string) =>
    GAME_CATEGORIES.find(c => c.id === id)?.icon ?? "🎮";

  const getModeLabel = (mode: string) =>
    ({ race: "سباق ⚡", rounds: "جولات 🔄", duel: "تحدي ⚔️" }[mode] ?? mode);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: "var(--border)" }}>
        <button onClick={() => navigate("/")} className="flex items-center gap-2 text-gold hover:opacity-80">
          <span>→</span>
          <span className="text-sm">الرئيسية</span>
        </button>
        <span className="text-gold font-bold" style={{ fontFamily: "Amiri, serif" }}>
          🕌 منارة الثقافة
        </span>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate("/join")} className="btn-outline-gold px-4 py-2 text-sm">
            انضم بكود
          </button>
          <button onClick={() => navigate("/create")} className="btn-gold px-4 py-2 text-sm">
            ➕ إنشاء غرفة
          </button>
        </div>
      </nav>

      <div className="flex-1 max-w-5xl mx-auto w-full px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8 animate-fade-in-up">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="divider-gold w-16" />
            <span className="text-gold text-xl">✦</span>
            <div className="divider-gold w-16" />
          </div>
          <h1 className="text-3xl font-bold text-gold-light mb-1" style={{ fontFamily: "Amiri, serif" }}>
            الغرف المتاحة
          </h1>
          <p className="text-cream-dark text-sm">اختر غرفة وانضم للعب</p>
        </div>

        {/* Rooms Grid */}
        {roomsQuery.isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card-islamic p-5 h-44 animate-pulse" />
            ))}
          </div>
        ) : rooms.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4 animate-float">🏜️</div>
            <p className="text-gold text-xl font-bold mb-2">لا توجد غرف متاحة</p>
            <p className="text-cream-dark mb-6">كن أول من يُنشئ غرفة!</p>
            <button onClick={() => navigate("/create")} className="btn-gold px-8 py-3">
              إنشاء غرفة جديدة
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rooms.map((room, i) => (
              <div
                key={room.id}
                className="card-islamic lobby-card p-5 animate-fade-in-up"
                style={{ animationDelay: `${i * 0.07}s` }}
                onClick={() => navigate(`/room/${room.code}`)}
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-cream-light font-bold truncate mb-1">{room.name}</h3>
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{getCategoryIcon(room.category)}</span>
                      <span className="text-cream-dark text-xs">{getCategoryLabel(room.category)}</span>
                    </div>
                  </div>
                  <span className="status-dot status-waiting mt-1 flex-shrink-0" />
                </div>

                <div className="divider-gold mb-3" />

                {/* Stats */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs mb-4">
                  <div>
                    <div className="text-gold font-bold">{room.maxPlayers}</div>
                    <div className="text-cream-dark">لاعبين</div>
                  </div>
                  <div>
                    <div className="text-gold font-bold">{room.questionCount}</div>
                    <div className="text-cream-dark">سؤال</div>
                  </div>
                  <div>
                    <div className="text-gold font-bold">{getModeLabel(room.mode)}</div>
                    <div className="text-cream-dark">وضع</div>
                  </div>
                </div>

                <button className="btn-gold w-full py-2 text-sm">انضم الآن →</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
