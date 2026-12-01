"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ShieldAlert,
  CheckCircle2,
  Copy,
  Check,
  MessageCircle,
  Car as CarIcon,
  UserCheck,
  Loader2,
  Clock,
  ChevronDown,
  Users,
  Settings2,
  Fuel,
} from "lucide-react";
import { formatRupiah, formatDateId } from "@/lib/format";
import DatePickerInput from "./DatePickerInput";
import KtpFaceVerifier, { KtpVerificationResult } from "./KtpFaceVerifier";
import type { CarItem, SettingItem } from "@/types/rental";

interface BookingFormPageProps {
  car: CarItem;
  setting: SettingItem;
  initialStartDate?: string;
  initialEndDate?: string;
}

interface CreatedBooking {
  bookingCode: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  guaranteeMotorBrand: string;
  guaranteeMotorYear: number;
  guaranteeMotorPlate: string;
  startDate: string;
  endDate: string;
  pickupTime: string;
  returnTime: string;
  faceMatchScore?: number | null;
  totalDays: number;
  withDriver: boolean;
  totalPrice: number;
  notes?: string | null;
  car: CarItem;
}

const TIME_SLOTS = [
  "06:00",
  "07:00",
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
  "21:00",
  "22:00",
];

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

function sanitizeInitialDate(
  iso: string | undefined,
  minIso: string,
  fallbackIso: string
): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return fallbackIso;
  const parts = iso.split("-").map(Number);
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  if (
    isNaN(dt.getTime()) ||
    dt.getFullYear() !== parts[0] ||
    dt.getMonth() !== parts[1] - 1 ||
    dt.getDate() !== parts[2]
  ) {
    return fallbackIso;
  }
  return iso >= minIso ? iso : fallbackIso;
}

