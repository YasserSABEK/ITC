export default function TeacherDashboard() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <header className="flex flex-col gap-1 mt-4">
        <h1 className="text-xl font-bold text-foreground">ورقة الحضور (أفواجي)</h1>
        <p className="text-muted text-sm border-r-2 border-success pr-3 mt-1">
          قم بتحديد حضور وغياب الطلاب لكل فوج وتتبع الجلسات.
        </p>
      </header>

      <div className="glass-card p-8 text-center text-muted">
        سيتم عرض الأفواج الخاصة بك هنا قريباً.
      </div>
    </div>
  );
}
