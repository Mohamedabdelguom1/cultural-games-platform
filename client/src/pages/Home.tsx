import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { GAME_CATEGORIES, GAME_MODES } from "@shared/const";

const STARS = Array.from({ length: 40 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  size: Math.random() * 2 + 1,
  opacity: Math.random() * 0.6 + 0.2,
}));

export default function Home() {
  const [, navigate] = useLocation();
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Stars */}
      <div className="fixed inset-0 pointer-events-none">
        {STARS.map(s => (
          <div
            key={s.id}
            className="absolute rounded-full bg-white"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.size,
              height: s.size,
              opacity: s.opacity,
            }}
          />
        ))}
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="text-3xl animate-float">🕌</span>
          <span className="text-gold font-bold text-xl" style={{ fontFamily: "Amiri, serif" }}>
            منارة الثقافة
          </span>
        </div>
        <div className="flex items-center gap-3">
          {loading ? null : user ? (
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate("/leaderboard")}
                className="btn-outline-gold px-4 py-2 text-sm"
              >
                🏆 المتصدرون
              </button>
              <button
                onClick={() => navigate("/profile")}
                className="flex items-center gap-2 card-islamic px-4 py-2 rounded-lg text-sm"
              >
                <span className="text-xl">{(user as any).avatar ?? "🦁"}</span>
                <span className="text-cream text-sm">{(user as any).name}</span>
              </button>
            </div>
          ) : (
            <a
              href={getLoginUrl()}
              className="btn-gold px-5 py-2 text-sm inline-block text-center"
            >
              تسجيل الدخول
            </a>
          )}
        </div>
      </nav>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 text-center relative z-10">
        {/* Ornament */}
        <div className="mb-4 flex items-center gap-4">
          <div className="divider-gold w-24" />
          <span className="text-gold text-2xl animate-spin-slow">✦</span>
          <div className="divider-gold w-24" />
        </div>

        <h1
          className="text-5xl md:text-7xl font-black mb-3 leading-tight"
          style={{ fontFamily: "Amiri, serif", color: "var(--gold-light)" }}
        >
          منارة الثقافة
        </h1>
        <p className="text-cream text-lg md:text-xl mb-2 max-w-lg">
          منصة الألعاب الثقافية والتراثية العربية السودانية
        </p>
        <p className="text-cream-dark text-sm mb-8">
          العب مع أصدقائك · تحدى العالم · أثبت معرفتك
        </p>

        {/* CTA */}
        <div className="flex flex-col sm:flex-row gap-4 mb-12">
          {user ? (
            <>
              <button
                onClick={() => navigate("/lobby")}
                className="btn-gold px-8 py-3 text-lg"
              >
                🎮 انضم للعب الآن
              </button>
              <button
                onClick={() => navigate("/create")}
                className="btn-outline-gold px-8 py-3 text-lg"
              >
                ➕ إنشاء غرفة
              </button>
            </>
          ) : (
            <a
              href={getLoginUrl()}
              className="btn-gold px-10 py-4 text-xl inline-block"
            >
              ابدأ الآن مجاناً 🚀
            </a>
          )}
        </div>

        {/* Categories */}
        <div className="mb-12 w-full max-w-3xl">
          <p className="text-gold mb-4 text-sm font-semibold">فئات الألعاب</p>
          <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
            {GAME_CATEGORIES.map(cat => (
              <div
                key={cat.id}
                className="card-islamic p-3 flex flex-col items-center gap-1 hover:border-gold cursor-pointer transition-all"
                style={{ borderColor: `${cat.color}33` }}
              >
                <span className="text-2xl">{cat.icon}</span>
                <span className="text-xs text-cream-dark text-center leading-tight">
                  {cat.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Modes */}
        <div className="w-full max-w-2xl mb-12">
          <p className="text-gold mb-4 text-sm font-semibold">أوضاع اللعب</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {GAME_MODES.map(mode => (
              <div key={mode.id} className="card-islamic p-5 text-center">
                <div className="text-3xl mb-2">{mode.icon}</div>
                <div className="text-gold font-bold mb-1">{mode.label}</div>
                <div className="text-cream-dark text-xs">{mode.description}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="flex gap-8 text-center">
          {[
            { value: "8+", label: "فئات ثقافية" },
            { value: "100+", label: "سؤال متنوع" },
            { value: "8", label: "لاعبين في الغرفة" },
          ].map(stat => (
            <div key={stat.label}>
              <div className="text-gold text-2xl font-black">{stat.value}</div>
              <div className="text-cream-dark text-xs">{stat.label}</div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex items-center gap-4">
          <div className="divider-gold w-24" />
          <span className="text-gold text-xl">☪</span>
          <div className="divider-gold w-24" />
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center py-4 text-cream-dark text-xs">
        منارة الثقافة · ألعاب عربية سودانية أصيلة
      </footer>
    </div>
  );
}
