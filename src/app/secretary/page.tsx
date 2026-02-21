export default function SecretaryDashboard() {
  return (
    <div className="p-6 pb-24 sm:p-8 max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-foreground">المدفوعات (الكاسة اليومية)</h1>
        <p className="text-muted text-sm border-r-2 border-secondary pr-3 mt-1">
          تسجيل المدفوعات من الطلاب وتحديث الحالات.
        </p>
      </header>

      <div className="glass-card p-8 text-center text-muted">
        محتوى واجهة السكرتيرة (قيد الإنجاز)
      </div>
    </div>
  );
}
