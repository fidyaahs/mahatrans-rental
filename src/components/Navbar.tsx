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
    <header className="sticky top-0 z-40 border-b border-amber-500/20 bg-white/85 dark:bg-[#09090b]/85 backdrop-blur-xl transition-colors">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="relative h-11 w-11 overflow-hidden rounded-xl border border-amber-500/40 bg-zinc-900 shadow-md shadow-amber-500/10">
            <Image
              src="/images/logo-m4h4.jpg"
              alt="Logo M4H4 Trans"
              fill
              className="object-cover"
              priority
            />
          </div>
          <div>
            <span className="block font-[var(--font-outfit)] text-lg font-extrabold tracking-wider gold-gradient-text leading-tight">
              M4H4 TRANS
            </span>
            <span className="block text-[10px] font-medium tracking-[0.22em] text-zinc-500 dark:text-zinc-400 uppercase">
              Car Rental
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-700 dark:text-zinc-300">
          <Link
            href="/#armada"
            className="hover:text-amber-600 dark:hover:text-amber-300 transition-colors"
          >
            Armada &amp; Harga
          </Link>
          <Link
            href="/#syarat"
            className="hover:text-amber-600 dark:hover:text-amber-300 transition-colors"
          >
            Syarat Sewa
          </Link>
          <Link
            href="/#cara-sewa"
            className="hover:text-amber-600 dark:hover:text-amber-300 transition-colors"
          >
            Cara Sewa
          </Link>
          <Link
            href="/cek-pesanan"
            className="inline-flex items-center gap-1.5 hover:text-amber-600 dark:hover:text-amber-300 transition-colors"
          >
            <Search className="h-4 w-4" />
            Cek Pesanan
          </Link>
        </nav>

        {/* Right Actions (Theme Toggle + CTA, NO Admin button) */}
        <div className="hidden md:flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900/80 px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50 hover:text-amber-600 dark:hover:text-amber-300 transition-all"
            title={theme === "dark" ? "Ganti ke Tema Terang" : "Ganti ke Tema Gelap"}
          >
            {theme === "dark" ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" />
                Terang
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-amber-600" />
                Gelap
              </>
            )}
          </button>
          <Link
            href="/#armada"
            className="gold-button rounded-xl px-5 py-2.5 text-sm shadow-md"
          >
            Sewa Sekarang
          </Link>
        </div>

        {/* Mobile Right Actions */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-lg border border-zinc-300 dark:border-zinc-800 p-2 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50"
            aria-label="Ubah Tema"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-amber-600" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="rounded-lg border border-zinc-300 dark:border-zinc-800 p-2 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50"
            aria-label="Toggle Menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {open && (
        <div className="md:hidden border-t border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#0d0d10] px-4 py-4 space-y-2.5">
          <Link
            href="/#armada"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            Armada &amp; Harga
          </Link>
          <Link
            href="/#syarat"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            Syarat Sewa
          </Link>
          <Link
            href="/#cara-sewa"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            Cara Sewa
          </Link>
          <Link
            href="/cek-pesanan"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            Cek Status Pesanan
          </Link>
          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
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
