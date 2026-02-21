import { School } from "lucide-react";
import LoginForm from "./components/LoginForm";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center p-6 relative overflow-hidden">
      {/* Futuristic Background Accents */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[100px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-secondary/20 rounded-full blur-[100px]" />

      <main className="w-full max-w-md">
        {/* Main Glass Card */}
        <div className="glass-card p-8 flex flex-col gap-8 relative z-10 transition-all duration-300 hover:shadow-lg hover:border-primary/20">
          
          {/* Logo / Header Area */}
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-2">
              <School size={32} strokeWidth={1.5} />
            </div>
            <h1 className="text-2xl font-bold text-foreground">
              مدرسة ITC للغات
            </h1>
            <p className="text-muted text-sm">
              مرحباً بك في نظام الإدارة الذكي
            </p>
          </div>

          <LoginForm />

        </div>
      </main>
    </div>
  );
}
