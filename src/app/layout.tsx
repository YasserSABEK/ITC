import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import PwaRegister from "../components/PwaRegister";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
});

export const metadata: Metadata = {
  title: "ITC School Management",
  description: "School management system for ITC",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ITC",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body
        className={`${cairo.variable} font-sans antialiased bg-background text-foreground selection:bg-primary/20 overflow-x-hidden`}
      >
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}

