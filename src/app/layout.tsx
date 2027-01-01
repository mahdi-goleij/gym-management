import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import { ToastProvider } from "@/components/ui/Toast";
import "./globals.css";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-vazirmatn",
  display: "swap",
});

export const metadata: Metadata = {
  title: "سامانه مدیریت باشگاه مانا",
  description: "نرم‌افزار جامع مدیریت باشگاه‌های ورزشی با پنل اختصاصی مدیر، مربی و ورزشکار",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body className="antialiased font-sans bg-background text-text-body">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