export default function BookingFormPage({
  car,
  setting,
  initialStartDate,
  initialEndDate,
}: BookingFormPageProps) {
  const todayStr = getTodayStr();
  const safeStart = sanitizeInitialDate(initialStartDate, todayStr, todayStr);
  const safeEnd = sanitizeInitialDate(
    initialEndDate,
    safeStart,
    safeStart > getTomorrowStr() ? safeStart : getTomorrowStr()
  );

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerKtpNumber, setCustomerKtpNumber] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [guaranteeMotorBrand, setGuaranteeMotorBrand] = useState("");
  const [guaranteeMotorYear, setGuaranteeMotorYear] = useState("2022");
  const [guaranteeMotorPlate, setGuaranteeMotorPlate] = useState("");
  const [startDate, setStartDate] = useState(safeStart);
  const [endDate, setEndDate] = useState(safeEnd);
  const [pickupTime, setPickupTime] = useState("09:00");
  const [returnTime, setReturnTime] = useState("09:00");
  const [withDriver, setWithDriver] = useState(false);
  const [notes, setNotes] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [ktpVerification, setKtpVerification] = useState<KtpVerificationResult>({
    ktpImageUrl: "",
    selfieKtpImageUrl: "",
    faceMatchScore: 0,
    faceMatchStatus: "UNVERIFIED",
    isVerified: false,
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [createdBooking, setCreatedBooking] = useState<CreatedBooking | null>(
    null
  );
  const [waAutoOpened, setWaAutoOpened] = useState(false);
  const [copied, setCopied] = useState(false);

  const totalDays = useMemo(() => {
    if (!startDate || !endDate) return 1;
    const s = new Date(startDate);
    const e = new Date(endDate);
    if (isNaN(s.getTime()) || isNaN(e.getTime()) || e < s) return 1;
    const diff = Math.round(
      (e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)
    );
    return Math.max(1, diff);
  }, [startDate, endDate]);

  const dailyRate =
    car.pricePerDay + (withDriver ? setting.driverFeePerDay : 0);
  const totalPrice = dailyRate * totalDays;

  function clearError(field: string) {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function validateForm(): Record<string, string> {
    const errors: Record<string, string> = {};

    const currentToday = getTodayStr();
    if (!startDate) {
      errors.startDate = "Tanggal mulai sewa wajib dipilih.";
    } else if (startDate < currentToday) {
      errors.startDate = "Tanggal mulai sewa tidak boleh lebih awal dari hari ini.";
    }
    if (!endDate) errors.endDate = "Tanggal selesai sewa wajib dipilih.";
    if (startDate && endDate && endDate < startDate) {
      errors.endDate =
        "Tanggal selesai harus sama atau setelah tanggal mulai.";
    }

    if (customerName.trim().length < 3) {
      errors.customerName = "Nama lengkap wajib diisi (minimal 3 karakter).";
    }
    const phoneDigits = customerPhone.replace(/\D/g, "");
    if (
      !/^[+]?[\d\s\-]{9,20}$/.test(customerPhone.trim()) ||
      phoneDigits.length < 9 ||
      phoneDigits.length > 15
    ) {
      errors.customerPhone =
        "Nomor WhatsApp harus berupa angka aktif (9–15 digit).";
    }
    if (!/^\d{16}$/.test(customerKtpNumber.trim())) {
      errors.customerKtpNumber = "NIK KTP wajib 16 digit angka.";
    }
    if (customerAddress.trim().length < 8) {
      errors.customerAddress = "Alamat lengkap wajib diisi.";
    }

    if (!ktpVerification.ktpImageUrl) {
      errors.ktpVerification =
        "Wajib mengunggah foto atau dokumen PDF KTP Anda pada Tahap 1.";
    } else if (!ktpVerification.selfieKtpImageUrl) {
      errors.ktpVerification =
        "Wajib mengambil atau mengunggah foto selfie memegang KTP pada Tahap 2.";
    } else if (!ktpVerification.isVerified) {
      errors.ktpVerification =
        "Verifikasi wajah belum cocok dengan KTP. Silakan foto ulang dengan wajah dan KTP yang jelas.";
    }

    if (guaranteeMotorBrand.trim().length < 3) {
      errors.guaranteeMotorBrand = "Merk & tipe motor jaminan wajib diisi.";
    }
    const yearNum = Number(guaranteeMotorYear);
    if (!guaranteeMotorYear || isNaN(yearNum) || yearNum < 2019) {
      errors.guaranteeMotorYear =
        "Syarat motor jaminan wajib tahun 2019 ke atas.";
    }
    if (guaranteeMotorPlate.trim().length < 4) {
      errors.guaranteeMotorPlate = "Plat nomor motor jaminan wajib diisi.";
    }

    if (!agreeTerms) {
      errors.agreeTerms =
        "Anda wajib menyetujui syarat KTP Asli & Motor Jaminan tahun 2019 ke atas.";
    }

    return errors;
  }

  function scrollToFirstError(errors: Record<string, string>) {
    const fieldOrder = [
      "startDate",
      "endDate",
      "customerName",
      "customerPhone",
      "customerKtpNumber",
      "customerAddress",
      "ktpVerification",
      "guaranteeMotorBrand",
      "guaranteeMotorYear",
      "guaranteeMotorPlate",
      "agreeTerms",
    ];
    const firstKey = fieldOrder.find((k) => Boolean(errors[k]));
    if (!firstKey) return;

    const el = document.getElementById(`booking-field-${firstKey}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      if ("focus" in el && typeof (el as HTMLElement).focus === "function") {
        setTimeout(() => (el as HTMLElement).focus(), 250);
      }
    }
  }

  function buildWhatsAppUrl(booking: CreatedBooking): string {
    const cleanWa = setting.whatsappNumber
      .replace(/\D/g, "")
      .replace(/^0/, "62");
    const lines = [
      `Halo Admin *${setting.businessName}*,`,
      `Saya ingin konfirmasi pemesanan sewa mobil dengan rincian berikut:`,
      ``,
      `*DETAIL PEMESANAN*`,
      `• Kode Booking : *${booking.bookingCode}*`,
      `• Unit Mobil : *${booking.car.name}*`,
      `• Layanan : ${booking.withDriver ? "Dengan Sopir" : "Lepas Kunci"}`,
      `• Tanggal Sewa : ${formatDateId(booking.startDate)} - ${formatDateId(
        booking.endDate
      )}`,
      `• Jam Ambil & Kembali : ${booking.pickupTime || pickupTime} WIB - ${
        booking.returnTime || returnTime
      } WIB`,
      `• Durasi : ${booking.totalDays} Hari (Hitungan 24 Jam)`,
      `• Total : *${formatRupiah(booking.totalPrice)}*`,
      ``,
      `*DATA PENYEWA*`,
      `• Nama : ${booking.customerName}`,
      `• No. WhatsApp : ${booking.customerPhone}`,
      `• Alamat : ${booking.customerAddress || customerAddress}`,
      `• Verifikasi Wajah KTP : Terverifikasi (${
        booking.faceMatchScore || ktpVerification.faceMatchScore
      }% Cocok)`,
      ``,
      `*JAMINAN MOTOR (2019+)*`,
      `• Unit Motor : ${booking.guaranteeMotorBrand} (${booking.guaranteeMotorYear})`,
      `• Plat Nomor : ${booking.guaranteeMotorPlate}`,
      booking.notes ? `• Catatan : ${booking.notes}` : null,
      ``,
      `Saya siap menyerahkan *KTP Asli* beserta *Motor Jaminan (Tahun 2019+ & STNK)* saat serah terima unit.`,
      `Mohon konfirmasinya ya Admin, terima kasih.`,
    ].filter((l) => l !== null);

    return `https://api.whatsapp.com/send?phone=${cleanWa}&text=${encodeURIComponent(
      lines.join("\n")
    )}`;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError("");

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      scrollToFirstError(errors);
      return;
    }

    setFieldErrors({});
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
          ktpImageUrl: ktpVerification.ktpImageUrl,
          selfieKtpImageUrl: ktpVerification.selfieKtpImageUrl,
          faceMatchScore: ktpVerification.faceMatchScore,
          faceMatchStatus: "VERIFIED",
          guaranteeMotorBrand,
          guaranteeMotorYear: Number(guaranteeMotorYear),
          guaranteeMotorPlate,
          startDate,
          endDate,
          pickupTime,
          returnTime,
          withDriver,
          notes,
          agreeTerms: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setServerError(
          data.error || "Gagal mengirim pesanan. Silakan coba lagi."
        );
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      setCreatedBooking(data.booking);
      window.scrollTo({ top: 0, behavior: "smooth" });

      // Attempt to open WhatsApp automatically and detect mobile popup blockers
      const waUrl = buildWhatsAppUrl(data.booking);
      const openedWin = window.open(waUrl, "_blank", "noopener,noreferrer");
      setWaAutoOpened(Boolean(openedWin));
    } catch {
      setServerError("Koneksi gagal. Pastikan jaringan aktif dan coba lagi.");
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

  function inputClass(field: string, extra = ""): string {
    const base =
      "w-full rounded-xl border px-3.5 py-2.5 text-sm transition-colors focus:outline-none";
    if (fieldErrors[field]) {
      return `${base} border-rose-500 bg-rose-50 text-rose-950 placeholder:text-rose-400 focus:border-rose-600 dark:bg-rose-950/35 dark:text-rose-100 dark:placeholder:text-rose-300/60 ${extra}`;
    }
    return `${base} border-[#d4af37]/30 bg-white text-zinc-900 placeholder:text-zinc-400 focus:border-[#d4af37] dark:border-zinc-800 dark:bg-zinc-950 dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-amber-400 ${extra}`;
  }

  return (
    <main className="flex-1 py-5 sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {createdBooking ? (
          /* FULL-PAGE SUCCESS CONFIRMATION */
          <div className="mx-auto max-w-2xl space-y-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-[#9e7812] dark:hover:text-amber-300 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali ke Beranda
            </Link>

            <div className="animate-fade-up luxury-card rounded-2xl sm:rounded-3xl p-5 sm:p-7 space-y-5">
            <div className="flex flex-col items-center text-center py-2">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-400 mb-3">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h1 className="font-[var(--font-outfit)] text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white">
                Booking Anda Telah Terdaftar!
              </h1>
              <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 max-w-md">
                {waAutoOpened
                  ? "Simpan kode booking di bawah ini untuk mengecek status pesanan. Halaman WhatsApp konfirmasi ke Admin juga telah dibuka otomatis."
                  : "Simpan kode booking di bawah ini, lalu tekan tombol hijau Konfirmasi via WhatsApp agar Admin segera memproses pesanan Anda."}
              </p>
            </div>

            <div className="rounded-2xl border border-[#d4af37]/45 bg-[#d4af37]/15 dark:bg-amber-500/5 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wider font-semibold text-[#8a6a10] dark:text-amber-300/80">
                  Kode Booking Anda
                </p>
                <p className="mt-0.5 font-mono text-2xl sm:text-3xl font-extrabold tracking-widest text-[#8a6a10] dark:text-amber-300">
                  {createdBooking.bookingCode}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/45 bg-white dark:bg-zinc-900 px-4 py-2.5 text-xs font-bold text-[#8a6a10] dark:text-amber-300 hover:bg-[#d4af37]/20 cursor-pointer"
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

            <div className="rounded-2xl soft-subcard p-4 sm:p-5 space-y-3 text-xs sm:text-sm">
              <div className="flex items-start justify-between gap-3">
                <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Unit Mobil</span>
                <span className="font-bold text-zinc-900 dark:text-white text-right">
                  {createdBooking.car.name}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Jadwal Sewa</span>
                <span className="font-medium text-zinc-800 dark:text-zinc-200 text-right">
                  {formatDateId(createdBooking.startDate)} –{" "}
                  {formatDateId(createdBooking.endDate)} ({createdBooking.totalDays}{" "}
                  hari)
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-zinc-500 dark:text-zinc-400 shrink-0">
                  Jam Ambil &amp; Kembali
                </span>
                <span className="font-semibold text-[#9e7812] dark:text-amber-300 text-right">
                  {createdBooking.pickupTime || pickupTime} WIB –{" "}
                  {createdBooking.returnTime || returnTime} WIB
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-zinc-500 dark:text-zinc-400 shrink-0">
                  Verifikasi Wajah KTP
                </span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400 text-right">
                  ✓ Terverifikasi ({createdBooking.faceMatchScore || ktpVerification.faceMatchScore}% Cocok)
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-zinc-500 dark:text-zinc-400 shrink-0">
                  Jaminan Motor
                </span>
                <span className="font-medium text-zinc-800 dark:text-zinc-200 text-right">
                  {createdBooking.guaranteeMotorBrand} (
                  {createdBooking.guaranteeMotorYear}) •{" "}
                  {createdBooking.guaranteeMotorPlate}
                </span>
              </div>
              <div className="border-t border-[#d4af37]/20 dark:border-zinc-800 pt-3 flex justify-between items-center gap-3">
                <span className="font-bold text-zinc-800 dark:text-zinc-200">
                  Total
                </span>
                <span className="text-lg sm:text-xl font-extrabold gold-gradient-text">
                  {formatRupiah(createdBooking.totalPrice)}
                </span>
              </div>
            </div>

            <div className="rounded-2xl soft-subcard p-4 text-xs text-zinc-600 dark:text-zinc-400 space-y-1">
              <p className="font-bold text-zinc-900 dark:text-zinc-200">
                Info Pembayaran / DP (Opsional via Transfer):
              </p>
              <p>
                Bank{" "}
                <strong className="text-zinc-900 dark:text-zinc-100">
                  {setting.bankName}
                </strong>{" "}
                • No. Rekening:{" "}
                <strong className="text-[#9e7812] dark:text-amber-300">
                  {setting.bankAccountNumber}
                </strong>{" "}
                a.n.{" "}
                <strong className="text-zinc-900 dark:text-zinc-100">
                  {setting.bankAccountHolder}
                </strong>
              </p>
              <p className="pt-1 font-medium text-[#8a6a10] dark:text-amber-300/90">
                * Harap bawa KTP Asli &amp; Motor Jaminan (tahun 2019 ke atas +
                STNK) saat serah terima unit.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={buildWhatsAppUrl(createdBooking)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white hover:bg-emerald-500 transition-colors shadow-sm"
              >
                <MessageCircle className="h-5 w-5" />
                Konfirmasi via WhatsApp
              </a>
              <Link
                href={`/cek-pesanan?code=${createdBooking.bookingCode}`}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[#d4af37]/30 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-5 py-3.5 text-sm font-semibold text-zinc-800 dark:text-zinc-200 hover:border-[#d4af37]"
              >
                Lihat Status Pesanan
              </Link>
            </div>
            </div>
          </div>
        ) : (
          /* 2-COLUMN FULL PAGE BOOKING FORM */
          <div className="space-y-4">
            <Link
              href="/#armada"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-[#9e7812] dark:hover:text-amber-300 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali ke Daftar Armada
            </Link>

            <div className="grid gap-6 lg:grid-cols-12 items-start">
              {/* MOBILE SELECTED CAR SUMMARY BANNER */}
              <div className="lg:hidden luxury-card rounded-2xl overflow-hidden">
                <div className="flex items-center gap-3.5 p-3.5">
                  <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-zinc-900">
                    <Image
                      src={car.imageUrl}
                      alt={car.name}
                      fill
                      sizes="112px"
                      className="object-cover"
                      priority
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-300">
                      {car.category} • {car.year}
                    </span>
                    <h2 className="text-base font-extrabold text-zinc-900 dark:text-white truncate">
                      {car.name}
                    </h2>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                      {car.seats} Kursi • {car.transmission} • {car.fuelType}
                    </p>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-sm font-extrabold gold-gradient-text">
                        {formatRupiah(totalPrice)}
                      </span>
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        ({totalDays} hr{withDriver ? " + Sopir" : ""})
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* LEFT / MAIN FORM COLUMN */}
              <form
                onSubmit={handleSubmit}
                noValidate
                className="lg:col-span-8 space-y-5"
              >
                <div className="luxury-card rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-400">
                    Formulir Pemesanan Unit
                  </span>
                  <h1 className="mt-1 font-[var(--font-outfit)] text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white">
                    Sewa {car.name}
                  </h1>
                  <p className="mt-1 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
                    Lengkapi jadwal sewa, verifikasi wajah KTP, serta data motor
                    jaminan di bawah ini.
                  </p>
                </div>

                {/* Requirement Alert */}
                <div className="rounded-2xl border border-[#d4af37]/40 bg-[#d4af37]/15 dark:bg-amber-500/10 p-4 flex gap-3">
                  <ShieldAlert className="h-5 w-5 text-[#9e7812] dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed text-zinc-800 dark:text-amber-100/90">
                    <p className="font-bold text-[#8a6a10] dark:text-amber-300">
                      Persyaratan Wajib M4H4 Trans:
                    </p>
                    <p>
                      Penyewa wajib mengunggah{" "}
                      <strong>KTP Asli + Foto Selfie dengan KTP</strong> (wajah
                      harus sesuai KTP) serta menyertakan{" "}
                      <strong>Motor Jaminan keluaran tahun 2019 ke atas</strong>{" "}
                      (beserta STNK) saat pengambilan unit.
                    </p>
                  </div>
                </div>

                {serverError && (
                  <div className="rounded-xl border border-rose-400 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
                    {serverError}
                  </div>
                )}

                {/* SECTION 1: JADWAL & LAYANAN */}
                <div className="space-y-4 border-t border-[#d4af37]/20 dark:border-zinc-800 pt-5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-300">
                    1. Jadwal Sewa &amp; Pilihan Layanan (Sistem 24 Jam)
                  </h2>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                        Tanggal Mulai Sewa *
                      </label>
                      <DatePickerInput
                        id="booking-field-startDate"
                        value={startDate}
                        minDate={getTodayStr()}
                        hasError={Boolean(fieldErrors.startDate)}
                        onChange={(val) => {
                          setStartDate(val);
                          clearError("startDate");
                          if (endDate && endDate < val) {
                            setEndDate(val);
                            clearError("endDate");
                          }
                        }}
                      />
                      {fieldErrors.startDate && (
                        <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                          {fieldErrors.startDate}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                        Tanggal Selesai Sewa *
                      </label>
                      <DatePickerInput
                        id="booking-field-endDate"
                        value={endDate}
                        minDate={startDate || getTodayStr()}
                        hasError={Boolean(fieldErrors.endDate)}
                        onChange={(val) => {
                          setEndDate(val);
                          clearError("endDate");
                        }}
                      />
                      {fieldErrors.endDate && (
                        <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                          {fieldErrors.endDate}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Pickup & Return Time */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                        Jam Pengambilan Unit *
                      </label>
                      <div className="relative">
                        <Clock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#b88e19] dark:text-amber-400" />
                        <select
                          value={pickupTime}
                          onChange={(e) => {
                            setPickupTime(e.target.value);
                            setReturnTime(e.target.value);
                          }}
                          className="w-full appearance-none rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-white dark:bg-zinc-950 pl-10 pr-10 py-2.5 text-sm font-medium text-zinc-900 dark:text-white focus:border-[#d4af37] focus:outline-none cursor-pointer"
                        >
                          {TIME_SLOTS.map((t) => (
                            <option
                              key={`pick-${t}`}
                              value={t}
                              className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                            >
                              {t} WIB
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                        Jam Pengembalian Unit (Sewa 24 Jam) *
                      </label>
                      <div className="relative">
                        <Clock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#b88e19] dark:text-amber-400" />
                        <select
                          value={returnTime}
                          onChange={(e) => setReturnTime(e.target.value)}
                          className="w-full appearance-none rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-white dark:bg-zinc-950 pl-10 pr-10 py-2.5 text-sm font-medium text-zinc-900 dark:text-white focus:border-[#d4af37] focus:outline-none cursor-pointer"
                        >
                          {TIME_SLOTS.map((t) => (
                            <option
                              key={`ret-${t}`}
                              value={t}
                              className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                            >
                              {t} WIB
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                      </div>
                    </div>
                  </div>

                  {/* Service Mode */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setWithDriver(false)}
                      className={`flex items-center justify-center gap-2.5 rounded-xl border px-3 py-3.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                        !withDriver
                          ? "border-[#d4af37] bg-[#d4af37]/20 text-zinc-900 dark:text-amber-300 shadow-sm"
                          : "border-[#d4af37]/25 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 hover:border-[#d4af37]/50"
                      }`}
                    >
                      <CarIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
                      <span>Lepas Kunci</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWithDriver(true)}
                      className={`flex items-center justify-center gap-2.5 rounded-xl border px-3 py-3.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                        withDriver
                          ? "border-[#d4af37] bg-[#d4af37]/20 text-zinc-900 dark:text-amber-300 shadow-sm"
                          : "border-[#d4af37]/25 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 hover:border-[#d4af37]/50"
                      }`}
                    >
                      <UserCheck className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
                      <span className="leading-tight text-left sm:text-center">
                        + Sopir{" "}
                        <span className="block sm:inline text-[11px] sm:text-xs font-semibold opacity-85">
                          ({formatRupiah(setting.driverFeePerDay)}/hr)
                        </span>
                      </span>
                    </button>
                  </div>
                </div>

                {/* SECTION 2: DATA PENYEWA & VERIFIKASI WAJAH KTP */}
                <div className="space-y-4 border-t border-[#d4af37]/20 dark:border-zinc-800 pt-5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-300">
                    2. Data Penyewa &amp; Verifikasi KTP (Sesuai Identitas)
                  </h2>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        Nama Lengkap *
                      </label>
                      <input
                        id="booking-field-customerName"
                        type="text"
                        placeholder="Contoh: Budi Santoso"
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          clearError("customerName");
                        }}
                        className={inputClass("customerName")}
                      />
                      {fieldErrors.customerName && (
                        <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                          {fieldErrors.customerName}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        No. WhatsApp Aktif *
                      </label>
                      <input
                        id="booking-field-customerPhone"
                        type="tel"
                        inputMode="tel"
                        placeholder="0812xxxxxxxx"
                        value={customerPhone}
                        onChange={(e) => {
                          setCustomerPhone(
                            e.target.value.replace(/[^\d+\s-]/g, "")
                          );
                          clearError("customerPhone");
                        }}
                        className={inputClass("customerPhone")}
                      />
                      {fieldErrors.customerPhone && (
                        <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                          {fieldErrors.customerPhone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        NIK KTP (16 Digit) *
                      </label>
                      <input
                        id="booking-field-customerKtpNumber"
                        type="text"
                        maxLength={16}
                        inputMode="numeric"
                        placeholder="3201xxxxxxxxxxxx"
                        value={customerKtpNumber}
                        onChange={(e) => {
                          setCustomerKtpNumber(
                            e.target.value.replace(/\D/g, "")
                          );
                          clearError("customerKtpNumber");
                        }}
                        className={inputClass("customerKtpNumber", "font-mono")}
                      />
                      {fieldErrors.customerKtpNumber && (
                        <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                          {fieldErrors.customerKtpNumber}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        Alamat Lengkap *
                      </label>
                      <input
                        id="booking-field-customerAddress"
                        type="text"
                        placeholder="Jl. Merdeka No. 10, Kecamatan..."
                        value={customerAddress}
                        onChange={(e) => {
                          setCustomerAddress(e.target.value);
                          clearError("customerAddress");
                        }}
                        className={inputClass("customerAddress")}
                      />
                      {fieldErrors.customerAddress && (
                        <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                          {fieldErrors.customerAddress}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* e-KYC Upload KTP + Selfie + AI Face Matching */}
                  <div className="pt-2">
                    <KtpFaceVerifier
                      hasError={Boolean(fieldErrors.ktpVerification)}
                      errorMessage={fieldErrors.ktpVerification}
                      onChange={(res) => {
                        setKtpVerification(res);
                        if (res.isVerified) {
                          clearError("ktpVerification");
                        }
                      }}
                    />
                  </div>
                </div>

                {/* SECTION 3: DATA MOTOR JAMINAN (2019+) */}
                <div className="space-y-4 border-t border-[#d4af37]/20 dark:border-zinc-800 pt-5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-300">
                    3. Data Motor Jaminan (Wajib Tahun 2019 ke Atas)
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        Merk &amp; Tipe Motor *
                      </label>
                      <input
                        id="booking-field-guaranteeMotorBrand"
                        type="text"
                        placeholder="Honda Scoopy / Vario"
                        value={guaranteeMotorBrand}
                        onChange={(e) => {
                          setGuaranteeMotorBrand(e.target.value);
                          clearError("guaranteeMotorBrand");
                        }}
                        className={inputClass("guaranteeMotorBrand")}
                      />
                      {fieldErrors.guaranteeMotorBrand && (
                        <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                          {fieldErrors.guaranteeMotorBrand}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        Tahun Motor (≥ 2019) *
                      </label>
                      <input
                        id="booking-field-guaranteeMotorYear"
                        type="number"
                        min={2019}
                        max={new Date().getFullYear() + 1}
                        value={guaranteeMotorYear}
                        onChange={(e) => {
                          setGuaranteeMotorYear(e.target.value);
                          clearError("guaranteeMotorYear");
                        }}
                        className={inputClass("guaranteeMotorYear")}
                      />
                      {fieldErrors.guaranteeMotorYear && (
                        <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                          {fieldErrors.guaranteeMotorYear}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        Plat Nomor Motor *
                      </label>
                      <input
                        id="booking-field-guaranteeMotorPlate"
                        type="text"
                        placeholder="L 7373 FF"
                        value={guaranteeMotorPlate}
                        onChange={(e) => {
                          setGuaranteeMotorPlate(e.target.value.toUpperCase());
                          clearError("guaranteeMotorPlate");
                        }}
                        className={inputClass("guaranteeMotorPlate", "uppercase")}
                      />
                      {fieldErrors.guaranteeMotorPlate && (
                        <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                          {fieldErrors.guaranteeMotorPlate}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* SECTION 4: CATATAN & PERSETUJUAN */}
                <div className="space-y-4 border-t border-[#d4af37]/20 dark:border-zinc-800 pt-5">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      Catatan Tambahan (Opsional)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Rute tujuan, permintaan khusus, dll..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:border-[#d4af37] dark:focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      id="booking-field-agreeTerms"
                      tabIndex={-1}
                      className={`flex items-start gap-3 cursor-pointer rounded-xl border p-3.5 transition-colors ${
                        fieldErrors.agreeTerms
                          ? "border-rose-500 bg-rose-50 dark:bg-rose-950/30"
                          : "soft-subcard"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={agreeTerms}
                        onChange={(e) => {
                          setAgreeTerms(e.target.checked);
                          clearError("agreeTerms");
                        }}
                        className="mt-0.5 h-4 w-4 accent-[#d4af37] rounded"
                      />
                      <span className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                        Saya menyatakan data dan foto KTP di atas adalah benar
                        milik saya pribadi, serta bersedia menyerahkan{" "}
                        <strong className="text-[#8a6a10] dark:text-amber-300">
                          KTP Asli
                        </strong>{" "}
                        dan{" "}
                        <strong className="text-[#8a6a10] dark:text-amber-300">
                          Motor Jaminan tahun 2019 ke atas
                        </strong>{" "}
                        sebagai syarat sewa di M4H4 Trans.
                      </span>
                    </label>
                    {fieldErrors.agreeTerms && (
                      <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                        {fieldErrors.agreeTerms}
                      </p>
                    )}
                  </div>
                </div>

                {/* Submit Bar */}
                <div className="rounded-2xl border border-[#d4af37]/40 bg-[#d4af37]/10 dark:bg-zinc-950 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                      Total ({totalDays} hari × {formatRupiah(dailyRate)})
                    </p>
                    <p className="text-2xl sm:text-3xl font-extrabold gold-gradient-text">
                      {formatRupiah(totalPrice)}
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="gold-button inline-flex items-center justify-center gap-2 rounded-xl px-8 py-4 text-sm font-bold shadow-md cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Memproses Pesanan...
                      </>
                    ) : (
                      "Sewa Unit"
                    )}
                  </button>
                </div>
              </div>
            </form>

            {/* RIGHT / COMPACT STICKY SUMMARY SIDEBAR (DESKTOP) */}
            <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-[82px] lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto no-scrollbar">
              <div className="luxury-card rounded-2xl overflow-hidden">
                <div className="relative h-44 w-full bg-zinc-900">
                  <Image
                    src={car.imageUrl}
                    alt={car.name}
                    fill
                    sizes="33vw"
                    className="object-cover"
                    priority
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                  <div className="absolute top-3 left-3">
                    <span className="rounded-full bg-black/75 backdrop-blur-md border border-[#d4af37]/40 px-2.5 py-0.5 text-[10px] font-bold text-[#f3d37a]">
                      {car.category}
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-4 right-4">
                    <p className="text-[11px] text-zinc-300 font-medium">
                      {car.brand} • Tahun {car.year}
                    </p>
                    <h2 className="text-lg font-extrabold text-white leading-tight">
                      {car.name}
                    </h2>
                  </div>
                </div>

                <div className="p-4 space-y-3.5">
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl soft-subcard p-2 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                    <div className="flex flex-col items-center gap-0.5 text-center">
                      <Users className="h-3.5 w-3.5 text-[#b88e19] dark:text-amber-400" />
                      <span>{car.seats} Kursi</span>
                    </div>
                    <div className="flex flex-col items-center gap-0.5 text-center border-x border-[#d4af37]/15 dark:border-zinc-800/80 px-1">
                      <Settings2 className="h-3.5 w-3.5 text-[#b88e19] dark:text-amber-400" />
                      <span className="truncate max-w-full">
                        {car.transmission}
                      </span>
                    </div>
                    <div className="flex flex-col items-center gap-0.5 text-center">
                      <Fuel className="h-3.5 w-3.5 text-[#b88e19] dark:text-amber-400" />
                      <span className="truncate max-w-full">{car.fuelType}</span>
                    </div>
                  </div>

                  {/* Live Cost Breakdown */}
                  <div className="border-t border-[#d4af37]/20 dark:border-zinc-800 pt-3 space-y-2 text-xs">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-300">
                      Ringkasan Biaya Sewa
                    </p>
                    <div className="flex justify-between gap-2 text-zinc-600 dark:text-zinc-400">
                      <span>Harga Unit / Hari</span>
                      <span className="font-semibold text-zinc-900 dark:text-white">
                        {formatRupiah(car.pricePerDay)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 text-zinc-600 dark:text-zinc-400">
                      <span>Layanan</span>
                      <span className="font-semibold text-zinc-900 dark:text-white text-right">
                        {withDriver
                          ? `+ Sopir (${formatRupiah(setting.driverFeePerDay)}/hr)`
                          : "Lepas Kunci"}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 text-zinc-600 dark:text-zinc-400">
                      <span>Jadwal Ambil</span>
                      <span className="font-medium text-zinc-800 dark:text-zinc-200 text-right">
                        {formatDateId(startDate)} ({pickupTime})
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 text-zinc-600 dark:text-zinc-400">
                      <span>Jadwal Kembali</span>
                      <span className="font-medium text-zinc-800 dark:text-zinc-200 text-right">
                        {formatDateId(endDate)} ({returnTime})
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 text-zinc-600 dark:text-zinc-400">
                      <span>Durasi Sewa</span>
                      <span className="font-semibold text-zinc-900 dark:text-white">
                        {totalDays} Hari (24 Jam)
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 dark:bg-amber-500/10 px-3.5 py-2.5 flex justify-between items-baseline">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                      Total
                    </span>
                    <span className="text-xl font-extrabold gold-gradient-text">
                      {formatRupiah(totalPrice)}
                    </span>
                  </div>
                </div>
              </div>
            </aside>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
