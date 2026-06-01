import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { ArrowRight, Trophy, Flame } from "lucide-react";
import { useState } from "react";

export default function Leaderboard() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [leaderboardType, setLeaderboardType] = useState<"global" | "seasonal">("global");

  const leaderboardQuery = trpc.leaderboard.getGlobal.useQuery({}, {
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

  const leaderboard = leaderboardQuery.data || [];

  return (
    <div className="min-h-screen relative z-10">
      {/* الشريط العلوي */}
      <header className="border-b border-cyan-400/30 backdrop-blur-sm sticky top-0 z-40">
        <div className="container flex items-center gap-2 md:gap-4 py-3 md:py-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            className="text-cyan-400 hover:bg-cyan-400/10 flex-shrink-0"
          >
            <ArrowRight className="w-5 md:w-6 h-5 md:h-6" />
          </Button>
          <h1 className="text-lg md:text-2xl font-bold title-cosmic truncate">لوحة المتصدرين</h1>
        </div>
      </header>

      <div className="container py-8 md:py-12">
        {/* تبديل نوع اللوحة */}
        <div className="flex gap-4 mb-8 justify-center">
          <Button
            className={leaderboardType === "global" ? "btn-cosmic" : "btn-secondary"}
            onClick={() => setLeaderboardType("global")}
          >
            العام
          </Button>
          <Button
            className={leaderboardType === "seasonal" ? "btn-cosmic" : "btn-secondary"}
            onClick={() => setLeaderboardType("seasonal")}
          >
            الموسمي
          </Button>
        </div>

        {/* الجدول */}
        <Card className="card-cosmic p-8">
          <div className="overflow-x-auto">
            <table className="table-cosmic w-full">
              <thead>
                <tr>
                  <th className="text-right">الترتيب</th>
                  <th className="text-right">اللاعب</th>
                  <th className="text-center">النقاط</th>
                  <th className="text-center">الفوز</th>
                  <th className="text-center">الخسارة</th>
                  <th className="text-center">معدل الفوز</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-400">
                      لا توجد بيانات حتى الآن
                    </td>
                  </tr>
                ) : (
                  leaderboard.map((entry: any, index: number) => (
                    <tr key={entry.userId} className="hover:bg-slate-800/30 transition-colors">
                      <td className="text-right">
                        <div className="flex items-center gap-2">
                          {index < 3 && (
                            <Trophy
                              className={`w-5 h-5 ${
                                index === 0
                                  ? "text-yellow-400"
                                  : index === 1
                                  ? "text-gray-400"
                                  : "text-orange-400"
                              }`}
                            />
                          )}
                          <span className="rank-badge">{index + 1}</span>
                        </div>
                      </td>
                      <td className="text-right">
                        <div className="font-bold text-white">{entry.userName}</div>
                      </td>
                      <td className="text-center">
                        <span className="font-bold text-cyan-400">{entry.totalScore}</span>
                      </td>
                      <td className="text-center">
                        <span className="font-bold text-green-400">{entry.totalWins}</span>
                      </td>
                      <td className="text-center">
                        <span className="font-bold text-red-400">{entry.totalLosses}</span>
                      </td>
                      <td className="text-center">
                        <span className="font-bold text-purple-400">
                          {entry.winRate || "0"}%
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* معلومات إضافية */}
        <div className="grid md:grid-cols-3 gap-8 mt-12">
          {/* الأفضل هذا الأسبوع */}
          <Card className="card-cosmic p-6">
            <div className="flex items-center gap-3 mb-4">
              <Flame className="w-6 h-6 text-red-400" />
              <h3 className="text-lg font-bold text-red-400">الأفضل هذا الأسبوع</h3>
            </div>
                {leaderboard.length > 0 && (
              <div className="space-y-2">
                <div className="text-2xl font-bold text-white">
                  لاعب
                </div>
                <div className="text-sm text-slate-400">
                  {leaderboard[0]?.totalScore} نقطة
                </div>
              </div>
            )}
          </Card>

          {/* الأكثر فوزاً */}
          <Card className="card-cosmic p-6">
            <div className="flex items-center gap-3 mb-4">
              <Trophy className="w-6 h-6 text-green-400" />
              <h3 className="text-lg font-bold text-green-400">الأكثر فوزاً</h3>
            </div>
            {leaderboard.length > 0 && (
              <div className="space-y-2">
                <div className="text-2xl font-bold text-white">
                  لاعب
                </div>
                <div className="text-sm text-slate-400">
                  {leaderboard.reduce((max: any, curr: any) =>
                    (curr.totalWins || 0) > (max.totalWins || 0) ? curr : max
                  )?.totalWins} فوز
                </div>
              </div>
            )}
          </Card>

          {/* أعلى معدل فوز */}
          <Card className="card-cosmic p-6">
            <div className="flex items-center gap-3 mb-4">
              <Trophy className="w-6 h-6 text-purple-400" />
              <h3 className="text-lg font-bold text-purple-400">أعلى معدل فوز</h3>
            </div>
            {leaderboard.length > 0 && (
              <div className="space-y-2">
                <div className="text-2xl font-bold text-white">
                  لاعب
                </div>
                <div className="text-sm text-slate-400">
                  {leaderboard.reduce((max: any, curr: any) =>
                    (curr.winRate || 0) > (max.winRate || 0) ? curr : max
                  )?.winRate}% معدل فوز
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* زر العودة */}
        <div className="mt-12 text-center">
          <Button
            className="btn-cosmic text-lg py-6 px-12"
            onClick={() => navigate("/")}
          >
            العودة للرئيسية
          </Button>
        </div>
      </div>
    </div>
  );
}
