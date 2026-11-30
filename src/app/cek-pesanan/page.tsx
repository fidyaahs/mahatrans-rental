"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Search,
  Loader2,
  MessageCircle,
  Calendar,
  Clock,
  Bike,
  ArrowLeft,
  AlertCircle,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  formatRupiah,
  formatDateId,
  BOOKING_STATUS_META,
} from "@/lib/format";

interface BookingDetail {
  bookingCode: string;
  customerName: string;
  customerPhone: string;
  customerKtpNumber: string;
  customerAddress: string;
  guaranteeMotorBrand: string;
  guaranteeMotorYear: number;
  guaranteeMotorPlate: string;
  startDate: string;
  endDate: string;
  pickupTime?: string;
  returnTime?: string;
  totalDays: number;
  withDriver: boolean;
  totalPrice: number;
  status: string;
  notes: string | null;
  car: {
    name: string;
    category: string;
    imageUrl: string;
    transmission: string;
    seats: number;
  };
}

interface SettingDetail {
  businessName: string;
  whatsappNumber: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  address: string;
}

function CekPesananContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") || "";

  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [setting, setSetting] = useState<SettingDetail | null>(null);

  async function lookupBooking(searchCode: string) {
    const cleaned = searchCode.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setError("");
    setBooking(null);

    try {
      const res = await fetch(`/api/bookings?code=${encodeURIComponent(cleaned)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Kode booking tidak ditemukan.");
        return;
      }
      setBooking(data.booking);
      setSetting(data.setting);
    } catch {
      setError("Gagal menghubungi server. Coba lagi beberapa saat.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialCode) {
      lookupBooking(initialCode);
    }
  }, [initialCode]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    lookupBooking(code);
  }

  const statusMeta = booking
    ? BOOKING_STATUS_META[booking.status] || BOOKING_STATUS_META.PENDING
    : null;

  const cleanWa = (setting?.whatsappNumber || "6281234567890")
    .replace(/\D/g, "")
    .replace(/^0/, "62");

  function buildStatusWaUrl(b: BookingDetail): string {
    const lines = [
      `Halo Admin *M4H4 Trans*,`,
      `Saya ingin menanyakan / mengonfirmasi pesanan sewa mobil berikut:`,
      ``,
      `• Kode Booking : *${b.bookingCode}*`,
      `• Nama Penyewa : ${b.customerName}`,
      `• Unit Mobil : *${b.car.name}*`,
      `• Tanggal Sewa : ${formatDateId(b.startDate)} - ${formatDateId(b.endDate)} (${b.totalDays} Hari)`,
      `• Jam Ambil & Kembali : ${b.pickupTime || "09:00"} WIB - ${b.returnTime || "09:00"} WIB`,
      `• Total : *${formatRupiah(b.totalPrice)}*`,
      ``,
      `Terima kasih Admin.`,
    ];
    return `https://api.whatsapp.com/send?phone=${cleanWa}&text=${encodeURIComponent(
      lines.join("\n")
    )}`;
  }

  return (
    <main className="flex-1 py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-[#9e7812] dark:hover:text-amber-300 mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Beranda
        </Link>

        <div className="luxury-card rounded-2xl p-6 sm:p-8">
          <h1 className="font-[var(--font-outfit)] text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white">
            Cek Status Pesanan
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
            Masukkan Kode Booking yang Anda terima saat pemesanan (contoh:{" "}
            <span className="font-mono font-bold text-[#9e7812] dark:text-amber-300">
              M4H4-261128-AB12
            </span>
            ).
          </p>

          <form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 dark:text-zinc-500" />
              <input
                type="text"
                required
                placeholder="Masukkan Kode Booking..."
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-[#faf8f3] dark:bg-zinc-950 pl-10 pr-4 py-3 font-mono text-sm uppercase text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:border-[#d4af37] dark:focus:border-amber-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="gold-button inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mencari...
                </>
              ) : (
                "Cek Status"
              )}
            </button>
          </form>

          {error && (
            <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-rose-400 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {booking && statusMeta && (
            <div className="animate-fade-up mt-8 space-y-6 border-t border-[#d4af37]/20 dark:border-zinc-800 pt-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Kode Booking</p>
                  <p className="font-mono text-xl font-extrabold text-[#9e7812] dark:text-amber-300">
                    {booking.bookingCode}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center rounded-full border px-4 py-1.5 text-xs font-bold ${statusMeta.colorClass}`}
                >
                  {statusMeta.label}
                </span>
              </div>

              <p className="rounded-xl soft-subcard p-4 text-sm text-zinc-700 dark:text-zinc-300">
                {statusMeta.description}
              </p>

              <div className="flex flex-col sm:flex-row gap-4 rounded-xl soft-subcard p-4">
                <div className="relative h-28 w-full sm:w-44 overflow-hidden rounded-lg shrink-0 bg-zinc-900">
                  <Image
                    src={booking.car.imageUrl}
                    alt={booking.car.name}
                    fill
                    sizes="176px"
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 space-y-1.5 text-sm">
                  <p className="text-xs text-[#9e7812] dark:text-amber-300 font-bold">
                    {booking.car.category}
                  </p>
                  <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
                    {booking.car.name}
                  </h3>
                  <p className="flex items-center gap-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                    <Calendar className="h-3.5 w-3.5 text-[#b88e19] dark:text-amber-400" />
                    {formatDateId(booking.startDate)} – {formatDateId(booking.endDate)} (
                    {booking.totalDays} hari)
                  </p>
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[#9e7812] dark:text-amber-300">
                    <Clock className="h-3.5 w-3.5 text-[#b88e19] dark:text-amber-400" />
                    Jam Ambil: {booking.pickupTime || "09:00"} WIB • Kembali:{" "}
                    {booking.returnTime || "09:00"} WIB
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Layanan: {booking.withDriver ? "Dengan Sopir" : "Lepas Kunci"}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 text-sm">
                <div className="rounded-xl soft-subcard p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-300">
                    Data Penyewa
                  </p>
                  <p className="text-zinc-900 dark:text-white font-semibold">
                    {booking.customerName}
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    WhatsApp: {booking.customerPhone}
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 font-mono">
                    NIK KTP: {booking.customerKtpNumber}
                  </p>
                </div>
                <div className="rounded-xl soft-subcard p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-300 flex items-center gap-1.5">
                    <Bike className="h-3.5 w-3.5" />
                    Motor Jaminan (2019+)
                  </p>
                  <p className="text-zinc-900 dark:text-white font-semibold">
                    {booking.guaranteeMotorBrand} ({booking.guaranteeMotorYear})
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    Plat Nomor: {booking.guaranteeMotorPlate}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 dark:bg-amber-500/5 p-4">
                <div>
                  <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Total
                  </p>
                  <p className="text-2xl font-extrabold gold-gradient-text">
                    {formatRupiah(booking.totalPrice)}
                  </p>
                </div>
                <a
                  href={buildStatusWaUrl(booking)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-500 transition-colors shadow-sm"
                >
                  <MessageCircle className="h-4 w-4" />
                  Hubungi Admin via WA
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default function CekPesananPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f3f1ec] dark:bg-[#09090b] transition-colors">
      <Navbar />
      <Suspense
        fallback={
          <main className="flex-1 flex items-center justify-center py-24 text-zinc-500 dark:text-zinc-400">
            Memuat...
          </main>
        }
      >
        <CekPesananContent />
      </Suspense>
      <Footer />
    </div>
  );
}
