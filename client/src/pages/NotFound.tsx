import { useLocation } from "wouter";

export default function NotFound() {
  const [, navigate] = useLocation();
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center animate-fade-in-up">
        <div className="text-7xl mb-4 animate-float">🕌</div>
        <h1 className="text-4xl font-black text-gold mb-2" style={{ fontFamily: "Amiri, serif" }}>
          404
        </h1>
        <p className="text-cream-dark mb-6">هذه الصفحة غير موجودة</p>
        <button onClick={() => navigate("/")} className="btn-gold px-8 py-3">
          العودة للرئيسية
        </button>
      </div>
    </div>
  );
}
