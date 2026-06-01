import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { ArrowRight, Users } from "lucide-react";

export default function JoinRoom() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [roomCode, setRoomCode] = useState("");

  const joinRoomMutation = trpc.gameRooms.joinByCode.useMutation({
    onSuccess: (data: any) => {
      toast.success("تم الانضمام إلى الغرفة بنجاح!");
      navigate(`/room/${data.id}`);
    },
    onError: (error: any) => {
      toast.error(error.message || "فشل في الانضمام إلى الغرفة");
    },
  });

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCode.trim()) {
      toast.error("الرجاء إدخال رمز الغرفة");
      return;
    }
    joinRoomMutation.mutate({ roomCode: roomCode.toUpperCase() });
  };

  return (
    <div className="min-h-screen relative z-10">
      {/* الشريط العلوي */}
      <header className="border-b border-cyan-400/30 backdrop-blur-sm sticky top-0 z-40">
        <div className="container flex items-center gap-4 py-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            className="text-cyan-400 hover:bg-cyan-400/10"
          >
            <ArrowRight className="w-6 h-6" />
          </Button>
          <h1 className="text-2xl font-bold title-cosmic">الانضمام إلى غرفة</h1>
        </div>
      </header>

      {/* المحتوى الرئيسي */}
      <div className="container py-12 flex items-center justify-center min-h-[calc(100vh-80px)]">
        <div className="w-full max-w-md">
          <Card className="card-cosmic p-8">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* الرسالة الترحيبية */}
              <div className="text-center space-y-2">
                <h2 className="text-3xl font-bold title-cosmic">أهلاً بك!</h2>
                <p className="text-slate-300">
                  أدخل رمز الغرفة للانضمام إلى لعبة مع أصدقائك
                </p>
              </div>

              {/* حقل رمز الغرفة */}
              <div className="space-y-2">
                <Label className="text-cyan-400 font-bold">رمز الغرفة</Label>
                <Input
                  className="input-cosmic text-center text-2xl font-bold tracking-widest"
                  placeholder="مثال: ABC123"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  maxLength={6}
                />
                <p className="text-xs text-slate-400 text-center">
                  رمز من 6 أحرف يوفره منشئ الغرفة
                </p>
              </div>

              {/* زر الانضمام */}
              <Button
                type="submit"
                className="btn-cosmic w-full text-lg py-6"
                disabled={joinRoomMutation.isPending}
              >
                {joinRoomMutation.isPending ? "جاري الانضمام..." : "الانضمام الآن"}
              </Button>

              {/* أو إنشاء غرفة جديدة */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-700"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-slate-900 text-slate-400">أو</span>
                </div>
              </div>

              <Button
                type="button"
                className="btn-secondary w-full text-lg py-6"
                onClick={() => navigate("/create-room")}
              >
                إنشاء غرفة جديدة
              </Button>

              {/* زر العودة */}
              <Button
                type="button"
                variant="ghost"
                className="w-full text-slate-400 hover:text-cyan-400"
                onClick={() => navigate("/")}
              >
                العودة للرئيسية
              </Button>
            </form>
          </Card>

          {/* نصائح */}
          <Card className="card-cosmic p-6 mt-8">
            <h3 className="text-lg font-bold text-purple-400 mb-4 flex items-center gap-2">
              <Users className="w-5 h-5" />
              نصائح مفيدة
            </h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li>✓ احصل على رمز الغرفة من منشئ الغرفة</li>
              <li>✓ الرمز حساس لحالة الأحرف (أحرف كبيرة)</li>
              <li>✓ تأكد من أن الغرفة لم تبدأ اللعبة بعد</li>
              <li>✓ يمكنك الانضمام قبل بدء اللعبة مباشرة</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
