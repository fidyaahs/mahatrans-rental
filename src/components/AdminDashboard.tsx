"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  LogOut,
  Car as CarIcon,
  ClipboardList,
  Settings,
  CalendarDays,
  Plus,
  Trash2,
  Edit3,
  MessageCircle,
  Loader2,
  CheckCircle2,
  ArrowLeft,
  Save,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  FileSpreadsheet,
  FileText,
  Upload,
  Clock,
  Search,
  RotateCcw,
  ScanFace,
  Eye,
} from "lucide-react";
import {
  formatRupiah,
  formatDateId,
  BOOKING_STATUS_META,
} from "@/lib/format";
import {
  downloadMonthlyExcel,
  downloadMonthlyPdf,
} from "@/lib/exportReport";
import { useTheme } from "./ThemeProvider";
import type { CarItem, SettingItem } from "./BookingModal";

interface AdminUser {
  id: string;
  username: string;
  name: string;
}

interface BookingRow {
  id: string;
  bookingCode: string;
  customerName: string;
  customerPhone: string;
  customerKtpNumber: string;
  customerAddress: string;
  ktpImageUrl?: string | null;
  selfieKtpImageUrl?: string | null;
  faceMatchScore?: number | null;
  faceMatchStatus?: string | null;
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
  notes: string | null;
  status: "PENDING" | "CONFIRMED" | "ONGOING" | "COMPLETED" | "CANCELLED";
  createdAt: string;
  car: CarItem;
}

interface StatusPopupInfo {
  bookingCode: string;
  customerName: string;
  carName: string;
  newStatus: string;
}

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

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

const DEFAULT_CAR_FORM = {
  id: "",
  name: "",
  brand: "",
  category: "MPV Keluarga",
  pricePerDay: 350000,
  transmission: "Matic",
  seats: 7,
  fuelType: "Bensin",
  year: 2023,
  plateNumber: "",
  imageUrl: "/images/cars/all-new-xenia.jpg",
  description: "",
  featuresText: "AC Double Blower, Unit Bersih & Wangi, Perawatan Rutin",
  isAvailable: true,
};

