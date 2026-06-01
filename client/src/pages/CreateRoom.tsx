import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { ArrowRight, Sparkles } from "lucide-react";

const CATEGORIES = [
  { id: "إسلاميات", label: "إسلاميات" },
  { id: "علوم", label: "علوم" },
  { id: "فن", label: "فن" },
  { id: "ثقافة عامة", label: "ثقافة عامة" },
  { id: "تاريخ", label: "تاريخ" },
  { id: "جغرافيا", label: "جغرافيا" },
];

const GAME_MODES = [
  { id: "race", label: "🏃 وضع السباق", description: "سابق الآخرين للإجابة بسرعة" },
  { id: "rounds", label: "🔄 وضع الجولات", description: "جولات متتالية مع تراكم النقاط" },
  { id: "challenge", label: "⚔️ وضع التحدي", description: "تحدٍ مباشر بينك وبين لاعب آخر" },
];

export default function CreateRoom() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [formData, setFormData] = useState({
    roomName: "",
    gameMode: "race" as "race" | "rounds" | "challenge",
    maxPlayers: 4,
    category: "ثقافة عامة",
    questionCount: 10,
  });

  const createRoomMutation = trpc.gameRooms.create.useMutation({
    onSuccess: (data) => {
      toast.success("تم إنشاء الغرفة بنجاح!");
      navigate(`/room/${data.id}`);
    },
    onError: (error) => {
      toast.error(error.message || "فشل في إنشاء الغرفة");
    },
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="card-cosmic p-6 md:p-8 text-center max-w-md w-full">
          <p className="text-lg md:text-xl text-slate-300 mb-4">يجب تسجيل الدخول أولاً</p>
          <Button className="btn-cosmic w-full" onClick={() => navigate("/")}>
            العودة
          </Button>
        </Card>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.roomName.trim()) {
      toast.error("الرجاء إدخال اسم الغرفة");
      return;
    }
    createRoomMutation.mutate(formData);
  };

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
          <h1 className="text-lg md:text-2xl font-bold title-cosmic truncate">إنشاء غرفة</h1>
        </div>
      </header>

      {/* المحتوى الرئيسي */}
      <div className="container py-8 md:py-12">
        <div className="grid lg:grid-cols-3 gap-6 md:gap-8">
          {/* النموذج */}
          <div className="lg:col-span-2">
            <Card className="card-cosmic p-6 md:p-8">
              <form onSubmit={handleSubmit} className="space-y-6 md:space-y-8">
                {/* اسم الغرفة */}
                <div className="space-y-2">
                  <Label className="text-cyan-400 font-bold text-sm md:text-base">اسم الغرفة</Label>
                  <Input
                    className="input-cosmic text-sm md:text-base"
                    placeholder="مثال: غرفة الثقافة"
                    value={formData.roomName}
                    onChange={(e) =>
                      setFormData({ ...formData, roomName: e.target.value })
                    }
                  />
                </div>

                {/* وضع اللعبة */}
                <div className="space-y-3 md:space-y-4">
                  <Label className="text-cyan-400 font-bold text-sm md:text-base">وضع اللعبة</Label>
                  <div className="grid gap-2 md:gap-3">
                    {GAME_MODES.map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            gameMode: mode.id as "race" | "rounds" | "challenge",
                          })
                        }
                        className={`p-3 md:p-4 rounded-lg text-right transition-all text-sm md:text-base ${
                          formData.gameMode === mode.id
                            ? "card-cosmic border-2 border-cyan-400"
                            : "card-cosmic"
                        }`}
                      >
                        <div className="font-bold text-base md:text-lg">{mode.label}</div>
                        <div className="text-xs md:text-sm text-slate-400">
                          {mode.description}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* الفئة */}
                <div className="space-y-2">
                  <Label className="text-cyan-400 font-bold text-sm md:text-base">الفئة</Label>
                  <Select value={formData.category} onValueChange={(value) =>
                    setFormData({ ...formData, category: value })
                  }>
                    <SelectTrigger className="input-cosmic">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-cyan-400/30">
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* عدد اللاعبين */}
                <div className="space-y-2">
                  <Label className="text-cyan-400 font-bold">
                    عدد اللاعبين الأقصى
                  </Label>
                  <Select
                    value={formData.maxPlayers.toString()}
                    onValueChange={(value) =>
                      setFormData({ ...formData, maxPlayers: parseInt(value) })
                    }
                  >
                    <SelectTrigger className="input-cosmic">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-cyan-400/30">
                      {[2, 3, 4, 5, 6, 7, 8].map((num) => (
                        <SelectItem key={num} value={num.toString()}>
                          {num} لاعبين
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* عدد الأسئلة */}
                <div className="space-y-2">
                  <Label className="text-cyan-400 font-bold">عدد الأسئلة</Label>
                  <Select
                    value={formData.questionCount.toString()}
                    onValueChange={(value) =>
                      setFormData({ ...formData, questionCount: parseInt(value) })
                    }
                  >
                    <SelectTrigger className="input-cosmic">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-cyan-400/30">
                      {[5, 10, 15, 20, 30, 50].map((num) => (
                        <SelectItem key={num} value={num.toString()}>
                          {num} أسئلة
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* زر الإنشاء */}
                <Button
                  type="submit"
                  className="btn-cosmic w-full text-lg py-6"
                  disabled={createRoomMutation.isPending}
                >
                  {createRoomMutation.isPending ? "جاري الإنشاء..." : "إنشاء الغرفة"}
                </Button>
              </form>
            </Card>
          </div>

          {/* الملخص */}
          <div className="space-y-6">
            <Card className="card-cosmic p-6">
              <h3 className="text-xl font-bold text-cyan-400 mb-4">ملخص الإعدادات</h3>
              <div className="space-y-4 text-sm">
                <div>
                  <div className="text-slate-400">اسم الغرفة</div>
                  <div className="text-white font-bold">
                    {formData.roomName || "لم يتم إدخال اسم"}
                  </div>
                </div>
                <div className="divider-cosmic"></div>
                <div>
                  <div className="text-slate-400">وضع اللعبة</div>
                  <div className="text-white font-bold">
                    {GAME_MODES.find((m) => m.id === formData.gameMode)?.label}
                  </div>
                </div>
                <div className="divider-cosmic"></div>
                <div>
                  <div className="text-slate-400">الفئة</div>
                  <div className="text-white font-bold">{formData.category}</div>
                </div>
                <div className="divider-cosmic"></div>
                <div>
                  <div className="text-slate-400">عدد اللاعبين</div>
                  <div className="text-white font-bold">
                    {formData.maxPlayers} لاعبين
                  </div>
                </div>
                <div className="divider-cosmic"></div>
                <div>
                  <div className="text-slate-400">عدد الأسئلة</div>
                  <div className="text-white font-bold">
                    {formData.questionCount} سؤال
                  </div>
                </div>
              </div>
            </Card>

            {/* نصائح */}
            <Card className="card-cosmic p-6">
              <h3 className="text-lg font-bold text-purple-400 mb-4 flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                نصائح مفيدة
              </h3>
              <ul className="space-y-3 text-sm text-slate-300">
                <li>✓ اختر فئة تهمك لتستمتع باللعبة</li>
                <li>✓ ابدأ بعدد أسئلة قليل لاختبار اللعبة</li>
                <li>✓ اختر وضع لعبة يناسب مستوى لاعبيك</li>
                <li>✓ أضف أصدقاءك للعب معك</li>
              </ul>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
