import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLocation } from "wouter";
import { getLoginUrl } from "@/const";
import { Sparkles, Users, Brain, Trophy, Zap } from "lucide-react";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin mb-4">
            <Sparkles className="w-12 h-12 text-cyan-400" />
          </div>
          <p className="text-xl text-cyan-400">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative z-10">
      {/* الشريط العلوي */}
      <header className="border-b border-cyan-400/30 backdrop-blur-sm sticky top-0 z-40">
        <div className="container flex items-center justify-between py-3 md:py-4">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-6 md:w-8 h-6 md:h-8 text-cyan-400 flex-shrink-0" />
            <h1 className="text-lg md:text-2xl font-bold title-cosmic truncate">منصة الألعاب</h1>
          </div>
          <div className="flex items-center gap-2 md:gap-4 flex-shrink-0">
            {isAuthenticated ? (
              <>
                <span className="text-cyan-400 text-xs md:text-sm hidden sm:inline">مرحباً, {user?.name}</span>
                <Button
                  variant="outline"
                  onClick={() => navigate("/profile")}
                  className="btn-secondary text-xs md:text-sm"
                >
                  ملفي
                </Button>
              </>
            ) : (
              <Button
                className="btn-cosmic text-xs md:text-sm"
                onClick={() => (window.location.href = getLoginUrl())}
              >
                دخول
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* القسم الرئيسي */}
      <section className="container py-12 md:py-20">
        <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-center">
          {/* النص */}
            <div className="space-y-6 md:space-y-8 fade-in">
            <div className="space-y-3 md:space-y-4">
              <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold title-cosmic">
                اختبر معلوماتك
              </h2>
              <p className="text-base md:text-lg lg:text-xl text-slate-300 leading-relaxed">
                انضم إلى آلاف اللاعبين في مسابقات ثقافية مشوقة. تنافس مع أصدقائك، اكسب نقاطاً، وتصدر لوحة المتصدرين العالمية.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
              {isAuthenticated ? (
                <>
                  <Button
                    className="btn-cosmic text-sm md:text-base py-4 md:py-6 px-6 md:px-8"
                    onClick={() => navigate("/create-room")}
                  >
                    إنشاء غرفة
                  </Button>
                  <Button
                    className="btn-secondary text-sm md:text-base py-4 md:py-6 px-6 md:px-8"
                    onClick={() => navigate("/join-room")}
                  >
                    الانضمام
                  </Button>
                </>
              ) : (
                <Button
                  className="btn-cosmic text-sm md:text-base py-4 md:py-6 px-6 md:px-8"
                  onClick={() => (window.location.href = getLoginUrl())}
                >
                  ابدأ الآن
                </Button>
              )}
            </div>

            {/* الإحصائيات السريعة */}
            <div className="grid grid-cols-3 gap-2 md:gap-4 pt-6 md:pt-8">
              <div className="card-cosmic text-center p-3 md:p-4">
                <div className="text-2xl md:text-3xl font-bold text-cyan-400">1000+</div>
                <div className="text-xs md:text-sm text-slate-400">لاعب</div>
              </div>
              <div className="card-cosmic text-center p-3 md:p-4">
                <div className="text-2xl md:text-3xl font-bold text-cyan-400">5000+</div>
                <div className="text-xs md:text-sm text-slate-400">سؤال</div>
              </div>
              <div className="card-cosmic text-center p-3 md:p-4">
                <div className="text-2xl md:text-3xl font-bold text-cyan-400">24/7</div>
                <div className="text-xs md:text-sm text-slate-400">متاح</div>
              </div>
            </div>
          </div>

          {/* الرسوم التوضيحية */}
          <div className="relative h-96 md:h-full min-h-96">
            {/* كرات كوكبية */}
            <div className="absolute top-10 left-10 w-32 h-32 planet bg-gradient-to-br from-cyan-400/20 to-purple-500/20"></div>
            <div className="absolute bottom-20 right-10 w-40 h-40 planet bg-gradient-to-br from-purple-500/20 to-cyan-400/20"></div>
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-48 h-48 planet bg-gradient-to-br from-cyan-400/10 to-purple-500/10"></div>

            {/* نجوم متحركة */}
            <div className="absolute inset-0 overflow-hidden">
              {[...Array(20)].map((_, i) => (
                <div
                  key={i}
                  className="absolute w-1 h-1 bg-white rounded-full"
                  style={{
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                    animation: `twinkle ${2 + Math.random() * 3}s infinite`,
                    animationDelay: `${Math.random() * 2}s`,
                  }}
                ></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* قسم الميزات */}
      <section className="container py-20">
        <h3 className="text-4xl font-bold title-cosmic text-center mb-16">
          لماذا تختار منصتنا؟
        </h3>

        <div className="grid md:grid-cols-3 gap-8">
          {/* ميزة 1 */}
          <Card className="card-cosmic group hover:scale-105 transition-transform duration-300">
            <div className="p-8 text-center space-y-4">
              <div className="flex justify-center">
                <div className="p-4 rounded-lg bg-cyan-400/10">
                  <Users className="w-8 h-8 text-cyan-400" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-cyan-400">لعب جماعي</h4>
              <p className="text-slate-300">
                العب مع أصدقائك أو مع لاعبين من حول العالم في غرف خاصة أو عامة
              </p>
            </div>
          </Card>

          {/* ميزة 2 */}
          <Card className="card-cosmic group hover:scale-105 transition-transform duration-300">
            <div className="p-8 text-center space-y-4">
              <div className="flex justify-center">
                <div className="p-4 rounded-lg bg-purple-500/10">
                  <Brain className="w-8 h-8 text-purple-400" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-purple-400">أسئلة متنوعة</h4>
              <p className="text-slate-300">
                أسئلة في الإسلاميات والعلوم والفن والتاريخ والجغرافيا والثقافة العامة
              </p>
            </div>
          </Card>

          {/* ميزة 3 */}
          <Card className="card-cosmic group hover:scale-105 transition-transform duration-300">
            <div className="p-8 text-center space-y-4">
              <div className="flex justify-center">
                <div className="p-4 rounded-lg bg-cyan-400/10">
                  <Trophy className="w-8 h-8 text-cyan-400" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-cyan-400">لوحة متصدرين</h4>
              <p className="text-slate-300">
                تنافس مع اللاعبين الآخرين وتصدر لوحة المتصدرين العالمية
              </p>
            </div>
          </Card>

          {/* ميزة 4 */}
          <Card className="card-cosmic group hover:scale-105 transition-transform duration-300">
            <div className="p-8 text-center space-y-4">
              <div className="flex justify-center">
                <div className="p-4 rounded-lg bg-green-500/10">
                  <Zap className="w-8 h-8 text-green-400" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-green-400">سرعة وتشويق</h4>
              <p className="text-slate-300">
                مؤقت للإجابة وتأثيرات بصرية مشوقة تجعل اللعبة أكثر إثارة
              </p>
            </div>
          </Card>

          {/* ميزة 5 */}
          <Card className="card-cosmic group hover:scale-105 transition-transform duration-300">
            <div className="p-8 text-center space-y-4">
              <div className="flex justify-center">
                <div className="p-4 rounded-lg bg-cyan-400/10">
                  <Sparkles className="w-8 h-8 text-cyan-400" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-cyan-400">ذكاء اصطناعي</h4>
              <p className="text-slate-300">
                أسئلة جديدة ومتنوعة يتم توليدها تلقائياً بواسطة الذكاء الاصطناعي
              </p>
            </div>
          </Card>

          {/* ميزة 6 */}
          <Card className="card-cosmic group hover:scale-105 transition-transform duration-300">
            <div className="p-8 text-center space-y-4">
              <div className="flex justify-center">
                <div className="p-4 rounded-lg bg-purple-500/10">
                  <Users className="w-8 h-8 text-purple-400" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-purple-400">دردشة صوتية</h4>
              <p className="text-slate-300">
                تحدث مع لاعبيك أثناء المباراة عبر الدردشة الصوتية المدمجة
              </p>
            </div>
          </Card>
        </div>
      </section>

      {/* قسم الأوضاع */}
      <section className="container py-20">
        <h3 className="text-4xl font-bold title-cosmic text-center mb-16">
          أوضاع اللعب المتاحة
        </h3>

        <div className="grid md:grid-cols-3 gap-8">
          {/* وضع السباق */}
          <Card className="card-cosmic">
            <div className="p-8 space-y-4">
              <h4 className="text-2xl font-bold text-cyan-400">🏃 وضع السباق</h4>
              <p className="text-slate-300">
                سابق اللاعبين الآخرين للإجابة على الأسئلة بسرعة. الإجابة الأسرع والأصح تحصل على نقاط أكثر.
              </p>
              <ul className="space-y-2 text-slate-400 text-sm">
                <li>✓ مكافأة السرعة</li>
                <li>✓ تنافس مباشر</li>
                <li>✓ نقاط فورية</li>
              </ul>
            </div>
          </Card>

          {/* وضع الجولات */}
          <Card className="card-cosmic">
            <div className="p-8 space-y-4">
              <h4 className="text-2xl font-bold text-purple-400">🔄 وضع الجولات</h4>
              <p className="text-slate-300">
                لعب عدة جولات متتالية. كل جولة تحتوي على أسئلة جديدة. الفائز هو من يحصل على أعلى نقاط في النهاية.
              </p>
              <ul className="space-y-2 text-slate-400 text-sm">
                <li>✓ جولات متعددة</li>
                <li>✓ تراكم النقاط</li>
                <li>✓ فرصة للعودة</li>
              </ul>
            </div>
          </Card>

          {/* وضع التحدي */}
          <Card className="card-cosmic">
            <div className="p-8 space-y-4">
              <h4 className="text-2xl font-bold text-green-400">⚔️ وضع التحدي</h4>
              <p className="text-slate-300">
                تحدٍ مباشر بينك وبين لاعب آخر. من سيجيب على أسئلة أكثر بشكل صحيح؟ اختبر مهاراتك الحقيقية!
              </p>
              <ul className="space-y-2 text-slate-400 text-sm">
                <li>✓ مواجهة 1 ضد 1</li>
                <li>✓ تحدٍ شخصي</li>
                <li>✓ نتيجة حاسمة</li>
              </ul>
            </div>
          </Card>
        </div>
      </section>

      {/* قسم الدعوة للعمل */}
      <section className="container py-20">
        <div className="card-cosmic p-12 text-center space-y-8">
          <h3 className="text-4xl font-bold title-cosmic">
            هل أنت مستعد للتحدي؟
          </h3>
          <p className="text-xl text-slate-300 max-w-2xl mx-auto">
            انضم إلى مجتمعنا الآن وابدأ رحلتك نحو الاحتراف في الثقافة والمعرفة العامة
          </p>
          {isAuthenticated ? (
            <Button
              className="btn-cosmic text-lg py-6 px-12"
              onClick={() => navigate("/create-room")}
            >
              ابدأ اللعب الآن
            </Button>
          ) : (
            <Button
              className="btn-cosmic text-lg py-6 px-12"
              onClick={() => (window.location.href = getLoginUrl())}
            >
              سجل الآن مجاناً
            </Button>
          )}
        </div>
      </section>

      {/* التذييل */}
      <footer className="border-t border-cyan-400/30 backdrop-blur-sm mt-20">
        <div className="container py-8 text-center text-slate-400">
          <p>© 2026 منصة الألعاب الثقافية. جميع الحقوق محفوظة.</p>
        </div>
      </footer>
    </div>
  );
}
