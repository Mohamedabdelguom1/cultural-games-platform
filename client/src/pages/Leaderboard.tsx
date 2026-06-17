import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

const RANK_ICONS = ["🥇", "🥈", "🥉"];
const AVATARS_COLORS = ["#ffd700", "#c0c0c0", "#cd7f32"];

export default function Leaderboard() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { data: leaders, isLoading } = trpc.leaderboard.getLeaderboard.useQuery({ limit: 20 });

  return (
    <div className="min-h-screen flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: "var(--border)" }}>
        <button onClick={() => navigate("/")} className="text-gold hover:opacity-80 text-sm flex items-center gap-1">
          <span>→</span> الرئيسية
        </button>
        <span className="text-gold font-bold" style={{ fontFamily: "Amiri, serif" }}>🏆 لوحة المتصدرين</span>
        {user && (
          <button onClick={() => navigate("/lobby")} className="btn-gold px-4 py-2 text-sm">
            العب الآن
          </button>
        )}
      </nav>

      <div className="max-w-2xl mx-auto w-full px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8 animate-fade-in-up">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="divider-gold w-16" />
            <span className="text-gold text-xl animate-spin-slow">✦</span>
            <div className="divider-gold w-16" />
          </div>
          <h1 className="text-3xl font-bold text-gold-light mb-1" style={{ fontFamily: "Amiri, serif" }}>
            لوحة المتصدرين
          </h1>
          <p className="text-cream-dark text-sm">أبطال منارة الثقافة</p>
        </div>

        {/* Top 3 Podium */}
        {!isLoading && leaders && leaders.length >= 3 && (
          <div className="flex items-end justify-center gap-4 mb-8 animate-fade-in-up">
            {/* 2nd */}
            <div className="flex flex-col items-center">
              <div className="text-4xl mb-1">{(leaders[1] as any).avatar ?? "🦁"}</div>
              <div className="text-silver text-sm font-bold text-center max-w-20 truncate">{(leaders[1] as any).name}</div>
              <div className="text-sm text-cream-dark">{(leaders[1] as any).totalScore} نقطة</div>
              <div className="w-16 mt-2 flex flex-col items-center justify-center rounded-t-lg py-3"
                style={{ height: 60, background: "rgba(192,192,192,0.15)", border: "1px solid rgba(192,192,192,0.3)" }}>
                <span className="text-2xl">🥈</span>
              </div>
            </div>
            {/* 1st */}
            <div className="flex flex-col items-center">
              <div className="text-5xl mb-1 animate-float">{(leaders[0] as any).avatar ?? "🦁"}</div>
              <div className="text-gold font-black text-sm text-center max-w-24 truncate">{(leaders[0] as any).name}</div>
              <div className="text-sm text-gold-light">{(leaders[0] as any).totalScore} نقطة</div>
              <div className="w-20 mt-2 flex flex-col items-center justify-center rounded-t-lg py-3 glow-gold"
                style={{ height: 80, background: "rgba(200,160,64,0.15)", border: "1px solid var(--gold)" }}>
                <span className="text-3xl">🥇</span>
              </div>
            </div>
            {/* 3rd */}
            <div className="flex flex-col items-center">
              <div className="text-4xl mb-1">{(leaders[2] as any).avatar ?? "🦁"}</div>
              <div className="text-cream-dark text-sm font-bold text-center max-w-20 truncate">{(leaders[2] as any).name}</div>
              <div className="text-sm text-cream-dark">{(leaders[2] as any).totalScore} نقطة</div>
              <div className="w-16 mt-2 flex flex-col items-center justify-center rounded-t-lg py-3"
                style={{ height: 50, background: "rgba(205,127,50,0.15)", border: "1px solid rgba(205,127,50,0.3)" }}>
                <span className="text-2xl">🥉</span>
              </div>
            </div>
          </div>
        )}

        {/* List */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="card-islamic h-16 animate-pulse" />
            ))}
          </div>
        ) : !leaders?.length ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-3 animate-float">🏜️</div>
            <p className="text-cream-dark">لا يوجد لاعبون بعد</p>
          </div>
        ) : (
          <div className="space-y-2">
            {leaders.map((player: any, i) => {
              const isMe = user && (user as any).id === player.id;
              return (
                <div
                  key={player.id}
                  className={`card-islamic p-4 flex items-center gap-4 animate-fade-in-up transition-all ${isMe ? "glow-gold" : ""}`}
                  style={{ animationDelay: `${i * 0.05}s`, borderColor: isMe ? "var(--gold)" : "var(--border)" }}
                >
                  {/* Rank */}
                  <div className="text-xl w-8 text-center">
                    {i < 3 ? RANK_ICONS[i] : <span className="text-cream-dark font-bold">{i + 1}</span>}
                  </div>

                  {/* Avatar */}
                  <span className="text-3xl">{player.avatar ?? "🦁"}</span>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-cream font-bold truncate">{player.name}</span>
                      {isMe && <span className="badge-gold text-xs">أنت</span>}
                    </div>
                    <div className="text-cream-dark text-xs">
                      {player.totalWins} انتصار · {player.totalGames} لعبة
                    </div>
                  </div>

                  {/* Score */}
                  <div className="text-right">
                    <div className="text-gold font-black text-lg">{player.totalScore}</div>
                    <div className="text-cream-dark text-xs">نقطة</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
