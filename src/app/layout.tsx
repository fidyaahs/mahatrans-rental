import type { Metadata } from "next";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "M4H4 Trans — Rental Mobil Terpercaya & Nyaman",
  description:
    "Layanan sewa mobil M4H4 Trans dengan armada terawat (Innova Reborn, Xpander, XL7, All New Xenia, Honda Brio). Booking online mudah & cepat.",
  icons: {
    icon: "/images/logo-m4h4.jpg",
    shortcut: "/images/logo-m4h4.jpg",
    apple: "/images/logo-m4h4.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${jakarta.variable} ${outfit.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f3f1ec] text-zinc-900 dark:bg-[#09090b] dark:text-zinc-100 selection:bg-[#d4af37]/30 selection:text-zinc-900 dark:selection:text-amber-200">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
