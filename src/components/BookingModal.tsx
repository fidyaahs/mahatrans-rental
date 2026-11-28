"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  X,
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
import DatePickerInput from "./DatePickerInput";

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
  initialStartDate?: string;
  initialEndDate?: string;
  onClose: () => void;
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
  totalDays: number;
  withDriver: boolean;
  totalPrice: number;
  notes?: string | null;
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
  initialStartDate,
  initialEndDate,
  onClose,
}: BookingModalProps) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerKtpNumber, setCustomerKtpNumber] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [guaranteeMotorBrand, setGuaranteeMotorBrand] = useState("");
  const [guaranteeMotorYear, setGuaranteeMotorYear] = useState("2022");
  const [guaranteeMotorPlate, setGuaranteeMotorPlate] = useState("");
  const [startDate, setStartDate] = useState(initialStartDate || getTodayStr());
  const [endDate, setEndDate] = useState(initialEndDate || getTomorrowStr());
  const [withDriver, setWithDriver] = useState(false);
  const [notes, setNotes] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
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

    if (!startDate) errors.startDate = "Tanggal mulai sewa wajib dipilih.";
    if (!endDate) errors.endDate = "Tanggal selesai sewa wajib dipilih.";
    if (startDate && endDate && endDate < startDate) {
      errors.endDate = "Tanggal selesai harus sama atau setelah tanggal mulai.";
    }

    if (customerName.trim().length < 3) {
      errors.customerName = "Nama lengkap wajib diisi (minimal 3 karakter).";
    }
    if (customerPhone.trim().length < 9) {
      errors.customerPhone = "Nomor WhatsApp aktif wajib diisi.";
    }
    if (!/^\d{16}$/.test(customerKtpNumber.trim())) {
      errors.customerKtpNumber = "NIK KTP wajib 16 digit angka.";
    }
    if (customerAddress.trim().length < 8) {
      errors.customerAddress = "Alamat lengkap wajib diisi.";
    }

    if (guaranteeMotorBrand.trim().length < 3) {
      errors.guaranteeMotorBrand = "Merk & tipe motor jaminan wajib diisi.";
    }
    const yearNum = Number(guaranteeMotorYear);
    if (!guaranteeMotorYear || isNaN(yearNum) || yearNum < 2019) {
      errors.guaranteeMotorYear = "Syarat motor jaminan wajib tahun 2019 ke atas.";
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
          guaranteeMotorBrand,
          guaranteeMotorYear: Number(guaranteeMotorYear),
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
        setServerError(data.error || "Gagal mengirim pesanan. Silakan coba lagi.");
        return;
      }

      setCreatedBooking(data.booking);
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

  // Uses api.whatsapp.com/send so %0A line breaks are 100% preserved across all devices
  function buildWhatsAppUrl(booking: CreatedBooking): string {
    const cleanWa = setting.whatsappNumber.replace(/\D/g, "").replace(/^0/, "62");
    const lines = [
      `Halo Admin *${setting.businessName}*,`,
      `Saya ingin konfirmasi pemesanan sewa mobil dengan rincian berikut:`,
      ``,
      `*DETAIL PEMESANAN*`,
      `• Kode Booking : *${booking.bookingCode}*`,
      `• Unit Mobil : *${booking.car.name}*`,
      `• Layanan : ${booking.withDriver ? "Dengan Sopir" : "Lepas Kunci"}`,
      `• Tanggal Sewa : ${formatDateId(booking.startDate)} - ${formatDateId(booking.endDate)}`,
      `• Durasi : ${booking.totalDays} Hari`,
      `• Total : *${formatRupiah(booking.totalPrice)}*`,
      ``,
      `*DATA PENYEWA*`,
      `• Nama : ${booking.customerName}`,
      `• No. WhatsApp : ${booking.customerPhone}`,
      `• Alamat : ${booking.customerAddress || customerAddress}`,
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

  function inputClass(field: string, extra = ""): string {
    const base =
      "w-full rounded-xl border px-3.5 py-2.5 text-sm transition-colors focus:outline-none";
    if (fieldErrors[field]) {
      return `${base} border-rose-500 bg-rose-50 text-rose-950 placeholder:text-rose-400 focus:border-rose-600 dark:bg-rose-950/35 dark:text-rose-100 dark:placeholder:text-rose-300/60 ${extra}`;
    }
    return `${base} border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-amber-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-amber-400 ${extra}`;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative my-8 w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-amber-500/30 bg-white dark:bg-[#101014] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 px-6 py-4 bg-slate-50 dark:bg-zinc-950/70">
          <div className="flex items-center gap-3">
            <div className="relative h-12 w-16 overflow-hidden rounded-lg border border-slate-300 dark:border-zinc-800 bg-zinc-900">
              <Image
                src={car.imageUrl}
                alt={car.name}
                fill
                sizes="64px"
                className="object-cover"
              />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-amber-700 dark:text-amber-400 font-bold">
                {createdBooking ? "Pemesanan Berhasil" : "Form Sewa Mobil"}
              </p>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {car.name}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-200 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white transition-colors"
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
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 border border-emerald-300 text-emerald-700 dark:bg-emerald-500/15 dark:border-emerald-500/40 dark:text-emerald-400 mb-3">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h4 className="text-xl font-bold text-slate-900 dark:text-white">
                  Booking Anda Telah Terdaftar!
                </h4>
                <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400 max-w-md">
                  Simpan kode booking di bawah ini untuk mengecek status pesanan,
                  lalu klik tombol WhatsApp untuk konfirmasi cepat ke admin.
                </p>
              </div>

              <div className="rounded-xl border border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/5 p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wider font-semibold text-amber-800 dark:text-amber-300/80">
                    Kode Booking Anda
                  </p>
                  <p className="mt-0.5 font-mono text-2xl font-extrabold tracking-widest text-amber-900 dark:text-amber-300">
                    {createdBooking.bookingCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/10"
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

              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/50 p-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-zinc-400">Unit</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {createdBooking.car.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-zinc-400">Jadwal Sewa</span>
                  <span className="font-medium text-slate-800 dark:text-zinc-200">
                    {formatDateId(createdBooking.startDate)} –{" "}
                    {formatDateId(createdBooking.endDate)} ({createdBooking.totalDays} hari)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-zinc-400">Jaminan Motor</span>
                  <span className="font-medium text-slate-800 dark:text-zinc-200">
                    {createdBooking.guaranteeMotorBrand} ({createdBooking.guaranteeMotorYear})
                  </span>
                </div>
                <div className="border-t border-slate-200 dark:border-zinc-800 pt-2.5 flex justify-between items-center">
                  <span className="font-bold text-slate-800 dark:text-zinc-200">
                    Total
                  </span>
                  <span className="text-lg font-extrabold text-amber-700 dark:text-amber-300">
                    {formatRupiah(createdBooking.totalPrice)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 text-xs text-slate-600 dark:text-zinc-400 space-y-1">
                <p className="font-bold text-slate-900 dark:text-zinc-200">
                  Info Pembayaran / DP (Opsional via Transfer):
                </p>
                <p>
                  Bank <strong className="text-slate-900 dark:text-zinc-100">{setting.bankName}</strong> • No. Rekening:{" "}
                  <strong className="text-amber-700 dark:text-amber-300">{setting.bankAccountNumber}</strong> a.n.{" "}
                  <strong className="text-slate-900 dark:text-zinc-100">{setting.bankAccountHolder}</strong>
                </p>
                <p className="pt-1 font-medium text-amber-800 dark:text-amber-300/90">
                  * Harap bawa KTP Asli &amp; Motor Jaminan (tahun 2019 ke atas + STNK) saat serah terima unit.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href={buildWhatsAppUrl(createdBooking)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-500 transition-colors shadow-sm"
                >
                  <MessageCircle className="h-5 w-5" />
                  Konfirmasi via WhatsApp
                </a>
                <Link
                  href={`/cek-pesanan?code=${createdBooking.bookingCode}`}
                  onClick={onClose}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-900 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-zinc-200 hover:border-amber-500"
                >
                  Lihat Status Pesanan
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {/* Requirement Alert */}
              <div className="rounded-xl border border-amber-300 bg-amber-50 dark:border-amber-500/35 dark:bg-amber-500/10 p-3.5 flex gap-3">
                <ShieldAlert className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed text-amber-950 dark:text-amber-100/90">
                  <p className="font-bold text-amber-800 dark:text-amber-300">
                    Persyaratan Wajib M4H4 Trans:
                  </p>
                  <p>
                    Penyewa wajib menyertakan <strong>KTP Asli</strong> dan{" "}
                    <strong>Motor Jaminan keluaran tahun 2019 ke atas</strong> (beserta STNK) saat pengambilan unit.
                  </p>
                </div>
              </div>

              {serverError && (
                <div className="rounded-xl border border-rose-400 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
                  {serverError}
                </div>
              )}

              {/* Dates with Auto Calendar Popup */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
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
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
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

              {/* Service Mode */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setWithDriver(false)}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-bold transition-all cursor-pointer ${
                    !withDriver
                      ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300 shadow-sm"
                      : "border-slate-300 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 text-slate-600 dark:text-zinc-400 hover:border-slate-400 dark:hover:border-zinc-700"
                  }`}
                >
                  <CarIcon className="h-4 w-4" />
                  Lepas Kunci
                </button>
                <button
                  type="button"
                  onClick={() => setWithDriver(true)}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-bold transition-all cursor-pointer ${
                    withDriver
                      ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300 shadow-sm"
                      : "border-slate-300 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 text-slate-600 dark:text-zinc-400 hover:border-slate-400 dark:hover:border-zinc-700"
                  }`}
                >
                  <UserCheck className="h-4 w-4" />
                  + Sopir ({formatRupiah(setting.driverFeePerDay)}/hr)
                </button>
              </div>

              {/* Customer Identity (KTP) */}
              <div className="space-y-3 border-t border-slate-200 dark:border-zinc-800 pt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  1. Data Penyewa (Sesuai KTP)
                </h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">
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
                    <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">
                      No. WhatsApp Aktif *
                    </label>
                    <input
                      id="booking-field-customerPhone"
                      type="tel"
                      placeholder="0812xxxxxxxx"
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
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
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">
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
                        setCustomerKtpNumber(e.target.value.replace(/\D/g, ""));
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
                    <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">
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
              </div>

              {/* Guarantee Motor (2019+) */}
              <div className="space-y-3 border-t border-slate-200 dark:border-zinc-800 pt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  2. Data Motor Jaminan (Wajib Tahun 2019 ke Atas)
                </h4>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">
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
                    <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">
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
                    <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">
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

              {/* Notes */}
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Jam pengambilan, rute tujuan, atau permintaan khusus..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-amber-500 dark:focus:border-amber-400 focus:outline-none"
                />
              </div>

              {/* Terms Checkbox */}
              <div>
                <label
                  id="booking-field-agreeTerms"
                  tabIndex={-1}
                  className={`flex items-start gap-3 cursor-pointer rounded-xl border p-3 transition-colors ${
                    fieldErrors.agreeTerms
                      ? "border-rose-500 bg-rose-50 dark:bg-rose-950/30"
                      : "border-slate-200 dark:border-zinc-800/80 bg-slate-50 dark:bg-zinc-950/60"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => {
                      setAgreeTerms(e.target.checked);
                      clearError("agreeTerms");
                    }}
                    className="mt-0.5 h-4 w-4 accent-amber-600 rounded"
                  />
                  <span className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
                    Saya menyatakan data di atas benar dan bersedia menyerahkan{" "}
                    <strong className="text-amber-800 dark:text-amber-300">KTP Asli</strong> serta{" "}
                    <strong className="text-amber-800 dark:text-amber-300">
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

              {/* Price Summary & Submit */}
              <div className="rounded-xl border border-amber-300 dark:border-amber-500/30 bg-amber-50/60 dark:bg-zinc-950 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                    Total ({totalDays} hari × {formatRupiah(dailyRate)})
                  </p>
                  <p className="text-2xl font-extrabold text-amber-800 dark:text-amber-300">
                    {formatRupiah(totalPrice)}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="gold-button inline-flex items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-sm shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Memproses...
                    </>
                  ) : (
                    "Sewa Unit"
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
