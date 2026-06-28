import { Calendar, Plus, Filter } from "lucide-react";
import { fetchClassesWithTeacher } from "@/app/actions/classes";
import TimetableClient from "./components/TimetableClient";

export const revalidate = 0;

export default async function AdminTimetablePage() {
  const classes = await fetchClassesWithTeacher();

  return (
    <div className="p-3 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-4 pb-24">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center justify-between mt-2 px-1">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
            <Calendar className="text-primary" size={24} />
            البرنامج الأسبوعي
          </h1>
          <p className="text-muted text-xs sm:text-sm border-r-2 border-primary pr-3 mt-1">
            إدارة وتتبع جدول الحصص مقسم أسبوعياً.
          </p>
        </div>
        
        <div className="flex gap-2">
          <button className="bg-white border border-gray-200 text-foreground px-4 py-2 sm:py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-sm active:scale-95">
            <Filter size={18} />
            <span className="hidden sm:inline">تصفية</span>
          </button>
          <button className="bg-primary text-white px-4 py-2 sm:py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-all shadow-sm active:scale-95 flex-1 sm:flex-none">
            <Plus size={18} />
            اضافة حصة
          </button>
        </div>
      </header>

      <TimetableClient classes={classes} />
    </div>
  );
}