function toDateOnlyStr(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export default function AdminDashboard({
  initialAdmin,
}: {
  initialAdmin: AdminUser | null;
}) {
  const { theme, toggleTheme } = useTheme();
  const [admin, setAdmin] = useState<AdminUser | null>(initialAdmin);
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<
    "bookings" | "calendar" | "cars" | "settings"
  >("bookings");
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [cars, setCars] = useState<CarItem[]>([]);
  const [setting, setSetting] = useState<SettingItem | null>(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState("");

  // Unified Month & Year Filter (for both displayed bookings list AND Excel/PDF recap)
  const today = new Date();
  const [recapMonth, setRecapMonth] = useState<string>("ALL");
  const [recapYear, setRecapYear] = useState<string>(
    String(today.getFullYear())
  );

  // Pop-up modal when status is updated
  const [statusPopup, setStatusPopup] = useState<StatusPopupInfo | null>(null);
  const [previewKtpBooking, setPreviewKtpBooking] = useState<BookingRow | null>(
    null
  );

  // Calendar view state
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());
  const [selectedCalDate, setSelectedCalDate] = useState(toDateOnlyStr(today));

  // Car form modal state
  const [showCarForm, setShowCarForm] = useState(false);
  const [carForm, setCarForm] = useState(DEFAULT_CAR_FORM);
  const [savingCar, setSavingCar] = useState(false);

  // Settings form state
  const [savingSettings, setSavingSettings] = useState(false);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  const fetchAllData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [bRes, cRes, sRes] = await Promise.all([
        fetch("/api/bookings"),
        fetch("/api/cars"),
        fetch("/api/settings"),
      ]);
      if (bRes.ok) {
        const bData = await bRes.json();
        setBookings(bData.bookings || []);
      }
      if (cRes.ok) {
        const cData = await cRes.json();
        setCars(cData.cars || []);
      }
      if (sRes.ok) {
        const sData = await sRes.json();
        setSetting(sData.setting || null);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (admin) {
      fetchAllData();
    }
  }, [admin, fetchAllData]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Login gagal");
        return;
      }
      setAdmin(data.admin);
      setPassword("");
    } catch {
      setLoginError("Gagal menghubungi server");
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAdmin(null);
  }

  // Optimistic UI update -> instant 0ms feedback + popup!
  async function handleStatusChange(booking: BookingRow, newStatus: string) {
    const previousStatus = booking.status;
    setBookings((prev) =>
      prev.map((b) =>
        b.id === booking.id
          ? { ...b, status: newStatus as BookingRow["status"] }
          : b
      )
    );
    setStatusPopup({
      bookingCode: booking.bookingCode,
      customerName: booking.customerName,
      carName: booking.car.name,
      newStatus,
    });

    try {
      const res = await fetch(`/api/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        throw new Error("Failed");
      }
    } catch {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === booking.id ? { ...b, status: previousStatus } : b
        )
      );
      setStatusPopup(null);
      showToast("Gagal memperbarui status, silakan coba lagi");
    }
  }

  async function handleTimeChange(
    booking: BookingRow,
    field: "pickupTime" | "returnTime",
    value: string
  ) {
    setBookings((prev) =>
      prev.map((b) => (b.id === booking.id ? { ...b, [field]: value } : b))
    );
    showToast(
      `Jam ${field === "pickupTime" ? "pengambilan" : "pengembalian"} diperbarui ke ${value} WIB`
    );

    await fetch(`/api/bookings/${booking.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
  }

  async function handleDeleteBooking(bookingId: string) {
    if (!confirm("Hapus data pesanan ini secara permanen?")) return;
    const prevBookings = bookings;
    setBookings((prev) => prev.filter((b) => b.id !== bookingId));
    showToast("Pesanan berhasil dihapus");
    const res = await fetch(`/api/bookings/${bookingId}`, { method: "DELETE" });
    if (!res.ok) {
      setBookings(prevBookings);
      showToast("Gagal menghapus pesanan");
    }
  }

  async function handleToggleCarAvailability(car: CarItem) {
    const nextState = !car.isAvailable;
    setCars((prev) =>
      prev.map((c) =>
        c.id === car.id ? { ...c, isAvailable: nextState } : c
      )
    );
    showToast(
      `${car.name} ditandai ${nextState ? "Tersedia" : "Tidak Tersedia"}`
    );

    const res = await fetch(`/api/cars/${car.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: nextState }),
    });
    if (!res.ok) {
      setCars((prev) =>
        prev.map((c) =>
          c.id === car.id ? { ...c, isAvailable: !nextState } : c
        )
      );
    }
  }

  function openAddCar() {
    setCarForm(DEFAULT_CAR_FORM);
    setShowCarForm(true);
  }

  function handleCarImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Harap pilih file gambar (JPG, PNG, atau WEBP).");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const maxW = 960;
        const maxH = 600;
        let w = img.width;
        let h = img.height;
        if (w > maxW || h > maxH) {
          const ratio = Math.min(maxW / w, maxH / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.82);
          setCarForm((prev) => ({ ...prev, imageUrl: compressedDataUrl }));
          showToast("Foto mobil berhasil dimuat!");
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function openEditCar(car: CarItem) {
    setCarForm({
      id: car.id,
      name: car.name,
      brand: car.brand,
      category: car.category,
      pricePerDay: car.pricePerDay,
      transmission: car.transmission,
      seats: car.seats,
      fuelType: car.fuelType,
      year: car.year,
      plateNumber: car.plateNumber || "",
      imageUrl: car.imageUrl,
      description: car.description,
      featuresText: car.features.join(", "),
      isAvailable: car.isAvailable,
    });
    setShowCarForm(true);
  }

  async function handleSaveCar(e: React.FormEvent) {
    e.preventDefault();
    setSavingCar(true);
    try {
      const payload = {
        name: carForm.name,
        brand: carForm.brand,
        category: carForm.category,
        pricePerDay: Number(carForm.pricePerDay),
        transmission: carForm.transmission,
        seats: Number(carForm.seats),
        fuelType: carForm.fuelType,
        year: Number(carForm.year),
        plateNumber: carForm.plateNumber || null,
        imageUrl: carForm.imageUrl,
        description: carForm.description,
        features: carForm.featuresText
          .split(",")
          .map((f) => f.trim())
          .filter(Boolean),
        isAvailable: carForm.isAvailable,
      };

      const isEdit = Boolean(carForm.id);
      const res = await fetch(isEdit ? `/api/cars/${carForm.id}` : "/api/cars", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        await fetchAllData();
        setShowCarForm(false);
        showToast(isEdit ? "Data mobil diperbarui" : "Mobil baru ditambahkan");
      } else {
        const d = await res.json();
        alert(d.error || "Gagal menyimpan data mobil");
      }
    } finally {
      setSavingCar(false);
    }
  }

  async function handleDeleteCar(car: CarItem) {
    if (!confirm(`Hapus ${car.name} dari daftar armada?`)) return;
    const res = await fetch(`/api/cars/${car.id}`, { method: "DELETE" });
    if (res.ok) {
      setCars((prev) => prev.filter((c) => c.id !== car.id));
      showToast("Armada dihapus");
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!setting) return;
    setSavingSettings(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(setting),
      });
      if (res.ok) {
        showToast("Pengaturan rental berhasil disimpan!");
      }
    } finally {
      setSavingSettings(false);
    }
  }

  // Unified Month & Year Filtered Bookings (used by list AND Excel/PDF export)
  const recapBookings = useMemo(() => {
    return bookings.filter((b) => {
      const startDt = new Date(b.startDate);
      const endDt = new Date(b.endDate);

      const matchYear =
        recapYear === "ALL" ||
        String(startDt.getFullYear()) === recapYear ||
        String(endDt.getFullYear()) === recapYear;

      const matchMonth =
        recapMonth === "ALL" ||
        String(startDt.getMonth()) === recapMonth ||
        String(endDt.getMonth()) === recapMonth;

      return matchYear && matchMonth;
    });
  }, [bookings, recapMonth, recapYear]);

  const recapPeriodLabel = useMemo(() => {
    if (recapMonth === "ALL" && recapYear === "ALL") return "Semua Periode";
    if (recapMonth === "ALL") return `Semua Bulan ${recapYear}`;
    if (recapYear === "ALL") return `Bulan ${MONTH_NAMES[Number(recapMonth)]}`;
    return `${MONTH_NAMES[Number(recapMonth)]} ${recapYear}`;
  }, [recapMonth, recapYear]);

  const recapRevenue = useMemo(() => {
    return recapBookings
      .filter((b) => ["CONFIRMED", "ONGOING", "COMPLETED"].includes(b.status))
      .reduce((acc, b) => acc + b.totalPrice, 0);
  }, [recapBookings]);

  // Calendar bookings map (excluding CANCELLED)
  const activeBookingsForCalendar = useMemo(
    () => bookings.filter((b) => b.status !== "CANCELLED"),
    [bookings]
  );

  function getBookingsOnDate(isoDate: string): BookingRow[] {
    return activeBookingsForCalendar.filter((b) => {
      const start = toDateOnlyStr(b.startDate);
      const end = toDateOnlyStr(b.endDate);
      return isoDate >= start && isoDate <= end;
    });
  }

  const selectedDateBookings = useMemo(
    () => getBookingsOnDate(selectedCalDate),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedCalDate, activeBookingsForCalendar]
  );

  const firstDayOfCalMonth = new Date(calYear, calMonth, 1).getDay();
  const daysInCalMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const calendarCells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfCalMonth; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInCalMonth; d++) calendarCells.push(d);

  const fieldInputCls =
    "w-full rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-[#faf8f3] dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white focus:border-[#d4af37] focus:outline-none";

  // LOGIN SCREEN
  if (!admin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f1ec] dark:bg-[#09090b] p-4 transition-colors">
        <div className="luxury-card w-full max-w-md rounded-2xl p-8 space-y-6">
          <div className="flex flex-col items-center text-center">
            <div className="relative h-16 w-16 overflow-hidden rounded-2xl border border-[#d4af37]/45 bg-zinc-900 mb-3">
              <Image
                src="/images/logo-m4h4.jpg"
                alt="M4H4 Trans"
                fill
                sizes="64px"
                className="object-cover"
              />
            </div>
            <h1 className="font-[var(--font-outfit)] text-2xl font-extrabold gold-gradient-text">
              Admin M4H4 Trans
            </h1>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              Masuk untuk mengelola armada, pesanan sewa, &amp; kalender jadwal.
            </p>
          </div>

          {loginError && (
            <div className="rounded-xl border border-rose-400 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Username
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={fieldInputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={fieldInputCls}
              />
            </div>
            <button
              type="submit"
              disabled={loginLoading}
              className="gold-button w-full rounded-xl py-3 text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loginLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memeriksa...
                </>
              ) : (
                "Masuk Dashboard"
              )}
            </button>
          </form>

          <div className="pt-2 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400 hover:text-[#9e7812] dark:hover:text-amber-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali ke Halaman Customer
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // COMPUTED METRICS
  const pendingCount = bookings.filter((b) => b.status === "PENDING").length;
  const ongoingCount = bookings.filter((b) => b.status === "ONGOING").length;
  const totalRevenue = bookings
    .filter((b) => ["CONFIRMED", "ONGOING", "COMPLETED"].includes(b.status))
    .reduce((acc, b) => acc + b.totalPrice, 0);

  // Search + Month/Year Filtered Bookings (before status filter, so status pills can show accurate counts)
  const searchedAndMonthBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return recapBookings;
    return recapBookings.filter(
      (b) =>
        b.bookingCode.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.customerPhone.toLowerCase().includes(q) ||
        b.customerKtpNumber.toLowerCase().includes(q) ||
        b.car.name.toLowerCase().includes(q) ||
        b.guaranteeMotorBrand.toLowerCase().includes(q) ||
        b.guaranteeMotorPlate.toLowerCase().includes(q)
    );
  }, [recapBookings, searchQuery]);

  const filteredBookings = useMemo(() => {
    if (statusFilter === "ALL") return searchedAndMonthBookings;
    return searchedAndMonthBookings.filter((b) => b.status === statusFilter);
  }, [searchedAndMonthBookings, statusFilter]);

  const hasActiveBookingFilter =
    searchQuery.trim() !== "" ||
    recapMonth !== "ALL" ||
    statusFilter !== "ALL";

  return (
    <div className="min-h-screen bg-[#f3f1ec] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 transition-colors">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#d4af37]/20 bg-[#f3f1ec]/90 dark:bg-[#09090b]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-6 sm:py-3.5 lg:px-8">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="relative h-9 w-9 sm:h-10 sm:w-10 shrink-0 overflow-hidden rounded-xl border border-[#d4af37]/45 bg-zinc-900">
              <Image
                src="/images/logo-m4h4.jpg"
                alt="M4H4 Trans"
                fill
                sizes="40px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-[var(--font-outfit)] text-sm sm:text-base font-extrabold gold-gradient-text leading-tight truncate">
                ADMIN M4H4 TRANS
              </h1>
              <p className="text-[10px] sm:text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                Halo, {admin.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-[#ebe7dd]/70 dark:bg-zinc-900 px-2.5 sm:px-3 text-xs font-semibold text-zinc-800 dark:text-zinc-300 hover:border-[#d4af37] cursor-pointer"
              title="Ganti Tema"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#f3d37a] shrink-0" />
                  <span className="hidden sm:inline">Terang</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#9e7812] shrink-0" />
                  <span className="hidden sm:inline">Gelap</span>
                </>
              )}
            </button>
            <Link
              href="/"
              className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-[#ebe7dd]/70 dark:bg-transparent px-2.5 sm:px-3 text-xs font-semibold text-zinc-800 dark:text-zinc-300 hover:border-[#d4af37]"
            >
              <span className="sm:hidden">Web</span>
              <span className="hidden sm:inline">Lihat Website</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-400/40 bg-rose-500/10 px-2.5 sm:px-3 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-[#faf8f3] dark:bg-zinc-900 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-300 shadow-2xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-7xl px-3.5 py-6 sm:px-6 sm:py-8 lg:px-8 space-y-6 sm:space-y-8">
        {/* Stats Cards — 2x2 grid on mobile, 4 columns on desktop with smooth staggered entrance */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div
            style={{ animationDelay: "0ms" }}
            className="animate-fade-up luxury-card rounded-2xl p-4 sm:p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#d4af37]/45"
          >
            <p className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Total Pesanan
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white">
              {bookings.length}
            </p>
          </div>
          <div
            style={{ animationDelay: "60ms" }}
            className="animate-fade-up luxury-card rounded-2xl p-4 sm:p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#d4af37]/45"
          >
            <p className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Menunggu Konfirmasi
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-extrabold gold-gradient-text">
              {pendingCount}
            </p>
          </div>
          <div
            style={{ animationDelay: "120ms" }}
            className="animate-fade-up luxury-card rounded-2xl p-4 sm:p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#d4af37]/45"
          >
            <p className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Sedang Disewa
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {ongoingCount}
            </p>
          </div>
          <div
            style={{ animationDelay: "180ms" }}
            className="animate-fade-up luxury-card rounded-2xl p-4 sm:p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#d4af37]/45"
          >
            <p className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Total Pendapatan
            </p>
            <p className="mt-1 text-base sm:text-2xl font-extrabold gold-gradient-text truncate">
              {formatRupiah(totalRevenue)}
            </p>
          </div>
        </div>

        {/* Navigation Tabs — 2x2 grid on mobile, row on desktop */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 border-b border-[#d4af37]/20 dark:border-zinc-800 pb-4">
          <button
            type="button"
            onClick={() => setActiveTab("bookings")}
            className={`inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === "bookings"
                ? "gold-button shadow-sm"
                : "border border-[#d4af37]/25 dark:border-zinc-800 bg-[#ebe7dd]/70 dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-300 hover:border-[#d4af37]"
            }`}
          >
            <ClipboardList className="h-4 w-4 shrink-0" />
            <span className="truncate">Pesanan ({bookings.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("calendar")}
            className={`inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === "calendar"
                ? "gold-button shadow-sm"
                : "border border-[#d4af37]/25 dark:border-zinc-800 bg-[#ebe7dd]/70 dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-300 hover:border-[#d4af37]"
            }`}
          >
            <CalendarDays className="h-4 w-4 shrink-0" />
            <span className="truncate">Kalender Jadwal</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("cars")}
            className={`inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === "cars"
                ? "gold-button shadow-sm"
                : "border border-[#d4af37]/25 dark:border-zinc-800 bg-[#ebe7dd]/70 dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-300 hover:border-[#d4af37]"
            }`}
          >
            <CarIcon className="h-4 w-4 shrink-0" />
            <span className="truncate">Armada ({cars.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === "settings"
                ? "gold-button shadow-sm"
                : "border border-[#d4af37]/25 dark:border-zinc-800 bg-[#ebe7dd]/70 dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-300 hover:border-[#d4af37]"
            }`}
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span className="truncate">Pengaturan</span>
          </button>
        </div>

        {loadingData ? (
          <div className="flex items-center justify-center py-20 text-zinc-500 dark:text-zinc-400 gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-[#d4af37]" />
            Memuat data dari database...
          </div>
        ) : activeTab === "bookings" ? (
          <div className="animate-fade-up space-y-5">
            {/* UNIFIED FILTER (SEARCH + MONTH/YEAR) & MONTHLY RECAP EXPORT BAR */}
            <div className="luxury-card rounded-2xl p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                    Filter Pesanan &amp; Rekap Bulanan (Excel &amp; PDF)
                  </h2>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    Periode <strong>{recapPeriodLabel}</strong>:{" "}
                    <strong>{recapBookings.length} pesanan</strong> • Pendapatan:{" "}
                    <strong className="text-[#9e7812] dark:text-amber-300">
                      {formatRupiah(recapRevenue)}
                    </strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Month Select — filters both the list below AND Excel/PDF export */}
                  <div className="relative">
                    <select
                      value={recapMonth}
                      onChange={(e) => setRecapMonth(e.target.value)}
                      className="appearance-none rounded-xl border border-[#d4af37]/30 dark:border-zinc-700 bg-[#faf8f3] dark:bg-zinc-950 pl-3.5 pr-9 py-2 text-xs font-semibold text-zinc-800 dark:text-white focus:border-[#d4af37] focus:outline-none cursor-pointer"
                    >
                      <option
                        value="ALL"
                        className="bg-[#faf8f3] text-zinc-900 dark:bg-zinc-900 dark:text-white"
                      >
                        Semua Bulan
                      </option>
                      {MONTH_NAMES.map((mName, idx) => (
                        <option
                          key={mName}
                          value={String(idx)}
                          className="bg-[#faf8f3] text-zinc-900 dark:bg-zinc-900 dark:text-white"
                        >
                          {mName}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                  </div>

                  {/* Year Select */}
                  <div className="relative">
                    <select
                      value={recapYear}
                      onChange={(e) => setRecapYear(e.target.value)}
                      className="appearance-none rounded-xl border border-[#d4af37]/30 dark:border-zinc-700 bg-[#faf8f3] dark:bg-zinc-950 pl-3.5 pr-9 py-2 text-xs font-semibold text-zinc-800 dark:text-white focus:border-[#d4af37] focus:outline-none cursor-pointer"
                    >
                      <option
                        value="ALL"
                        className="bg-[#faf8f3] text-zinc-900 dark:bg-zinc-900 dark:text-white"
                      >
                        Semua Tahun
                      </option>
                      {["2025", "2026", "2027"].map((yr) => (
                        <option
                          key={yr}
                          value={yr}
                          className="bg-[#faf8f3] text-zinc-900 dark:bg-zinc-900 dark:text-white"
                        >
                          {yr}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                  </div>

                  {/* Download Excel Button */}
                  <button
                    type="button"
                    onClick={() => {
                      downloadMonthlyExcel(filteredBookings, recapPeriodLabel);
                      showToast(`Rekap Excel (${recapPeriodLabel}) berhasil diunduh!`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition-colors shadow-sm cursor-pointer"
                  >
                    <FileSpreadsheet className="h-4 w-4 shrink-0" />
                    <span>Download Excel (.xlsx)</span>
                  </button>

                  {/* Download PDF Button */}
                  <button
                    type="button"
                    onClick={() => {
                      downloadMonthlyPdf(filteredBookings, recapPeriodLabel);
                      showToast(`Rekap PDF (${recapPeriodLabel}) berhasil diunduh!`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-500 transition-colors shadow-sm cursor-pointer"
                  >
                    <FileText className="h-4 w-4 shrink-0" />
                    <span>Download PDF (.pdf)</span>
                  </button>
                </div>
              </div>

              {/* Search Box by Customer Name, Booking Code, WA, Car, or Plate */}
              <div className="pt-3 border-t border-[#d4af37]/20 dark:border-zinc-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#b88e19] dark:text-amber-400" />
                  <input
                    type="text"
                    placeholder="Cari nama penyewa, kode booking (M4H4-...), no. WA, atau nama mobil..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-[#faf8f3] dark:bg-zinc-950 pl-10 pr-10 py-2.5 text-xs sm:text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-[#d4af37] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                      aria-label="Hapus pencarian"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {hasActiveBookingFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setRecapMonth("ALL");
                      setStatusFilter("ALL");
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/35 bg-[#ebe7dd]/80 dark:bg-zinc-900 px-4 py-2.5 text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-[#d4af37] cursor-pointer shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Filter
                  </button>
                )}
              </div>
            </div>

            {/* Status Filters with Live Counts */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {["ALL", "PENDING", "CONFIRMED", "ONGOING", "COMPLETED", "CANCELLED"].map(
                  (st) => {
                    const count =
                      st === "ALL"
                        ? searchedAndMonthBookings.length
                        : searchedAndMonthBookings.filter((b) => b.status === st)
                            .length;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                          statusFilter === st
                            ? "border-[#d4af37] bg-[#d4af37]/20 text-zinc-900 dark:text-amber-300"
                            : "border-[#d4af37]/25 dark:border-zinc-800 bg-[#ebe7dd]/70 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                        }`}
                      >
                        {st === "ALL"
                          ? `Semua (${count})`
                          : `${BOOKING_STATUS_META[st]?.label || st} (${count})`}
                      </button>
                    );
                  }
                )}
              </div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                Menampilkan <strong>{filteredBookings.length}</strong> dari{" "}
                <strong>{bookings.length}</strong> total pesanan
              </span>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="luxury-card rounded-2xl p-12 text-center text-zinc-500 dark:text-zinc-400">
                Belum ada pesanan sewa pada kategori ini.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBookings.map((b, idx) => {
                  const meta =
                    BOOKING_STATUS_META[b.status] || BOOKING_STATUS_META.PENDING;
                  const cleanPhone = b.customerPhone
                    .replace(/\D/g, "")
                    .replace(/^0/, "62");
                  const pickT = b.pickupTime || "09:00";
                  const retT = b.returnTime || "09:00";
                  return (
                    <div
                      key={b.id}
                      style={{ animationDelay: `${Math.min(idx * 55, 280)}ms` }}
                      className="animate-fade-up luxury-card rounded-2xl p-5 flex flex-col lg:flex-row gap-5 justify-between transition-all duration-300 hover:-translate-y-0.5 hover:border-[#d4af37]/45"
                    >
                      <div className="space-y-2.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-sm font-bold text-[#9e7812] dark:text-amber-300">
                            {b.bookingCode}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.colorClass}`}
                          >
                            {meta.label}
                          </span>
                          <span className="text-xs text-zinc-500">
                            {formatDateId(b.createdAt)}
                          </span>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3 text-xs pt-1">
                          <div className="space-y-1">
                            <p className="text-zinc-500 uppercase font-semibold">
                              Penyewa
                            </p>
                            <p className="text-sm font-bold text-zinc-900 dark:text-white">
                              {b.customerName}
                            </p>
                            <p className="text-zinc-700 dark:text-zinc-300">
                              WA: {b.customerPhone}
                            </p>
                            <p className="font-mono text-zinc-600 dark:text-zinc-400">
                              NIK: {b.customerKtpNumber}
                            </p>
                            <p className="text-zinc-600 dark:text-zinc-400">
                              {b.customerAddress}
                            </p>
                            {typeof b.faceMatchScore === "number" && (
                              <div className="pt-1 flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                                  <ScanFace className="h-3 w-3" />
                                  Wajah KTP Cocok ({b.faceMatchScore}%)
                                </span>
                                {(b.ktpImageUrl || b.selfieKtpImageUrl) && (
                                  <button
                                    type="button"
                                    onClick={() => setPreviewKtpBooking(b)}
                                    className="inline-flex items-center gap-1 rounded-full border border-[#d4af37]/45 bg-[#d4af37]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#8a6a10] dark:text-amber-300 hover:bg-[#d4af37]/25 cursor-pointer"
                                  >
                                    <Eye className="h-3 w-3" />
                                    Lihat KTP &amp; Selfie
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="space-y-1">
                            <p className="text-zinc-500 uppercase font-semibold">
                              Armada &amp; Jadwal (24 Jam)
                            </p>
                            <p className="text-sm font-bold text-[#9e7812] dark:text-amber-200">
                              {b.car.name}
                            </p>
                            <p className="text-zinc-700 dark:text-zinc-300">
                              {formatDateId(b.startDate)} – {formatDateId(b.endDate)}
                            </p>
                            <p className="inline-flex items-center gap-1.5 font-semibold text-[#9e7812] dark:text-amber-300">
                              <Clock className="h-3.5 w-3.5 shrink-0" />
                              Ambil {pickT} WIB • Kembali {retT} WIB
                            </p>
                            <p className="text-zinc-600 dark:text-zinc-400">
                              {b.totalDays} hari •{" "}
                              {b.withDriver ? "Dengan Sopir" : "Lepas Kunci"}
                            </p>
                            <p className="text-base font-extrabold gold-gradient-text pt-1">
                              {formatRupiah(b.totalPrice)}
                            </p>
                          </div>

                          <div className="space-y-1">
                            <p className="text-zinc-500 uppercase font-semibold">
                              Motor Jaminan (2019+)
                            </p>
                            <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                              {b.guaranteeMotorBrand} ({b.guaranteeMotorYear})
                            </p>
                            <p className="font-mono text-zinc-700 dark:text-zinc-300">
                              Plat: {b.guaranteeMotorPlate}
                            </p>
                            {b.notes && (
                              <p className="text-zinc-500 dark:text-zinc-400 italic pt-1">
                                Catatan: {b.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Admin Actions */}
                      <div className="flex flex-col justify-between gap-3 lg:w-64 border-t lg:border-t-0 lg:border-l border-[#d4af37]/20 dark:border-zinc-800 pt-4 lg:pt-0 lg:pl-5">
                        <div className="space-y-2.5">
                          <div>
                            <label className="block text-[11px] uppercase text-zinc-500 mb-1 font-semibold">
                              Ubah Status
                            </label>
                            <div className="relative">
                              <select
                                value={b.status}
                                onChange={(e) => handleStatusChange(b, e.target.value)}
                                className="w-full appearance-none rounded-xl border border-[#d4af37]/30 dark:border-zinc-700 bg-[#faf8f3] dark:bg-zinc-950 pl-3.5 pr-10 py-2 text-xs font-semibold text-zinc-900 dark:text-white focus:border-[#d4af37] focus:outline-none cursor-pointer"
                              >
                                <option
                                  value="PENDING"
                                  className="bg-[#faf8f3] text-zinc-900 dark:bg-zinc-900 dark:text-white"
                                >
                                  Menunggu Konfirmasi
                                </option>
                                <option
                                  value="CONFIRMED"
                                  className="bg-[#faf8f3] text-zinc-900 dark:bg-zinc-900 dark:text-white"
                                >
                                  Dikonfirmasi
                                </option>
                                <option
                                  value="ONGOING"
                                  className="bg-[#faf8f3] text-zinc-900 dark:bg-zinc-900 dark:text-white"
                                >
                                  Sedang Disewa
                                </option>
                                <option
                                  value="COMPLETED"
                                  className="bg-[#faf8f3] text-zinc-900 dark:bg-zinc-900 dark:text-white"
                                >
                                  Selesai
                                </option>
                                <option
                                  value="CANCELLED"
                                  className="bg-[#faf8f3] text-zinc-900 dark:bg-zinc-900 dark:text-white"
                                >
                                  Dibatalkan
                                </option>
                              </select>
                              <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                            </div>
                          </div>

                          {/* Editable Pickup & Return Time for Admin */}
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] uppercase text-zinc-500 mb-1 font-semibold">
                                Jam Ambil
                              </label>
                              <div className="relative">
                                <select
                                  value={pickT}
                                  onChange={(e) =>
                                    handleTimeChange(b, "pickupTime", e.target.value)
                                  }
                                  className="w-full appearance-none rounded-lg border border-[#d4af37]/30 dark:border-zinc-700 bg-[#faf8f3] dark:bg-zinc-950 pl-2.5 pr-7 py-1.5 text-[11px] font-semibold text-zinc-900 dark:text-white focus:border-[#d4af37] focus:outline-none cursor-pointer"
                                >
                                  {TIME_SLOTS.map((t) => (
                                    <option
                                      key={`adm-p-${t}`}
                                      value={t}
                                      className="bg-[#faf8f3] text-zinc-900 dark:bg-zinc-900 dark:text-white"
                                    >
                                      {t} WIB
                                    </option>
                                  ))}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[10px] uppercase text-zinc-500 mb-1 font-semibold">
                                Jam Kembali
                              </label>
                              <div className="relative">
                                <select
                                  value={retT}
                                  onChange={(e) =>
                                    handleTimeChange(b, "returnTime", e.target.value)
                                  }
                                  className="w-full appearance-none rounded-lg border border-[#d4af37]/30 dark:border-zinc-700 bg-[#faf8f3] dark:bg-zinc-950 pl-2.5 pr-7 py-1.5 text-[11px] font-semibold text-zinc-900 dark:text-white focus:border-[#d4af37] focus:outline-none cursor-pointer"
                                >
                                  {TIME_SLOTS.map((t) => (
                                    <option
                                      key={`adm-r-${t}`}
                                      value={t}
                                      className="bg-[#faf8f3] text-zinc-900 dark:bg-zinc-900 dark:text-white"
                                    >
                                      {t} WIB
                                    </option>
                                  ))}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <a
                            href={`https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(
                              `Halo Kak ${b.customerName},\nKami dari Admin *M4H4 Trans* ingin mengonfirmasi pesanan sewa mobil Anda:\n\n• Kode Booking: *${b.bookingCode}*\n• Unit: *${b.car.name}*\n• Tanggal: ${formatDateId(b.startDate)} - ${formatDateId(b.endDate)}\n• Jam Ambil & Kembali: ${pickT} WIB - ${retT} WIB\n• Status: *${meta.label}*`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/25"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            Chat WA
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteBooking(b.id)}
                            className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-2 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                            title="Hapus Pesanan"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === "calendar" ? (
          /* CALENDAR SCHEDULE VIEW FOR ADMIN */
          <div className="animate-fade-up grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8 luxury-card rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
                    {MONTH_NAMES[calMonth]} {calYear}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Klik tanggal untuk melihat detail unit yang disewa.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      setCalYear(now.getFullYear());
                      setCalMonth(now.getMonth());
                      setSelectedCalDate(toDateOnlyStr(now));
                    }}
                    className="rounded-lg border border-[#d4af37]/30 dark:border-zinc-700 bg-[#ebe7dd]/70 dark:bg-transparent px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-300 hover:border-[#d4af37] cursor-pointer"
                  >
                    Hari Ini
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (calMonth === 0) {
                        setCalMonth(11);
                        setCalYear((y) => y - 1);
                      } else {
                        setCalMonth((m) => m - 1);
                      }
                    }}
                    className="rounded-lg border border-[#d4af37]/30 dark:border-zinc-700 bg-[#ebe7dd]/70 dark:bg-transparent p-1.5 text-zinc-800 dark:text-zinc-300 hover:border-[#d4af37] cursor-pointer"
                    aria-label="Bulan sebelumnya"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (calMonth === 11) {
                        setCalMonth(0);
                        setCalYear((y) => y + 1);
                      } else {
                        setCalMonth((m) => m + 1);
                      }
                    }}
                    className="rounded-lg border border-[#d4af37]/30 dark:border-zinc-700 bg-[#ebe7dd]/70 dark:bg-transparent p-1.5 text-zinc-800 dark:text-zinc-300 hover:border-[#d4af37] cursor-pointer"
                    aria-label="Bulan berikutnya"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Day Names */}
              <div className="grid grid-cols-7 gap-1 sm:gap-1.5 mb-2 text-center">
                {DAY_NAMES.map((dn) => (
                  <div
                    key={dn}
                    className="text-[11px] sm:text-xs font-bold uppercase text-zinc-500 dark:text-zinc-400 py-1"
                  >
                    {dn}
                  </div>
                ))}
              </div>

              {/* Calendar Grid — Square on Mobile, Full Detail Card on Desktop */}
              <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                {calendarCells.map((day, idx) => {
                  if (!day) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="aspect-square sm:aspect-auto sm:min-h-[84px]"
                      />
                    );
                  }
                  const iso = `${calYear}-${String(calMonth + 1).padStart(
                    2,
                    "0"
                  )}-${String(day).padStart(2, "0")}`;
                  const dayBookings = getBookingsOnDate(iso);
                  const isSelected = selectedCalDate === iso;
                  const isToday = iso === toDateOnlyStr(today);

                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setSelectedCalDate(iso)}
                      className={`aspect-square sm:aspect-auto sm:min-h-[84px] overflow-hidden rounded-xl border p-1 sm:p-1.5 text-left flex flex-col justify-between sm:justify-start gap-0.5 sm:gap-1 transition-all cursor-pointer ${
                        isSelected
                          ? "border-[#d4af37] bg-[#d4af37]/20 ring-2 ring-[#d4af37]/35"
                          : "soft-subcard hover:border-[#d4af37]/50"
                      }`}
                    >
                      <div className="flex items-center justify-center sm:justify-between w-full">
                        <span
                          className={`text-xs font-bold px-1.5 py-0.5 rounded-md leading-none ${
                            isToday
                              ? "gold-button"
                              : "text-zinc-800 dark:text-zinc-200"
                          }`}
                        >
                          {day}
                        </span>
                        {dayBookings.length > 0 && (
                          <span className="hidden sm:inline text-[10px] font-bold text-[#9e7812] dark:text-amber-300 whitespace-nowrap">
                            {dayBookings.length} unit
                          </span>
                        )}
                      </div>

                      {/* Mobile compact indicator dots + count (no overflowing text!) */}
                      {dayBookings.length > 0 && (
                        <div className="flex sm:hidden items-center justify-center gap-0.5 pb-0.5">
                          {dayBookings.slice(0, 3).map((bk) => {
                            const dotColor =
                              bk.status === "ONGOING"
                                ? "bg-emerald-500"
                                : bk.status === "CONFIRMED"
                                ? "bg-sky-500"
                                : bk.status === "COMPLETED"
                                ? "bg-zinc-400"
                                : "bg-[#d4af37]";
                            return (
                              <span
                                key={bk.id}
                                className={`h-1.5 w-1.5 rounded-full ${dotColor}`}
                              />
                            );
                          })}
                        </div>
                      )}

                      {/* Desktop car chips */}
                      <div className="hidden sm:block space-y-0.5 overflow-hidden w-full">
                        {dayBookings.slice(0, 2).map((bk) => {
                          const chipColor =
                            bk.status === "ONGOING"
                              ? "bg-emerald-500/20 text-emerald-900 dark:text-emerald-200"
                              : bk.status === "CONFIRMED"
                              ? "bg-sky-500/20 text-sky-900 dark:text-sky-200"
                              : bk.status === "COMPLETED"
                              ? "bg-zinc-400/30 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-200"
                              : "bg-[#d4af37]/25 text-zinc-900 dark:text-amber-200";
                          return (
                            <div
                              key={bk.id}
                              className={`truncate rounded px-1 py-0.5 text-[10px] font-semibold ${chipColor}`}
                            >
                              {bk.car.name.replace(
                                /^(Toyota|Daihatsu|Honda|Mitsubishi|Suzuki)\s+/i,
                                ""
                              )}
                            </div>
                          );
                        })}
                        {dayBookings.length > 2 && (
                          <div className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 px-1 truncate">
                            +{dayBookings.length - 2} lainnya
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="mt-4 pt-4 border-t border-[#d4af37]/20 dark:border-zinc-800 flex flex-wrap gap-3 text-[11px] text-zinc-600 dark:text-zinc-400">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#d4af37]" /> Menunggu
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Dikonfirmasi
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Sedang Disewa
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-zinc-400" /> Selesai
                </span>
              </div>
            </div>

            {/* Selected Date Detail Side Panel */}
            <div
              key={selectedCalDate}
              className="animate-fade-up lg:col-span-4 luxury-card rounded-2xl p-5 space-y-4 h-fit"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-300">
                  Unit Disewa Pada Tanggal
                </p>
                <h3 className="text-lg font-extrabold text-zinc-900 dark:text-white mt-0.5">
                  {formatDateId(selectedCalDate)}
                </h3>
              </div>

              {selectedDateBookings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#d4af37]/30 dark:border-zinc-700 p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                  Tidak ada jadwal sewa pada tanggal ini. Semua unit kosong.
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedDateBookings.map((b) => {
                    const meta =
                      BOOKING_STATUS_META[b.status] || BOOKING_STATUS_META.PENDING;
                    const cleanPhone = b.customerPhone
                      .replace(/\D/g, "")
                      .replace(/^0/, "62");
                    return (
                      <div
                        key={b.id}
                        className="rounded-xl soft-subcard p-3.5 space-y-2 transition-all duration-200 hover:border-[#d4af37]/45"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-zinc-900 dark:text-white">
                            {b.car.name}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.colorClass}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <div className="text-xs text-zinc-600 dark:text-zinc-400 space-y-0.5">
                          <p>
                            Penyewa:{" "}
                            <strong className="text-zinc-900 dark:text-zinc-200">
                              {b.customerName}
                            </strong>
                          </p>
                          <p className="font-mono text-[11px] font-bold text-[#9e7812] dark:text-amber-300">
                            {b.bookingCode}
                          </p>
                          <p>
                            {formatDateId(b.startDate)} – {formatDateId(b.endDate)}
                          </p>
                          <p className="inline-flex items-center gap-1 font-semibold text-[#9e7812] dark:text-amber-300">
                            <Clock className="h-3 w-3 shrink-0" />
                            Ambil {b.pickupTime || "09:00"} WIB • Kembali{" "}
                            {b.returnTime || "09:00"} WIB
                          </p>
                          <p>
                            Jaminan: {b.guaranteeMotorBrand} ({b.guaranteeMotorYear})
                          </p>
                        </div>
                        <a
                          href={`https://api.whatsapp.com/send?phone=${cleanPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline pt-1"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Hubungi via WhatsApp
                        </a>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : activeTab === "cars" ? (
          <div className="animate-fade-up space-y-5">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
                Daftar Armada Mobil
              </h2>
              <button
                type="button"
                onClick={openAddCar}
                className="gold-button inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs cursor-pointer shadow-sm"
              >
                <Plus className="h-4 w-4" />
                Tambah Mobil Baru
              </button>
            </div>

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {cars.map((car, idx) => (
                <div
                  key={car.id}
                  style={{ animationDelay: `${(idx % 3) * 75}ms` }}
                  className="animate-fade-up luxury-card group rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/50 hover:shadow-xl"
                >
                  <div className="relative aspect-[16/9] bg-zinc-900 overflow-hidden">
                    <Image
                      src={car.imageUrl}
                      alt={car.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#9e7812] dark:text-amber-300 font-bold">
                          {car.category}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleCarAvailability(car)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border cursor-pointer ${
                            car.isAvailable
                              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-800 dark:text-emerald-300"
                              : "bg-rose-500/15 border-rose-500/40 text-rose-800 dark:text-rose-300"
                          }`}
                        >
                          {car.isAvailable ? "Tersedia" : "Tidak Tersedia"}
                        </button>
                      </div>
                      <h3 className="mt-1 text-base font-bold text-zinc-900 dark:text-white">
                        {car.name}
                      </h3>
                      <p className="text-lg font-extrabold gold-gradient-text">
                        {formatRupiah(car.pricePerDay)}
                        <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                          {" "}
                          /hari
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        {car.seats} kursi • {car.transmission} • {car.fuelType} •{" "}
                        {car.year}
                      </p>
                    </div>

                    <div className="flex gap-2 pt-2 border-t border-[#d4af37]/20 dark:border-zinc-800">
                      <button
                        type="button"
                        onClick={() => openEditCar(car)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/30 dark:border-zinc-700 bg-[#ebe7dd]/70 dark:bg-zinc-900 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:border-[#d4af37] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCar(car)}
                        className="inline-flex items-center justify-center rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                        title="Hapus"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          setting && (
            <form
              onSubmit={handleSaveSettings}
              className="animate-fade-up luxury-card max-w-2xl rounded-2xl p-6 space-y-5"
            >
              <div>
                <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
                  Pengaturan Kontak &amp; Pembayaran M4H4 Trans
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Nomor WhatsApp dan rekening di sini otomatis ditampilkan ke
                  customer setelah booking.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Nama Rental
                  </label>
                  <input
                    type="text"
                    required
                    value={setting.businessName}
                    onChange={(e) =>
                      setSetting({ ...setting, businessName: e.target.value })
                    }
                    className={fieldInputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Nomor WhatsApp Admin (format 628xxx)
                  </label>
                  <input
                    type="text"
                    required
                    value={setting.whatsappNumber}
                    onChange={(e) =>
                      setSetting({ ...setting, whatsappNumber: e.target.value })
                    }
                    className={fieldInputCls}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Nama Bank
                  </label>
                  <input
                    type="text"
                    required
                    value={setting.bankName}
                    onChange={(e) =>
                      setSetting({ ...setting, bankName: e.target.value })
                    }
                    className={fieldInputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    No. Rekening
                  </label>
                  <input
                    type="text"
                    required
                    value={setting.bankAccountNumber}
                    onChange={(e) =>
                      setSetting({ ...setting, bankAccountNumber: e.target.value })
                    }
                    className={fieldInputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Atas Nama
                  </label>
                  <input
                    type="text"
                    required
                    value={setting.bankAccountHolder}
                    onChange={(e) =>
                      setSetting({ ...setting, bankAccountHolder: e.target.value })
                    }
                    className={fieldInputCls}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Biaya Tambahan Sopir / Hari (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={setting.driverFeePerDay}
                    onChange={(e) =>
                      setSetting({
                        ...setting,
                        driverFeePerDay: Number(e.target.value),
                      })
                    }
                    className={fieldInputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Alamat Garasi / Lokasi Pengambilan
                  </label>
                  <input
                    type="text"
                    required
                    value={setting.address}
                    onChange={(e) =>
                      setSetting({ ...setting, address: e.target.value })
                    }
                    className={fieldInputCls}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="gold-button inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm cursor-pointer disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {savingSettings ? "Menyimpan..." : "Simpan Pengaturan"}
              </button>
            </form>
          )
        )}
      </main>

      {/* POP-UP MODAL WHEN STATUS IS UPDATED */}
      {statusPopup && (
        <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="animate-modal-in w-full max-w-md rounded-2xl border border-[#d4af37]/35 bg-[#f6f4ee] dark:bg-[#121216] p-6 text-center space-y-4 shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-white">
                Status Pesanan Diperbarui!
              </h3>
              <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
                Pesanan{" "}
                <strong className="font-mono text-[#9e7812] dark:text-amber-300">
                  {statusPopup.bookingCode}
                </strong>{" "}
                ({statusPopup.carName} – {statusPopup.customerName}) berhasil diubah
                menjadi:
              </p>
            </div>
            <div className="py-1">
              <span
                className={`inline-flex items-center rounded-full border px-4 py-1.5 text-sm font-bold ${
                  BOOKING_STATUS_META[statusPopup.newStatus]?.colorClass || ""
                }`}
              >
                {BOOKING_STATUS_META[statusPopup.newStatus]?.label ||
                  statusPopup.newStatus}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStatusPopup(null)}
              className="gold-button w-full rounded-xl py-3 text-sm cursor-pointer"
            >
              OK, Mengerti
            </button>
          </div>
        </div>
      )}

      {/* PREVIEW KTP & SELFIE VERIFICATION MODAL FOR ADMIN */}
      {previewKtpBooking && (
        <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="animate-modal-in relative my-8 w-full max-w-2xl rounded-2xl border border-[#d4af37]/35 bg-[#f6f4ee] dark:bg-[#101014] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#d4af37]/20 dark:border-zinc-800 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-300">
                  Bukti Verifikasi e-KYC Penyewa
                </p>
                <h3 className="text-lg font-extrabold text-zinc-900 dark:text-white">
                  {previewKtpBooking.customerName} ({previewKtpBooking.bookingCode})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewKtpBooking(null)}
                className="rounded-lg p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs">
              <span className="text-zinc-800 dark:text-zinc-200">
                NIK KTP:{" "}
                <strong className="font-mono">{previewKtpBooking.customerKtpNumber}</strong>
              </span>
              {typeof previewKtpBooking.faceMatchScore === "number" && (
                <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-800 dark:text-emerald-300">
                  <ScanFace className="h-4 w-4" />
                  Skor Kecocokan Wajah AI: {previewKtpBooking.faceMatchScore}% (Sesuai KTP)
                </span>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  1. Foto / Dokumen KTP
                </p>
                <div className="relative h-56 w-full overflow-hidden rounded-xl border border-[#d4af37]/35 bg-zinc-950">
                  {previewKtpBooking.ktpImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewKtpBooking.ktpImageUrl}
                      alt="Foto KTP Penyewa"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                      Tidak ada foto KTP
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  2. Foto Selfie Memegang KTP
                </p>
                <div className="relative h-56 w-full overflow-hidden rounded-xl border border-[#d4af37]/35 bg-zinc-950">
                  {previewKtpBooking.selfieKtpImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewKtpBooking.selfieKtpImageUrl}
                      alt="Foto Selfie Penyewa"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                      Tidak ada foto selfie
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#d4af37]/20 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setPreviewKtpBooking(null)}
                className="gold-button rounded-xl px-6 py-2.5 text-xs font-bold cursor-pointer"
              >
                Tutup Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT CAR MODAL */}
      {showCarForm && (
        <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="animate-modal-in relative my-8 w-full max-w-xl rounded-2xl border border-[#d4af37]/35 bg-[#f6f4ee] dark:bg-[#101014] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#d4af37]/20 dark:border-zinc-800 pb-3">
              <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
                {carForm.id ? "Edit Data Mobil" : "Tambah Mobil Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setShowCarForm(false)}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCar} className="space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Nama Mobil *
                  </label>
                  <input
                    type="text"
                    required
                    value={carForm.name}
                    onChange={(e) => setCarForm({ ...carForm, name: e.target.value })}
                    className={fieldInputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Merk *
                  </label>
                  <input
                    type="text"
                    required
                    value={carForm.brand}
                    onChange={(e) => setCarForm({ ...carForm, brand: e.target.value })}
                    className={fieldInputCls}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Kategori *
                  </label>
                  <input
                    type="text"
                    required
                    value={carForm.category}
                    onChange={(e) => setCarForm({ ...carForm, category: e.target.value })}
                    className={fieldInputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Harga / Hari (Rp) *
                  </label>
                  <input
                    type="number"
                    required
                    value={carForm.pricePerDay}
                    onChange={(e) =>
                      setCarForm({ ...carForm, pricePerDay: Number(e.target.value) })
                    }
                    className={fieldInputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Tahun *
                  </label>
                  <input
                    type="number"
                    required
                    value={carForm.year}
                    onChange={(e) =>
                      setCarForm({ ...carForm, year: Number(e.target.value) })
                    }
                    className={fieldInputCls}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Transmisi *
                  </label>
                  <input
                    type="text"
                    required
                    value={carForm.transmission}
                    onChange={(e) =>
                      setCarForm({ ...carForm, transmission: e.target.value })
                    }
                    className={fieldInputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Jumlah Kursi *
                  </label>
                  <input
                    type="number"
                    required
                    value={carForm.seats}
                    onChange={(e) =>
                      setCarForm({ ...carForm, seats: Number(e.target.value) })
                    }
                    className={fieldInputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Bahan Bakar *
                  </label>
                  <input
                    type="text"
                    required
                    value={carForm.fuelType}
                    onChange={(e) =>
                      setCarForm({ ...carForm, fuelType: e.target.value })
                    }
                    className={fieldInputCls}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Foto Mobil (Upload dari Perangkat atau isi Path / URL) *
                </label>

                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                  {carForm.imageUrl && (
                    <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-[#d4af37]/35 bg-zinc-900">
                      <Image
                        src={carForm.imageUrl}
                        alt="Preview Mobil"
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    </div>
                  )}

                  <div className="flex-1 w-full space-y-2">
                    <label className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#d4af37]/45 bg-[#d4af37]/15 px-4 text-xs font-bold text-[#8a6a10] dark:text-amber-300 hover:bg-[#d4af37]/25 cursor-pointer transition-colors">
                      <Upload className="h-4 w-4 shrink-0" />
                      <span>Upload Gambar dari HP / Laptop</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCarImageUpload}
                        className="hidden"
                      />
                    </label>

                    <input
                      type="text"
                      required={!carForm.imageUrl}
                      placeholder="Atau tempel URL / path gambar (/images/cars/...)"
                      value={
                        carForm.imageUrl.startsWith("data:image/")
                          ? ""
                          : carForm.imageUrl
                      }
                      onChange={(e) =>
                        setCarForm({ ...carForm, imageUrl: e.target.value })
                      }
                      className={fieldInputCls}
                    />
                    {carForm.imageUrl.startsWith("data:image/") && (
                      <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        ✓ Menggunakan gambar yang di-upload dari perangkat
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Deskripsi *
                </label>
                <textarea
                  rows={2}
                  required
                  value={carForm.description}
                  onChange={(e) =>
                    setCarForm({ ...carForm, description: e.target.value })
                  }
                  className={fieldInputCls}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Fitur (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={carForm.featuresText}
                  onChange={(e) =>
                    setCarForm({ ...carForm, featuresText: e.target.value })
                  }
                  className={fieldInputCls}
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#d4af37]/20 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowCarForm(false)}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-[#d4af37]/30 dark:border-zinc-700 bg-[#ebe7dd]/70 dark:bg-zinc-900 px-5 text-xs font-bold text-zinc-800 dark:text-zinc-300 hover:border-[#d4af37] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingCar}
                  className="gold-button inline-flex h-10 items-center justify-center rounded-xl px-5 text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {savingCar ? "Menyimpan..." : "Simpan Mobil"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
