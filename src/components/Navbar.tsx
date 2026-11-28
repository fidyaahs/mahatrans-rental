"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X, ShieldCheck, Search } from "lucide-react";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-amber-500/15 bg-[#09090b]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="relative h-11 w-11 overflow-hidden rounded-xl border border-amber-400/40 bg-zinc-900 shadow-lg shadow-amber-500/10">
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
            <span className="block text-[10px] font-medium tracking-[0.22em] text-zinc-400 uppercase">
              Car Rental
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-300">
          <Link href="/#armada" className="hover:text-amber-300 transition-colors">
            Armada &amp; Harga
          </Link>
          <Link href="/#syarat" className="hover:text-amber-300 transition-colors">
            Syarat Sewa
          </Link>
          <Link href="/#cara-sewa" className="hover:text-amber-300 transition-colors">
            Cara Sewa
          </Link>
          <Link
            href="/cek-pesanan"
            className="inline-flex items-center gap-1.5 hover:text-amber-300 transition-colors"
          >
            <Search className="h-4 w-4" />
            Cek Pesanan
          </Link>
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs font-medium text-zinc-400 hover:border-amber-500/40 hover:text-amber-300 transition-all"
            title="Panel Admin"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin
          </Link>
          <Link
            href="/#armada"
            className="gold-button rounded-xl px-5 py-2.5 text-sm shadow-md"
          >
            Sewa Sekarang
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="md:hidden rounded-lg border border-zinc-800 p-2 text-zinc-300 hover:border-amber-400/40 hover:text-amber-300"
          aria-label="Toggle Menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {open && (
        <div className="md:hidden border-t border-zinc-800/80 bg-[#0d0d10] px-4 py-4 space-y-3">
          <Link
            href="/#armada"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-900"
          >
            Armada &amp; Harga
          </Link>
          <Link
            href="/#syarat"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-900"
          >
            Syarat Sewa
          </Link>
          <Link
            href="/#cara-sewa"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-900"
          >
            Cara Sewa
          </Link>
          <Link
            href="/cek-pesanan"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-900"
          >
            Cek Status Pesanan
          </Link>
          <div className="pt-2 border-t border-zinc-800 flex items-center gap-2">
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="flex-1 text-center rounded-lg border border-zinc-700 py-2 text-xs font-medium text-zinc-300"
            >
              Panel Admin
            </Link>
            <Link
              href="/#armada"
              onClick={() => setOpen(false)}
              className="flex-1 text-center gold-button rounded-lg py-2 text-xs"
            >
              Sewa Sekarang
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
