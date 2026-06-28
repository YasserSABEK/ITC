# CLAUDE.md

Guidelines, commands, and project conventions for the ITC School Management System.

## Project Structure
This repository is configured as a monorepo containing:
- **`itc-web/`**: Next.js dashboard portal for Admins, Secretaries, and Web access.
- **`itc-mobile/`**: Expo / React Native mobile application for Teachers, Secretaries, and Parents/Students.
- **`.planning/`**: Architectural roadmaps, requirement specs, and progress tracking.

---

## 🚀 Build & Run Commands

### Web App (`itc-web`)
Navigate to `itc-web` first: `cd itc-web`
- **Start Development Server**: `npm run dev`
- **Build Production Bundle**: `npm run build`
- **Run Production App**: `npm run start`
- **Lint Code**: `npm run lint`

### Mobile App (`itc-mobile`)
Navigate to `itc-mobile` first: `cd itc-mobile`
- **Start Expo Server**: `npm run start`
- **Run on iOS**: `npm run ios`
- **Run on Android**: `npm run android`
- **Run on Web**: `npm run web`

---

## 🧪 Testing Commands

### Web App (`itc-web`)
Navigate to `itc-web` first: `cd itc-web`
- **Run All Tests (Vitest)**: `npm run test`

### Mobile App (`itc-mobile`)
Navigate to `itc-mobile` first: `cd itc-mobile`
- **Run All Tests (Jest)**: `npm run test`
- **Run Database Integration Tests**: `npm run test:db`

---

## 🛠️ Code Conventions & Design Guidelines

1. **Language & RTL Support**:
   - The user interface is strictly **Arabic (RTL)** for both Web and Mobile.
   - Text styling must always respect RTL layout structures.
   - Rely heavily on universally understood emojis/icons rather than dense translation strings where applicable.

2. **UX Architecture (Algerian Context)**:
   - Designed for low-literacy users with a clean, touch-friendly, card-based interface.
   - Large touch targets and a bottom navigation tab bar.
   - Alternating rows/cards for readability.
   - Status color-coding:
     - **Green**: Safe / Paid / Present (✅)
     - **Orange**: Warning (Session 7 approaching)
     - **Red**: Alert / Unpaid (Reached 8 sessions) / Absent (❌)
   - The "Highlighter Method" (bright yellow highlight state) is used exclusively by Super Admins to signify that a teacher has been financially settled for a student's session block.

3. **Authentication**:
   - Zero-friction authentication using **Phone Number + PIN** credentials.
   - A PIN Keypad is implemented for secure and fast code entries.

4. **Database & API Integration**:
   - Backend logic runs on **Supabase** (PostgreSQL).
   - Real-time subscriptions are used to synchronize student directory and attendance states instantly.
   - Do **NOT** commit hardcoded database credentials or keys. Always use Environment Variables (`process.env.SUPABASE_SERVICE_ROLE_KEY`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, etc.).
