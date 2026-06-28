export default function StudentDashboard() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <header className="flex flex-col gap-1 mt-4">
        <h1 className="text-xl font-bold text-foreground">حالة الحضور والدفع</h1>
        <p className="text-muted text-sm border-r-2 border-orange-500 pr-3 mt-1">
          تابع عدد الحصص المتبقية لك في كل مادة وتأكد من حالة الدفع الخاصة بك.
        </p>
      </header>

      <div className="glass-card p-8 text-center text-muted">
        سيتم عرض تفاصيل اشتراكك قريباً.
      </div>
    </div>
  );
}
