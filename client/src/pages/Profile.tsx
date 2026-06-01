import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { ArrowRight, Trophy, TrendingUp, Target, Award } from "lucide-react";

export default function Profile() {
  const { user, isAuthenticated, logout } = useAuth();
  const [, navigate] = useLocation();

  const statsQuery = trpc.profile.getStats.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="card-cosmic p-6 md:p-8 text-center max-w-md w-full">
          <p className="text-lg md:text-xl text-slate-300 mb-4">يجب تسجيل الدخول</p>
          <Button className="btn-cosmic w-full" onClick={() => navigate("/")}>
            العودة
          </Button>
        </Card>
      </div>
    );
  }

  const stats = statsQuery.data;

  return (
    <div className="min-h-screen relative z-10">
      {/* الشريط العلوي */}
      <header className="border-b border-cyan-400/30 backdrop-blur-sm sticky top-0 z-40">
        <div className="container flex items-center justify-between py-3 md:py-4">
          <div className="flex items-center gap-2 md:gap-4 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/")}
              className="text-cyan-400 hover:bg-cyan-400/10 flex-shrink-0"
            >
              <ArrowRight className="w-5 md:w-6 h-5 md:h-6" />
            </Button>
            <h1 className="text-lg md:text-2xl font-bold title-cosmic truncate">ملفي</h1>
          </div>
          <Button
            className="btn-secondary text-xs md:text-sm"
            onClick={() => {
              logout();
              navigate("/");
            }}
          >
            خروج
          </Button>
        </div>
      </header>

      <div className="container py-8 md:py-12">
        {/* معلومات المستخدم */}
        <div className="mb-8 md:mb-12">
          <Card className="card-cosmic p-6 md:p-8">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-2">
                <h2 className="text-2xl md:text-3xl font-bold text-white">{user?.name}</h2>
                <p className="text-xs md:text-sm text-slate-400">{user?.email}</p>
              </div>
              <div className="text-right">
                <div className="text-3xl md:text-5xl font-bold title-cosmic">
                  {stats?.leaderboardRank || "—"}
                </div>
                <div className="text-xs md:text-sm text-slate-400">ترتيب</div>
              </div>
            </div>
          </Card>
        </div>

        {/* الإحصائيات الرئيسية */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8 md:mb-12">
          {/* الفوز */}
          <Card className="card-cosmic p-6">
            <div className="flex items-center justify-between mb-4">
              <Trophy className="w-8 h-8 text-green-400" />
              <span className="text-sm text-slate-400">فوز</span>
            </div>
            <div className="text-4xl font-bold text-green-400">
              {stats?.totalWins || 0}
            </div>
            <p className="text-sm text-slate-400 mt-2">مباراة فائزة</p>
          </Card>

          {/* الخسارة */}
          <Card className="card-cosmic p-6">
            <div className="flex items-center justify-between mb-4">
              <Target className="w-8 h-8 text-red-400" />
              <span className="text-sm text-slate-400">خسارة</span>
            </div>
            <div className="text-4xl font-bold text-red-400">
              {stats?.totalLosses || 0}
            </div>
            <p className="text-sm text-slate-400 mt-2">مباراة خاسرة</p>
          </Card>

          {/* النقاط */}
          <Card className="card-cosmic p-6">
            <div className="flex items-center justify-between mb-4">
              <Award className="w-8 h-8 text-cyan-400" />
              <span className="text-sm text-slate-400">نقاط</span>
            </div>
            <div className="text-4xl font-bold text-cyan-400">
              {stats?.totalScore || 0}
            </div>
            <p className="text-sm text-slate-400 mt-2">إجمالي النقاط</p>
          </Card>

          {/* معدل الفوز */}
          <Card className="card-cosmic p-6">
            <div className="flex items-center justify-between mb-4">
              <TrendingUp className="w-8 h-8 text-purple-400" />
              <span className="text-sm text-slate-400">معدل</span>
            </div>
            <div className="text-4xl font-bold text-purple-400">
              {stats?.winRate || "0"}%
            </div>
            <p className="text-sm text-slate-400 mt-2">معدل الفوز</p>
          </Card>
        </div>

        {/* الإحصائيات التفصيلية */}
        <div className="grid lg:grid-cols-2 gap-8">
          {/* ملخص الأداء */}
          <Card className="card-cosmic p-8">
            <h3 className="text-2xl font-bold text-cyan-400 mb-6">ملخص الأداء</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-slate-300">إجمالي المباريات</span>
                <span className="font-bold text-white">
                  {(stats?.totalWins || 0) + (stats?.totalLosses || 0)}
                </span>
              </div>
              <div className="divider-cosmic"></div>
              <div className="flex justify-between items-center">
                <span className="text-slate-300">المباريات الفائزة</span>
                <span className="font-bold text-green-400">{stats?.totalWins || 0}</span>
              </div>
              <div className="divider-cosmic"></div>
              <div className="flex justify-between items-center">
                <span className="text-slate-300">المباريات الخاسرة</span>
                <span className="font-bold text-red-400">{stats?.totalLosses || 0}</span>
              </div>
              <div className="divider-cosmic"></div>
              <div className="flex justify-between items-center">
                <span className="text-slate-300">إجمالي النقاط</span>
                <span className="font-bold text-cyan-400">{stats?.totalScore || 0}</span>
              </div>
            </div>
          </Card>

          {/* الإنجازات */}
          <Card className="card-cosmic p-8">
            <h3 className="text-2xl font-bold text-purple-400 mb-6">الإنجازات</h3>
            <div className="space-y-4">
              {/* إنجاز 1 */}
              <div className="p-4 bg-slate-800/50 rounded-lg">
                <div className="flex items-center gap-3 mb-2">
                  <Trophy className="w-6 h-6 text-yellow-400" />
                  <span className="font-bold text-white">البداية</span>
                </div>
                <p className="text-sm text-slate-400">
                  لعب أول مباراة
                </p>
              </div>

              {/* إنجاز 2 */}
              {(stats?.totalWins || 0) >= 1 && (
                <div className="p-4 bg-slate-800/50 rounded-lg">
                  <div className="flex items-center gap-3 mb-2">
                    <Trophy className="w-6 h-6 text-green-400" />
                    <span className="font-bold text-white">الفائز الأول</span>
                  </div>
                  <p className="text-sm text-slate-400">
                    فوز في أول مباراة
                  </p>
                </div>
              )}

              {/* إنجاز 3 */}
              {(stats?.totalScore || 0) >= 1000 && (
                <div className="p-4 bg-slate-800/50 rounded-lg">
                  <div className="flex items-center gap-3 mb-2">
                    <Trophy className="w-6 h-6 text-cyan-400" />
                    <span className="font-bold text-white">خبير ثقافي</span>
                  </div>
                  <p className="text-sm text-slate-400">
                    تجميع 1000 نقطة
                  </p>
                </div>
              )}

              {/* إنجاز 4 */}
              {(stats?.totalWins || 0) >= 10 && (
                <div className="p-4 bg-slate-800/50 rounded-lg">
                  <div className="flex items-center gap-3 mb-2">
                    <Trophy className="w-6 h-6 text-purple-400" />
                    <span className="font-bold text-white">الأسطورة</span>
                  </div>
                  <p className="text-sm text-slate-400">
                    فوز في 10 مباريات
                  </p>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* الأزرار */}
        <div className="mt-12 flex gap-4 justify-center">
          <Button
            className="btn-cosmic text-lg py-6 px-12"
            onClick={() => navigate("/create-room")}
          >
            إنشاء غرفة جديدة
          </Button>
          <Button
            className="btn-secondary text-lg py-6 px-12"
            onClick={() => navigate("/leaderboard")}
          >
            لوحة المتصدرين
          </Button>
        </div>
      </div>
    </div>
  );
}
