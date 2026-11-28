"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  X,
  Calendar,
  ShieldAlert,
  CheckCircle2,
  Copy,
  Check,
  MessageCircle,
  Car as CarIcon,
  UserCheck,
  Loader2,
} from "lucide-react";
import { formatRupiah, formatDateId } from "@/lib/format";

export interface CarItem {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  pricePerDay: number;
  transmission: string;
  seats: number;
  fuelType: string;
  year: number;
  plateNumber: string | null;
  imageUrl: string;
  description: string;
  features: string[];
  isAvailable: boolean;
}

export interface SettingItem {
  businessName: string;
  whatsappNumber: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  address: string;
  driverFeePerDay: number;
}

interface BookingModalProps {
  car: CarItem;
  setting: SettingItem;
  onClose: () => void;
}

interface CreatedBooking {
  bookingCode: string;
  customerName: string;
  customerPhone: string;
  guaranteeMotorBrand: string;
  guaranteeMotorYear: number;
  guaranteeMotorPlate: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  withDriver: boolean;
  totalPrice: number;
  car: CarItem;
}

function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getTomorrowStr(): string {
  const next = new Date();
  next.setDate(next.getDate() + 1);
  const y = next.getFullYear();
  const m = String(next.getMonth() + 1).padStart(2, "0");
  const d = String(next.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function BookingModal({
  car,
  setting,
  onClose,
}: BookingModalProps) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerKtpNumber, setCustomerKtpNumber] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [guaranteeMotorBrand, setGuaranteeMotorBrand] = useState("");
  const [guaranteeMotorYear, setGuaranteeMotorYear] = useState("2022");
  const [guaranteeMotorPlate, setGuaranteeMotorPlate] = useState("");
  const [startDate, setStartDate] = useState(getTodayStr());
  const [endDate, setEndDate] = useState(getTomorrowStr());
  const [withDriver, setWithDriver] = useState(false);
  const [notes, setNotes] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdBooking, setCreatedBooking] = useState<CreatedBooking | null>(null);
  const [copied, setCopied] = useState(false);

  const totalDays = useMemo(() => {
    if (!startDate || !endDate) return 1;
    const s = new Date(startDate);
    const e = new Date(endDate);
    if (isNaN(s.getTime()) || isNaN(e.getTime()) || e < s) return 1;
    const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(1, diff);
  }, [startDate, endDate]);

  const dailyRate = car.pricePerDay + (withDriver ? setting.driverFeePerDay : 0);
  const estimatedTotal = dailyRate * totalDays;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const yearNum = Number(guaranteeMotorYear);
    if (isNaN(yearNum) || yearNum < 2019) {
      setError("Maaf, syarat motor jaminan wajib tahun 2019 ke atas.");
      return;
    }

    if (!/^\d{16}$/.test(customerKtpNumber.trim())) {
      setError("Nomor NIK KTP wajib 16 digit angka.");
      return;
    }

    if (!agreeTerms) {
      setError("Silakan centang persetujuan syarat KTP & motor jaminan 2019 ke atas.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carId: car.id,
          customerName,
          customerPhone,
          customerKtpNumber: customerKtpNumber.trim(),
          customerAddress,
          guaranteeMotorBrand,
          guaranteeMotorYear: yearNum,
          guaranteeMotorPlate,
          startDate,
          endDate,
          withDriver,
          notes,
          agreeTerms: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengirim pesanan. Silakan coba lagi.");
        return;
      }

      setCreatedBooking(data.booking);
    } catch {
      setError("Koneksi gagal. Pastikan server aktif dan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleCopyCode() {
    if (!createdBooking) return;
    navigator.clipboard.writeText(createdBooking.bookingCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function buildWhatsAppUrl(booking: CreatedBooking): string {
    const cleanWa = setting.whatsappNumber.replace(/\D/g, "");
    const text = [
      `Halo Admin *${setting.businessName}*, saya ingin konfirmasi pemesanan sewa mobil:`,
      ``,
      `Kode Booking: *${booking.bookingCode}*`,
      `Nama: ${booking.customerName}`,
      `Unit: *${booking.car.name}*`,
      `Layanan: ${booking.withDriver ? "Dengan Sopir" : "Lepas Kunci"}`,
      `Tanggal: ${formatDateId(booking.startDate)} s/d ${formatDateId(booking.endDate)} (${booking.totalDays} hari)`,
      `Total Biaya: *${formatRupiah(booking.totalPrice)}*`,
      `Jaminan Motor: ${booking.guaranteeMotorBrand} (${booking.guaranteeMotorYear}) - ${booking.guaranteeMotorPlate}`,
      ``,
      `Saya siap melampirkan KTP Asli & Motor Jaminan tahun 2019+. Mohon konfirmasinya ya Admin.`,
    ].join("\n");
    return `https://wa.me/${cleanWa}?text=${encodeURIComponent(text)}`;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative my-8 w-full max-w-2xl rounded-2xl border border-amber-500/25 bg-[#101014] shadow-2xl shadow-black/80 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4 bg-zinc-950/70">
          <div className="flex items-center gap-3">
            <div className="relative h-12 w-16 overflow-hidden rounded-lg border border-zinc-800">
              <Image
                src={car.imageUrl}
                alt={car.name}
                fill
                className="object-cover"
              />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-amber-400 font-semibold">
                {createdBooking ? "Pemesanan Berhasil" : "Form Sewa Mobil"}
              </p>
              <h3 className="text-lg font-bold text-white">{car.name}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[80vh] overflow-y-auto p-6">
          {createdBooking ? (
            <div className="space-y-6">
              <div className="flex flex-col items-center text-center py-2">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 mb-3">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h4 className="text-xl font-bold text-white">
                  Booking Anda Telah Terdaftar!
                </h4>
                <p className="mt-1 text-sm text-zinc-400 max-w-md">
                  Simpan kode booking di bawah ini untuk mengecek status pesanan,
                  lalu klik tombol WhatsApp untuk konfirmasi cepat ke admin.
                </p>
              </div>

              <div className="rounded-xl border border-amber-500/35 bg-amber-500/5 p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-amber-300/80">
                    Kode Booking Anda
                  </p>
                  <p className="mt-0.5 font-mono text-2xl font-extrabold tracking-widest text-amber-300">
                    {createdBooking.bookingCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/10"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" /> Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" /> Salin Kode
                    </>
                  )}
                </button>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Unit</span>
                  <span className="font-semibold text-white">{createdBooking.car.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Jadwal Sewa</span>
                  <span className="font-medium text-zinc-200">
                    {formatDateId(createdBooking.startDate)} – {formatDateId(createdBooking.endDate)} ({createdBooking.totalDays} hari)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Jaminan Motor</span>
                  <span className="font-medium text-zinc-200">
                    {createdBooking.guaranteeMotorBrand} ({createdBooking.guaranteeMotorYear})
                  </span>
                </div>
                <div className="border-t border-zinc-800 pt-2.5 flex justify-between items-center">
                  <span className="font-semibold text-zinc-200">Total Estimasi</span>
                  <span className="text-lg font-extrabold text-amber-300">
                    {formatRupiah(createdBooking.totalPrice)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-xs text-zinc-400 space-y-1">
                <p className="font-semibold text-zinc-200">Info Pembayaran / DP (Opsional via Transfer):</p>
                <p>
                  Bank <strong className="text-zinc-100">{setting.bankName}</strong> • No. Rekening:{" "}
                  <strong className="text-amber-300">{setting.bankAccountNumber}</strong> a.n.{" "}
                  <strong className="text-zinc-100">{setting.bankAccountHolder}</strong>
                </p>
                <p className="pt-1 text-amber-300/90">
                  * Harap bawa KTP Asli &amp; Motor Jaminan (tahun 2019 ke atas + STNK) saat serah terima unit.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href={buildWhatsAppUrl(createdBooking)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-zinc-950 hover:bg-emerald-400 transition-colors"
                >
                  <MessageCircle className="h-5 w-5" />
                  Konfirmasi via WhatsApp
                </a>
                <Link
                  href={`/cek-pesanan?code=${createdBooking.bookingCode}`}
                  onClick={onClose}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-3 text-sm font-semibold text-zinc-200 hover:border-amber-500/50"
                >
                  Lihat Status Pesanan
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Requirement Alert */}
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex gap-3">
                <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed text-amber-100/90">
                  <p className="font-bold text-amber-300">Persyaratan Wajib M4H4 Trans:</p>
                  <p>
                    Penyewa wajib menyertakan <strong>KTP Asli</strong> dan{" "}
                    <strong>Motor Jaminan keluaran tahun 2019 ke atas</strong> (beserta STNK) saat pengambilan unit.
                  </p>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                  {error}
                </div>
              )}

              {/* Dates & Driver */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Tanggal Mulai Sewa *
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                    <input
                      type="date"
                      required
                      min={getTodayStr()}
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        if (endDate < e.target.value) setEndDate(e.target.value);
                      }}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 pl-10 pr-3 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Tanggal Selesai Sewa *
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                    <input
                      type="date"
                      required
                      min={startDate || getTodayStr()}
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 pl-10 pr-3 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Service Mode */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setWithDriver(false)}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition-all ${
                    !withDriver
                      ? "border-amber-400 bg-amber-500/15 text-amber-300"
                      : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                  }`}
                >
                  <CarIcon className="h-4 w-4" />
                  Lepas Kunci
                </button>
                <button
                  type="button"
                  onClick={() => setWithDriver(true)}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition-all ${
                    withDriver
                      ? "border-amber-400 bg-amber-500/15 text-amber-300"
                      : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                  }`}
                >
                  <UserCheck className="h-4 w-4" />
                  + Sopir ({formatRupiah(setting.driverFeePerDay)}/hr)
                </button>
              </div>

              {/* Customer Identity (KTP) */}
              <div className="space-y-3 border-t border-zinc-800 pt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  1. Data Penyewa (Sesuai KTP)
                </h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Nama Lengkap *</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Budi Santoso"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">No. WhatsApp Aktif *</label>
                    <input
                      type="tel"
                      required
                      placeholder="0812xxxxxxxx"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">NIK KTP (16 Digit) *</label>
                    <input
                      type="text"
                      required
                      maxLength={16}
                      inputMode="numeric"
                      placeholder="3201xxxxxxxxxxxx"
                      value={customerKtpNumber}
                      onChange={(e) =>
                        setCustomerKtpNumber(e.target.value.replace(/\D/g, ""))
                      }
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-zinc-600 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Alamat Lengkap *</label>
                    <input
                      type="text"
                      required
                      placeholder="Jl. Merdeka No. 10, Kecamatan..."
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Guarantee Motor (2019+) */}
              <div className="space-y-3 border-t border-zinc-800 pt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  2. Data Motor Jaminan (Wajib Tahun 2019 ke Atas)
                </h4>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Merk &amp; Tipe Motor *</label>
                    <input
                      type="text"
                      required
                      placeholder="Honda Vario 160"
                      value={guaranteeMotorBrand}
                      onChange={(e) => setGuaranteeMotorBrand(e.target.value)}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Tahun Motor (≥ 2019) *</label>
                    <input
                      type="number"
                      required
                      min={2019}
                      max={new Date().getFullYear() + 1}
                      value={guaranteeMotorYear}
                      onChange={(e) => setGuaranteeMotorYear(e.target.value)}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Plat Nomor Motor *</label>
                    <input
                      type="text"
                      required
                      placeholder="B 1234 XYZ"
                      value={guaranteeMotorPlate}
                      onChange={(e) => setGuaranteeMotorPlate(e.target.value.toUpperCase())}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm uppercase text-white placeholder:text-zinc-600 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Catatan Tambahan (Opsional)</label>
                <textarea
                  rows={2}
                  placeholder="Jam pengambilan, rute tujuan, atau permintaan khusus..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-amber-400 focus:outline-none"
                />
              </div>

              {/* Terms Checkbox */}
              <label className="flex items-start gap-3 cursor-pointer rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-amber-400 rounded"
                />
                <span className="text-xs text-zinc-300 leading-relaxed">
                  Saya menyatakan data di atas benar dan bersedia menyerahkan{" "}
                  <strong className="text-amber-300">KTP Asli</strong> serta{" "}
                  <strong className="text-amber-300">Motor Jaminan tahun 2019 ke atas</strong>{" "}
                  sebagai syarat sewa di M4H4 Trans.
                </span>
              </label>

              {/* Price Summary & Submit */}
              <div className="rounded-xl border border-amber-500/25 bg-zinc-950 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-zinc-400">
                    Estimasi Total ({totalDays} hari × {formatRupiah(dailyRate)})
                  </p>
                  <p className="text-2xl font-extrabold text-amber-300">
                    {formatRupiah(estimatedTotal)}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="gold-button inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Memproses...
                    </>
                  ) : (
                    "Kirim Pesanan Sewa"
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
