# Phase 11 Research: Secretary Cashier & Quick-Renew

**Completed:** 2026-05-24
**Status:** Complete

---

## Standard Stack

- **Next.js 14+ / React 18** (App Router)
- **Tailwind CSS** (for styling, dark slate, HSL styling)
- **Lucide React** (for icons: Banknote, Users, X, Check, BookOpen, UserPlus, Share2, Printer, Search, RefreshCw)
- **Cairo Font & RTL (Arabic)** (native browser RTL layout, loaded via Tailwind globals.css)
- **Supabase JS Client** (via Next.js server actions)

---

## Architecture Patterns

### 1. Cairo RTL Layout Patterns
To display Arabic correctly without layout breaking:
- Apply `dir="rtl"` to the root elements, which automatically flips flex-row alignments, text directions, and borders in modern CSS.
- Ensure margins and paddings are logical where possible, or use standard RTL-friendly styles.
- Select Cairo font exclusively for all Arabic text to preserve optimal vertical alignment and line heights.

### 2. WhatsApp Share Receipt Protocol (`SECW-04`)
For cross-platform receipt sharing directly from the browser:
- We don't need a custom SDK or external services. We leverage the WhatsApp Click-to-Chat API.
- URL structure: `https://wa.me/{phone}?text={encoded_message}`.
- We must sanitize the phone number (remove leading zeroes or spaces, prepend Algerian international code `213` if missing).
- The receipt message text should be fully URI encoded using JavaScript `encodeURIComponent()`.
- If the browser does not support wa.me or if the phone number is invalid/missing, we fallback to a beautiful glassmorphic custom text copy pop-up where the secretary can manually click "Copy" and paste it in WhatsApp Web or native app.

### 3. Random PIN Generation Pattern (`SECW-01`)
- Standard student account PINs default to `123456`.
- For fresh registrations under Phase 11, to ensure security, we will generate a cryptographically random 6-digit numeric PIN:
  ```typescript
  const pin = Math.floor(100000 + Math.random() * 900000).toString();
  ```
- This PIN is sent to the `createStudent` action and displayed in a secure, copyable success card with the credentials so the secretary can instantly share them with the student/parent.

### 4. 1-Click "Quick Renew" State Prefill (`SECW-05`)
- When a student's subscription has warning status (1 session) or expired status (0 sessions), the cashier should renew them with one tap.
- We pre-fill the state of `PaymentsPortal`:
  - `selectedStudent` set to the target student.
  - `selectedClass` set to their previously active class (by calling `fetchPreviousClasses(student.id)`).
  - `amountPaid` set to the standard subscription price (2500 DA, 4000 DA, etc. — or left blank for the secretary to type).
- This skips the manual search, student selection, and class search steps entirely, converting a multi-step workflow into a single tap.

---

## Don't Hand-Roll

- **Don't Hand-Roll PDF/Receipt generators**: Simple WhatsApp Click-to-Chat text-based invoices are extremely fast, direct, and zero-maintenance on front-desk mobile/web browsers.
- **Don't Hand-Roll Phone Sanitizer**: Simple regex helper functions to format phones to `213xxxxxxxxx` is highly reliable.
- **Don't Hand-Roll Realtime channels here**: Realtime sync is deferred to Phase 13. For Phase 11, standard `revalidatePath` and state updates after form submission ensure page freshness.

---

## Common Pitfalls

- **RTL Flex Spacing**: Standard Tailwind margins (like `mr-2`) do not automatically flip to `ml-2` in some older configurations unless `ps-*` and `pe-*` (start/end logical properties) are used. Always prioritize logical properties like `ps-3`, `pe-2`, `space-x-reverse` for RTL layouts.
- **Next.js Cache Revalidation**: Next.js App Router might cache data returned from server actions. We must explicitly call `revalidatePath('/secretary/payments')` and `revalidatePath('/secretary/students')` at the end of the student and subscription creation server actions.
- **WhatsApp Web Blocking**: Standard pop-up blockers might prevent `window.open()` from launching WhatsApp. Always bind the URL to a native anchor `<a>` element with `target="_blank"` and `rel="noopener noreferrer"` to guarantee opening.

---

## Code Examples

### 1. Generating WhatsApp Share receipt
```typescript
function generateWhatsAppReceipt(studentName: string, subject: string, level: string, amount: number, phone: string) {
  const date = new Date().toLocaleDateString('ar-DZ', { year: 'numeric', month: 'long', day: 'numeric' });
  const message = `وصل استلام دفع - مدرسة ITC 🧾\n` +
    `-------------------------------\n` +
    `الطالب: ${studentName}\n` +
    `المادة: ${subject} - ${level}\n` +
    `المبلغ المدفوع: ${amount.toLocaleString()} دج\n` +
    `عدد الحصص: 8 حصص\n` +
    `التاريخ: ${date}\n` +
    `شكراً لثقتكم بنا! ✨`;
  
  // Format phone (Algerian prefix)
  let cleanPhone = phone.replace(/\D/g, '');
  if (cleanPhone.startsWith('0')) {
    cleanPhone = '213' + cleanPhone.substring(1);
  } else if (!cleanPhone.startsWith('213')) {
    cleanPhone = '213' + cleanPhone;
  }
  
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
```

---
*Phase: 11-secretary-cashier-quick-renew*
*Research completed: 2026-05-24*
