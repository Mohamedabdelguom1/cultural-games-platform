import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { getLoginUrl } from "@/const";

export default function Profile() {
  const [, navigate] = useLocation();
  const { user, logout, loading } = useAuth({ redirectOnUnauthenticated: true });
  const { data: profile, isLoading } = trpc.profile.getMyProfile.useQuery(undefined, {
    enabled: !!user,
  });

  const winRate = profile && profile.totalGames > 0
    ? Math.round((profile.totalWins / profile.totalGames) * 100)
    : 0;

  if (loading || isLoading) {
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
      <nav className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: "var(--border)" }}>
        <button onClick={() => navigate("/")} className="text-gold hover:opacity-80 text-sm flex items-center gap-1">
          <span>→</span> الرئيسية
        </button>
        <span className="text-gold font-bold" style={{ fontFamily: "Amiri, serif" }}>👤 الملف الشخصي</span>
        <button onClick={() => navigate("/lobby")} className="btn-gold px-4 py-2 text-sm">
          العب الآن
        </button>
      </nav>

      <div className="max-w-xl mx-auto w-full px-4 py-8">
        {/* Avatar + Name */}
        <div className="text-center mb-8 animate-fade-in-up">
          <div className="relative inline-block mb-4">
            <div className="text-8xl animate-float">{(user as any)?.avatar ?? "🦁"}</div>
            <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-green-500 border-2" style={{ borderColor: "var(--navy)" }} />
          </div>
          <h1 className="text-2xl font-black text-cream-light mb-1">{(user as any)?.name}</h1>
          {(user as any)?.email && (
            <p className="text-cream-dark text-sm">{(user as any).email}</p>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
          {[
            { label: "نقاط", value: profile?.totalScore ?? 0, icon: "⭐" },
            { label: "انتصارات", value: profile?.totalWins ?? 0, icon: "🏆" },
            { label: "ألعاب", value: profile?.totalGames ?? 0, icon: "🎮" },
            { label: "نسبة الفوز", value: `${winRate}%`, icon: "📈" },
          ].map(stat => (
            <div key={stat.label} className="card-islamic p-4 text-center">
              <div className="text-2xl mb-1">{stat.icon}</div>
              <div className="text-gold font-black text-xl">{stat.value}</div>
              <div className="text-cream-dark text-xs">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Progress */}
        {profile && profile.totalGames > 0 && (
          <div className="card-islamic p-5 mb-6 animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-cream text-sm font-semibold">نسبة الفوز</span>
              <span className="text-gold font-bold">{winRate}%</span>
            </div>
            <div className="h-3 rounded-full" style={{ background: "var(--navy)" }}>
              <div
                className="h-3 rounded-full transition-all duration-1000"
                style={{
                  width: `${winRate}%`,
                  background: winRate >= 70 ? "var(--green-light)" : winRate >= 40 ? "var(--gold)" : "var(--red-err)",
                }}
              />
            </div>
            <div className="flex justify-between mt-1 text-xs text-cream-dark">
              <span>0%</span><span>50%</span><span>100%</span>
            </div>
          </div>
        )}

        {/* Achievement Badges */}
        <div className="card-islamic p-5 mb-6 animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
          <h3 className="text-gold font-bold mb-3 text-sm">الإنجازات</h3>
          <div className="flex flex-wrap gap-2">
            {(profile?.totalGames ?? 0) >= 1 && <span className="badge-gold">🎮 أول لعبة</span>}
            {(profile?.totalWins ?? 0) >= 1 && <span className="badge-gold">🏆 أول انتصار</span>}
            {(profile?.totalGames ?? 0) >= 10 && <span className="badge-gold">⚡ لاعب نشيط</span>}
            {winRate >= 70 && <span className="badge-gold">👑 بطل</span>}
            {(profile?.totalScore ?? 0) >= 1000 && <span className="badge-gold">⭐ ألف نقطة</span>}
            {(profile?.totalGames ?? 0) === 0 && (
              <span className="text-cream-dark text-xs">العب ألعابك الأولى لكسب الإنجازات!</span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
          <button onClick={() => navigate("/lobby")} className="btn-green py-3 text-base">
            🎮 ابدأ لعبة جديدة
          </button>
          <button onClick={() => navigate("/leaderboard")} className="btn-outline-gold py-3 text-base">
            🏆 لوحة المتصدرين
          </button>
          <button
            onClick={async () => { await logout(); navigate("/"); }}
            className="py-3 text-sm text-red-400 hover:text-red-300 transition-colors"
          >
            تسجيل الخروج
          </button>
        </div>
      </div>
    </div>
  );
}
