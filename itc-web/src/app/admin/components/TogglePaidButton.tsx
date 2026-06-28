'use client';

import { Check } from "lucide-react";
import { useTransition } from "react";
import { toggleTeacherPaidStatus } from "@/app/actions/admin";

export default function TogglePaidButton({ 
  attendanceId, 
  isPaid 
}: { 
  attendanceId: string; 
  isPaid: boolean; 
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      onClick={() => {
        startTransition(() => {
          toggleTeacherPaidStatus(attendanceId, isPaid);
        });
      }}
      disabled={isPending}
      className={`p-2 rounded-lg transition-all border ${
        isPaid 
          ? "bg-secondary text-white border-secondary hover:bg-secondary/90 shadow-sm" 
          : "bg-white text-muted border-gray-200 hover:bg-gray-50"
      } ${isPending ? "opacity-50" : ""}`}
      title={isPaid ? "تم الدفع للأستاذ" : "تحديد كمدفوع"}
    >
      <Check size={18} strokeWidth={isPaid ? 3 : 2} />
    </button>
  );
}
