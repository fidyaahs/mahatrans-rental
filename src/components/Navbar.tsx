"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X, Search, Sun, Moon } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 border-b border-[#d4af37]/20 bg-[#f3f1ec]/85 dark:bg-[#09090b]/85 backdrop-blur-xl transition-colors">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-6 sm:py-3 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group min-w-0">
          <div className="relative h-10 w-10 sm:h-11 sm:w-11 shrink-0 overflow-hidden rounded-xl border border-[#d4af37]/45 bg-zinc-900 shadow-md shadow-[#d4af37]/10">
            <Image
              src="/images/logo-m4h4.jpg"
              alt="Logo M4H4 Trans"
              fill
              sizes="44px"
              className="object-cover"
              priority
            />
          </div>
          <div className="min-w-0">
            <span className="block font-[var(--font-outfit)] text-base sm:text-lg font-extrabold tracking-wider gold-gradient-text leading-tight whitespace-nowrap">
              M4H4 TRANS
            </span>
            <span className="block text-[9px] sm:text-[10px] font-medium tracking-[0.22em] text-zinc-500 dark:text-zinc-400 uppercase whitespace-nowrap">
              Car Rental
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-700 dark:text-zinc-300">
          <Link
            href="/#armada"
            className="hover:text-[#9e7812] dark:hover:text-amber-300 transition-colors"
          >
            Armada &amp; Harga
          </Link>
          <Link
            href="/#syarat"
            className="hover:text-[#9e7812] dark:hover:text-amber-300 transition-colors"
          >
            Syarat Sewa
          </Link>
          <Link
            href="/#cara-sewa"
            className="hover:text-[#9e7812] dark:hover:text-amber-300 transition-colors"
          >
            Cara Sewa
          </Link>
          <Link
            href="/cek-pesanan"
            className="inline-flex items-center gap-1.5 hover:text-[#9e7812] dark:hover:text-amber-300 transition-colors"
          >
            <Search className="h-4 w-4" />
            Cek Pesanan
          </Link>
        </nav>

        {/* Right Actions — Uniform h-10 height & typography */}
        <div className="hidden md:flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-[#ebe7dd]/70 dark:bg-zinc-900/80 px-4 text-sm font-semibold text-zinc-800 dark:text-zinc-300 hover:border-[#d4af37] hover:text-[#8a6a10] dark:hover:text-amber-300 transition-all cursor-pointer"
            title={theme === "dark" ? "Ganti ke Tema Terang" : "Ganti ke Tema Gelap"}
          >
            {theme === "dark" ? (
              <>
                <Sun className="h-4 w-4 text-[#f3d37a] shrink-0" />
                <span>Terang</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-[#9e7812] shrink-0" />
                <span>Gelap</span>
              </>
            )}
          </button>
          <Link
            href="/#armada"
            className="gold-button inline-flex h-10 items-center justify-center rounded-xl px-5 text-sm shadow-md"
          >
            Sewa Sekarang
          </Link>
        </div>

        {/* Mobile Right Actions */}
        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-[#ebe7dd]/70 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-300"
            aria-label="Ubah Tema"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-[#f3d37a]" />
            ) : (
              <Moon className="h-4 w-4 text-[#9e7812]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-[#ebe7dd]/70 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-300"
            aria-label="Toggle Menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {open && (
        <div className="animate-popover-in md:hidden border-t border-[#d4af37]/20 dark:border-zinc-800/80 bg-[#f3f1ec] dark:bg-[#0d0d10] px-4 py-4 space-y-2.5">
          <Link
            href="/#armada"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-zinc-800 dark:text-zinc-200 hover:bg-[#e6e2d6] dark:hover:bg-zinc-900"
          >
            Armada &amp; Harga
          </Link>
          <Link
            href="/#syarat"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-zinc-800 dark:text-zinc-200 hover:bg-[#e6e2d6] dark:hover:bg-zinc-900"
          >
            Syarat Sewa
          </Link>
          <Link
            href="/#cara-sewa"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-zinc-800 dark:text-zinc-200 hover:bg-[#e6e2d6] dark:hover:bg-zinc-900"
          >
            Cara Sewa
          </Link>
          <Link
            href="/cek-pesanan"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-zinc-800 dark:text-zinc-200 hover:bg-[#e6e2d6] dark:hover:bg-zinc-900"
          >
            Cek Status Pesanan
          </Link>
          <div className="pt-2 border-t border-[#d4af37]/20 dark:border-zinc-800">
            <Link
              href="/#armada"
              onClick={() => setOpen(false)}
              className="block w-full text-center gold-button rounded-xl py-2.5 text-sm"
            >
              Sewa Sekarang
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
