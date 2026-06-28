import { Suspense } from 'react'
import PaymentsPortal from '@/components/PaymentsPortal'

export default function AdminPaymentsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted">جاري تحميل لوحة المدفوعات...</div>}>
      <PaymentsPortal />
    </Suspense>
  )
}
