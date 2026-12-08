"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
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
  AlertTriangle,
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
  Bike,
  User,
  MapPin,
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
import type { CarItem, SettingItem } from "@/types/rental";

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
  if (typeof dateInput === "string") {
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(dateInput.trim());
    if (match) return match[1];
  }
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
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [cars, setCars] = useState<CarItem[]>([]);
  const [setting, setSetting] = useState<SettingItem | null>(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState("");
  const [toastType, setToastType] = useState<"success" | "error">("success");
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Unified Month & Year Filter
  const today = new Date();
  const currentYearStr = String(today.getFullYear());
  const [recapMonth, setRecapMonth] = useState<string>("ALL");
  const [recapYear, setRecapYear] = useState<string>(currentYearStr);

  // Modals
  const [statusPopup, setStatusPopup] = useState<StatusPopupInfo | null>(null);
  const [detailBookingId, setDetailBookingId] = useState<string | null>(null);
  const [detailPhotosCache, setDetailPhotosCache] = useState<
    Record<
      string,
      { ktpImageUrl: string | null; selfieKtpImageUrl: string | null }
    >
  >({});
  const [loadingDetailPhotos, setLoadingDetailPhotos] = useState(false);
  const [detailPhotosError, setDetailPhotosError] = useState("");

  const detailBooking = useMemo(
    () => bookings.find((b) => b.id === detailBookingId) || null,
    [bookings, detailBookingId]
  );

  const detailPhotosCacheRef = useRef(detailPhotosCache);
  detailPhotosCacheRef.current = detailPhotosCache;
  const activePhotoFetchIdRef = useRef<string | null>(null);

  const loadDetailPhotos = useCallback(
    async (bookingId: string, force = false) => {
      if (!force && detailPhotosCacheRef.current[bookingId]) {
        setDetailPhotosError("");
        setLoadingDetailPhotos(false);
        return;
      }
      activePhotoFetchIdRef.current = bookingId;
      setLoadingDetailPhotos(true);
      setDetailPhotosError("");
      try {
        const res = await fetch(`/api/bookings/${bookingId}`);
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Gagal memuat foto KTP & Selfie");
        }
        const data = await res.json();
        setDetailPhotosCache((prev) => ({
          ...prev,
          [bookingId]: {
            ktpImageUrl: data.ktpImageUrl || null,
            selfieKtpImageUrl: data.selfieKtpImageUrl || null,
          },
        }));
      } catch (err) {
        if (activePhotoFetchIdRef.current === bookingId) {
          setDetailPhotosError(
            err instanceof Error
              ? err.message
              : "Gagal memuat foto KTP & Selfie"
          );
        }
      } finally {
        if (activePhotoFetchIdRef.current === bookingId) {
          setLoadingDetailPhotos(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (detailBookingId) {
      loadDetailPhotos(detailBookingId);
    } else {
      activePhotoFetchIdRef.current = null;
      setDetailPhotosError("");
      setLoadingDetailPhotos(false);
    }
  }, [detailBookingId, loadDetailPhotos]);

  const activeDetailPhotos = detailBookingId
    ? detailPhotosCache[detailBookingId]
    : undefined;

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

  const showToast = useCallback(
    (msg: string, type: "success" | "error" = "success") => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToastType(type);
      setToast(msg);
      toastTimerRef.current = setTimeout(() => {
        setToast("");
        toastTimerRef.current = null;
      }, 3600);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      document.body.style.overflow = "";
    };
  }, []);

  // Lock background scroll & close any open modal on Escape key
  const anyModalOpen = Boolean(detailBookingId || statusPopup || showCarForm);
  useEffect(() => {
    if (!anyModalOpen) {
      document.body.style.overflow = "";
      return;
    }
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (statusPopup) {
        setStatusPopup(null);
      } else if (showCarForm) {
        setShowCarForm(false);
      } else if (detailBookingId) {
        setDetailBookingId(null);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [anyModalOpen, statusPopup, showCarForm, detailBookingId]);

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
    setDetailPhotosCache({});
    setDetailBookingId(null);
    setAdmin(null);
  }

  async function handleStatusChange(booking: BookingRow, newStatus: string) {
    const previousStatus = booking.status;
    setBookings((prev) =>
      prev.map((b) =>
        b.id === booking.id
          ? { ...b, status: newStatus as BookingRow["status"] }
          : b
      )
    );

    try {
      const res = await fetch(`/api/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(
          errData.error || "Gagal memperbarui status, silakan coba lagi"
        );
      }
      setStatusPopup({
        bookingCode: booking.bookingCode,
        customerName: booking.customerName,
        carName: booking.car.name,
        newStatus,
      });
    } catch (err) {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === booking.id ? { ...b, status: previousStatus } : b
        )
      );
      setStatusPopup(null);
      showToast(
        err instanceof Error
          ? err.message
          : "Gagal memperbarui status, silakan coba lagi",
        "error"
      );
    }
  }

  async function handleTimeChange(
    booking: BookingRow,
    field: "pickupTime" | "returnTime",
    value: string
  ) {
    const previousValue = booking[field] || "09:00";
    setBookings((prev) =>
      prev.map((b) => (b.id === booking.id ? { ...b, [field]: value } : b))
    );

    try {
      const res = await fetch(`/api/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Gagal memperbarui jam sewa");
      }
      showToast(
        `Jam ${
          field === "pickupTime" ? "pengambilan" : "pengembalian"
        } diperbarui ke ${value} WIB`
      );
    } catch (err) {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === booking.id ? { ...b, [field]: previousValue } : b
        )
      );
      showToast(
        err instanceof Error ? err.message : "Gagal memperbarui jam sewa",
        "error"
      );
    }
  }

  async function handleDeleteBooking(bookingId: string) {
    if (!confirm("Hapus data pesanan ini secara permanen?")) return;
    const prevBookings = bookings;
    setBookings((prev) => prev.filter((b) => b.id !== bookingId));
    if (detailBookingId === bookingId) setDetailBookingId(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Gagal menghapus pesanan");
      }
      showToast("Pesanan berhasil dihapus");
    } catch (err) {
      setBookings(prevBookings);
      showToast(
        err instanceof Error ? err.message : "Gagal menghapus pesanan",
        "error"
      );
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
    try {
      const res = await fetch(`/api/cars/${car.id}`, { method: "DELETE" });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Gagal menghapus armada mobil");
      }
      setCars((prev) => prev.filter((c) => c.id !== car.id));
      showToast("Armada dihapus");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menghapus armada mobil",
        "error"
      );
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
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Gagal menyimpan pengaturan rental");
      }
      showToast("Pengaturan rental berhasil disimpan!");
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan pengaturan rental",
        "error"
      );
    } finally {
      setSavingSettings(false);
    }
  }

  // Dynamic Year Options derived from current year and existing bookings
  const availableYears = useMemo(() => {
    const curY = today.getFullYear();
    const set = new Set<number>([curY - 1, curY, curY + 1]);
    bookings.forEach((b) => {
      const sY = Number(toDateOnlyStr(b.startDate).slice(0, 4));
      const eY = Number(toDateOnlyStr(b.endDate).slice(0, 4));
      if (!isNaN(sY)) set.add(sY);
      if (!isNaN(eY)) set.add(eY);
    });
    return Array.from(set)
      .sort((a, b) => a - b)
      .map(String);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings]);

  // Accurate Date-Range Overlap Filter for Month & Year (handles cross-year & multi-month bookings cleanly)
  const recapBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (recapYear === "ALL" && recapMonth === "ALL") return true;

      const startIso = toDateOnlyStr(b.startDate);
      const endIso = toDateOnlyStr(b.endDate);

      if (recapYear !== "ALL" && recapMonth !== "ALL") {
        const y = Number(recapYear);
        const m = Number(recapMonth); // 0..11
        const lastDay = new Date(y, m + 1, 0).getDate();
        const mm = String(m + 1).padStart(2, "0");
        const rangeStart = `${y}-${mm}-01`;
        const rangeEnd = `${y}-${mm}-${String(lastDay).padStart(2, "0")}`;
        return startIso <= rangeEnd && endIso >= rangeStart;
      }

      if (recapYear !== "ALL") {
        const rangeStart = `${recapYear}-01-01`;
        const rangeEnd = `${recapYear}-12-31`;
        return startIso <= rangeEnd && endIso >= rangeStart;
      }

      // recapYear === "ALL" && recapMonth !== "ALL"
      const targetMonth = Number(recapMonth);
      const [sY, sM] = startIso.split("-").map(Number);
      const [eY, eM] = endIso.split("-").map(Number);
      let y = sY;
      let m = sM - 1;
      let guard = 0;
      while ((y < eY || (y === eY && m <= eM - 1)) && guard < 36) {
        if (m === targetMonth) return true;
        m += 1;
        if (m > 11) {
          m = 0;
          y += 1;
        }
        guard += 1;
      }
      return false;
    });
  }, [bookings, recapMonth, recapYear]);

  const recapPeriodLabel = useMemo(() => {
    if (recapMonth === "ALL" && recapYear === "ALL") return "Semua Periode";
    if (recapMonth === "ALL") return `Tahun ${recapYear}`;
    if (recapYear === "ALL") return `Bulan ${MONTH_NAMES[Number(recapMonth)]}`;
    return `${MONTH_NAMES[Number(recapMonth)]} ${recapYear}`;
  }, [recapMonth, recapYear]);

  const recapRevenue = useMemo(() => {
    return recapBookings
      .filter((b) => ["CONFIRMED", "ONGOING", "COMPLETED"].includes(b.status))
      .reduce((acc, b) => acc + b.totalPrice, 0);
  }, [recapBookings]);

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
    recapYear !== currentYearStr ||
    statusFilter !== "ALL";

  const exportFilterNote = useMemo(() => {
    const parts: string[] = [];
    if (statusFilter !== "ALL") {
      parts.push(
        `Status: ${BOOKING_STATUS_META[statusFilter]?.label || statusFilter}`
      );
    }
    if (searchQuery.trim()) {
      parts.push(`Cari: "${searchQuery.trim()}"`);
    }
    return parts.join(" • ");
  }, [statusFilter, searchQuery]);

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
    "w-full rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white focus:border-[#d4af37] focus:outline-none";

  // LOGIN SCREEN
  if (!admin) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-white dark:bg-[#09090b] p-4 transition-colors">
        <button
          type="button"
          onClick={toggleTheme}
          className="fixed top-4 right-4 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 text-xs font-semibold text-zinc-800 dark:text-zinc-300 hover:border-[#d4af37] cursor-pointer shadow-sm"
          title="Ganti Tema"
        >
          {theme === "dark" ? (
            <>
              <Sun className="h-3.5 w-3.5 text-[#f3d37a] shrink-0" />
              <span>Terang</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-[#9e7812] shrink-0" />
              <span>Gelap</span>
            </>
          )}
        </button>

        <div className="animate-fade-up luxury-card w-full max-w-md rounded-2xl p-8 space-y-6">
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

  const navTabs = [
    {
      id: "bookings" as const,
      label: "Pesanan",
      shortLabel: "Pesanan",
      badge: bookings.length,
      title: "Manajemen Pesanan",
      subtitle: "Kelola booking masuk, verifikasi KTP, & ekspor rekap bulanan",
      icon: ClipboardList,
    },
    {
      id: "calendar" as const,
      label: "Kalender Jadwal",
      shortLabel: "Kalender",
      badge: null as number | null,
      title: "Kalender Jadwal Sewa",
      subtitle: "Pantau ketersediaan unit mobil pada setiap tanggal",
      icon: CalendarDays,
    },
    {
      id: "cars" as const,
      label: "Armada Mobil",
      shortLabel: "Armada",
      badge: cars.length,
      title: "Daftar Armada Mobil",
      subtitle: "Atur unit mobil, harga sewa harian, foto, & status ketersediaan",
      icon: CarIcon,
    },
    {
      id: "settings" as const,
      label: "Pengaturan",
      shortLabel: "Pengaturan",
      badge: null as number | null,
      title: "Pengaturan Rental",
      subtitle: "Kelola nomor WhatsApp admin, rekening pembayaran, & tarif sopir",
      icon: Settings,
    },
  ];

  const activeTabInfo =
    navTabs.find((t) => t.id === activeTab) || navTabs[0];

  return (
    <div className="min-h-screen bg-white dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 transition-colors">
      {/* AUTO-EXPAND ON HOVER LEFT SIDEBAR (DESKTOP) */}
      <aside
        onMouseEnter={() => setSidebarHovered(true)}
        onMouseLeave={() => setSidebarHovered(false)}
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 overflow-hidden border-r border-[#d4af37]/20 dark:border-zinc-800 bg-white dark:bg-[#0c0c0f] transition-[width,box-shadow] duration-300 ease-out ${
          sidebarHovered
            ? "lg:w-64 shadow-2xl shadow-black/10 dark:shadow-black/60"
            : "lg:w-[76px] shadow-none"
        }`}
      >
        {/* Brand Logo Header — exact h-[68px] to align seamlessly with right top bar */}
        <div className="h-[68px] shrink-0 flex items-center gap-3 px-[18px] border-b border-[#d4af37]/20 dark:border-zinc-800">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#d4af37]/45 bg-zinc-900 shadow-sm">
            <Image
              src="/images/logo-m4h4.jpg"
              alt="M4H4 Trans"
              fill
              sizes="40px"
              className="object-cover"
            />
          </div>
          <div
            className={`min-w-0 whitespace-nowrap transition-opacity duration-200 ${
              sidebarHovered ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          >
            <h1 className="font-[var(--font-outfit)] text-base font-extrabold gold-gradient-text leading-tight">
              M4H4 TRANS
            </h1>
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Panel Admin
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto overflow-x-hidden no-scrollbar">
          <p
            className={`px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 whitespace-nowrap transition-opacity duration-200 ${
              sidebarHovered ? "opacity-100" : "opacity-0"
            }`}
          >
            Menu Utama
          </p>
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={`side-nav-${tab.id}`}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative w-full h-11 flex items-center justify-between rounded-xl pl-[18px] pr-3 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? "gold-button shadow-sm"
                    : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span
                    className={`whitespace-nowrap transition-opacity duration-200 ${
                      sidebarHovered ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    {tab.label}
                  </span>
                </span>
                {tab.badge !== null && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold shrink-0 transition-opacity duration-200 ${
                      sidebarHovered ? "opacity-100" : "opacity-0"
                    } ${
                      active
                        ? "bg-black/15 text-zinc-950"
                        : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
                {!sidebarHovered && tab.badge !== null && tab.badge > 0 && (
                  <span
                    className={`absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-extrabold flex items-center justify-center ${
                      active
                        ? "bg-zinc-950 text-[#f3d37a]"
                        : "bg-[#d4af37] text-zinc-950"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Admin Profile */}
        <div className="border-t border-[#d4af37]/15 dark:border-zinc-800/80 p-3">
          <div className="flex items-center gap-2.5 rounded-xl soft-subcard px-2.5 py-2 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#d4af37]/20 border border-[#d4af37]/40 text-xs font-extrabold text-[#9e7812] dark:text-amber-300">
              {admin.name.slice(0, 1).toUpperCase()}
            </div>
            <div
              className={`min-w-0 flex-1 whitespace-nowrap transition-opacity duration-200 ${
                sidebarHovered ? "opacity-100" : "opacity-0"
              }`}
            >
              <p className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                {admin.name}
              </p>
              <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                @{admin.username}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* RIGHT WORKSPACE WRAPPER — stays steady at lg:pl-[76px] so content never jitters on hover */}
      <div className="lg:pl-[76px] flex flex-col min-h-screen">
        {/* Top Header Bar — exact h-[68px] to merge border seamlessly with sidebar */}
        <header className="sticky top-0 z-20 h-[68px] flex items-center border-b border-[#d4af37]/20 dark:border-zinc-800 bg-white/90 dark:bg-[#09090b]/90 backdrop-blur-xl">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-3.5 sm:px-6 lg:px-8">
            {/* Mobile / Tablet Brand Logo */}
            <div className="flex lg:hidden items-center gap-2.5 min-w-0">
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-[#d4af37]/45 bg-zinc-900">
                <Image
                  src="/images/logo-m4h4.jpg"
                  alt="M4H4 Trans"
                  fill
                  sizes="36px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0">
                <h1 className="font-[var(--font-outfit)] text-sm sm:text-base font-extrabold gold-gradient-text leading-tight truncate">
                  M4H4 TRANS
                </h1>
                <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                  Panel Admin
                </p>
              </div>
            </div>

            {/* Desktop Contextual Page Title (Clean, no button clutter) */}
            <div className="hidden lg:block min-w-0">
              <h2 className="font-[var(--font-outfit)] text-base font-extrabold text-zinc-900 dark:text-white leading-tight truncate">
                {activeTabInfo.title}
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {activeTabInfo.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2.5 sm:px-3 text-xs font-semibold text-zinc-800 dark:text-zinc-300 hover:border-[#d4af37] cursor-pointer"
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
                className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-zinc-50 dark:bg-transparent px-2.5 sm:px-3 text-xs font-semibold text-zinc-800 dark:text-zinc-300 hover:border-[#d4af37]"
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
          <div
            className={`fixed bottom-20 lg:bottom-5 right-4 sm:right-5 z-[60] max-w-md flex items-center gap-2 rounded-xl border bg-white dark:bg-zinc-900 px-4 py-3 text-xs sm:text-sm font-semibold shadow-2xl ${
              toastType === "error"
                ? "border-rose-500/50 text-rose-700 dark:text-rose-300"
                : "border-emerald-500/40 text-emerald-800 dark:text-emerald-300"
            }`}
          >
            {toastType === "error" ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{toast}</span>
          </div>
        )}

        <main className="flex-1 mx-auto w-full max-w-7xl px-3.5 pt-4 pb-24 sm:pt-5 lg:pb-8 sm:px-6 lg:px-8 space-y-4 sm:space-y-5">
          {/* Compact KPI Strip */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
            <div className="luxury-card rounded-2xl p-3 sm:px-4 sm:py-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 truncate">
                  Total Pesanan
                </p>
                <p className="mt-0.5 text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white">
                  {bookings.length}
                </p>
              </div>
              <span className="rounded-xl bg-[#d4af37]/15 p-2 sm:p-2.5 text-[#9e7812] dark:text-amber-300 shrink-0">
                <ClipboardList className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
            </div>

            <div className="luxury-card rounded-2xl p-3 sm:px-4 sm:py-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 truncate">
                  Menunggu
                </p>
                <p className="mt-0.5 text-xl sm:text-2xl font-extrabold gold-gradient-text">
                  {pendingCount}
                </p>
              </div>
              <span className="rounded-xl bg-amber-500/15 p-2 sm:p-2.5 text-amber-600 dark:text-amber-300 shrink-0">
                <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
            </div>

            <div className="luxury-card rounded-2xl p-3 sm:px-4 sm:py-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 truncate">
                  Sedang Disewa
                </p>
                <p className="mt-0.5 text-xl sm:text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  {ongoingCount}
                </p>
              </div>
              <span className="rounded-xl bg-emerald-500/15 p-2 sm:p-2.5 text-emerald-600 dark:text-emerald-400 shrink-0">
                <CarIcon className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
            </div>

            <div className="luxury-card rounded-2xl p-3 sm:px-4 sm:py-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 truncate">
                  Pendapatan ({recapPeriodLabel})
                </p>
                <p className="mt-0.5 text-base sm:text-xl font-extrabold gold-gradient-text truncate">
                  {formatRupiah(recapRevenue)}
                </p>
              </div>
            </div>
          </div>

        {loadingData ? (
          <div className="flex items-center justify-center py-20 text-zinc-500 dark:text-zinc-400 gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-[#d4af37]" />
            Memuat data...
          </div>
        ) : activeTab === "bookings" ? (
          /* CLEAN, UNIFIED BOOKINGS MANAGEMENT CARD */
          <div className="animate-fade-up luxury-card rounded-2xl overflow-hidden">
            {/* 1. Single-Row Smart Toolbar: Search + Month/Year Filter + Excel/PDF Export */}
            <div className="p-4 border-b border-[#d4af37]/20 dark:border-zinc-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Search Box */}
              <div className="relative flex-1 max-w-xl">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#b88e19] dark:text-amber-400" />
                <input
                  type="text"
                  placeholder="Cari nama penyewa, kode booking, no. WA, atau mobil..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-9 rounded-xl border border-[#d4af37]/30 dark:border-zinc-800 bg-white dark:bg-zinc-950 pl-10 pr-9 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-[#d4af37] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                    aria-label="Hapus pencarian"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Filter Month/Year + Export Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:flex-none min-w-[120px]">
                  <select
                    value={recapMonth}
                    onChange={(e) => setRecapMonth(e.target.value)}
                    className="w-full h-9 appearance-none rounded-xl border border-[#d4af37]/30 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-3 pr-8 text-xs font-semibold text-zinc-800 dark:text-white focus:border-[#d4af37] focus:outline-none cursor-pointer"
                  >
                    <option
                      value="ALL"
                      className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                    >
                      Semua Bulan
                    </option>
                    {MONTH_NAMES.map((mName, idx) => (
                      <option
                        key={mName}
                        value={String(idx)}
                        className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                      >
                        {mName}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                </div>

                <div className="relative flex-1 sm:flex-none min-w-[100px]">
                  <select
                    value={recapYear}
                    onChange={(e) => setRecapYear(e.target.value)}
                    className="w-full h-9 appearance-none rounded-xl border border-[#d4af37]/30 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-3 pr-8 text-xs font-semibold text-zinc-800 dark:text-white focus:border-[#d4af37] focus:outline-none cursor-pointer"
                  >
                    <option
                      value="ALL"
                      className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                    >
                      Semua Tahun
                    </option>
                    {availableYears.map((yr) => (
                      <option
                        key={yr}
                        value={yr}
                        className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                      >
                        {yr}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                </div>

                {hasActiveBookingFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setRecapMonth("ALL");
                      setRecapYear(currentYearStr);
                      setStatusFilter("ALL");
                    }}
                    className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#d4af37]/35 bg-zinc-50 dark:bg-zinc-900 px-3 text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-[#d4af37] cursor-pointer"
                    title="Reset Filter"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>
                )}

                <div className="h-5 w-px bg-[#d4af37]/25 dark:bg-zinc-800 hidden sm:block mx-0.5" />

                <button
                  type="button"
                  onClick={() => {
                    if (filteredBookings.length === 0) {
                      showToast(
                        "Tidak ada data pesanan untuk diunduh pada filter ini",
                        "error"
                      );
                      return;
                    }
                    downloadMonthlyExcel(
                      filteredBookings,
                      recapPeriodLabel,
                      exportFilterNote || undefined
                    );
                    showToast(
                      `Rekap Excel (${recapPeriodLabel}${
                        exportFilterNote ? ` • ${exportFilterNote}` : ""
                      }) diunduh!`
                    );
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-500 transition-colors shadow-sm cursor-pointer"
                  title="Download Rekap Excel"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
                  <span>Excel</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (filteredBookings.length === 0) {
                      showToast(
                        "Tidak ada data pesanan untuk diunduh pada filter ini",
                        "error"
                      );
                      return;
                    }
                    downloadMonthlyPdf(
                      filteredBookings,
                      recapPeriodLabel,
                      exportFilterNote || undefined
                    );
                    showToast(
                      `Rekap PDF (${recapPeriodLabel}${
                        exportFilterNote ? ` • ${exportFilterNote}` : ""
                      }) diunduh!`
                    );
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-3 text-xs font-bold text-white hover:bg-rose-500 transition-colors shadow-sm cursor-pointer"
                  title="Download Rekap PDF"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  <span>PDF</span>
                </button>
              </div>
            </div>

            {/* 2. Integrated Status Filter Tabs Strip */}
            <div className="px-4 py-2.5 bg-zinc-50/80 dark:bg-zinc-950/60 border-b border-[#d4af37]/15 dark:border-zinc-800/80 flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-1.5 shrink-0">
                {[
                  "ALL",
                  "PENDING",
                  "CONFIRMED",
                  "ONGOING",
                  "COMPLETED",
                  "CANCELLED",
                ].map((st) => {
                  const count =
                    st === "ALL"
                      ? searchedAndMonthBookings.length
                      : searchedAndMonthBookings.filter((b) => b.status === st)
                          .length;
                  const active = statusFilter === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? "gold-button shadow-sm"
                          : "text-zinc-600 dark:text-zinc-400 hover:bg-[#d4af37]/15 hover:text-zinc-900 dark:hover:text-zinc-200"
                      }`}
                    >
                      {st === "ALL"
                        ? `Semua (${count})`
                        : `${BOOKING_STATUS_META[st]?.label || st} (${count})`}
                    </button>
                  );
                })}
              </div>

              <span className="hidden md:inline text-[11px] text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                Menampilkan <strong>{filteredBookings.length}</strong> pesanan
              </span>
            </div>

            {/* 3. Clean Scannable Table (Desktop) & Compact Cards (Mobile) */}
            {filteredBookings.length === 0 ? (
              <div className="p-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
                Tidak ada pesanan sewa yang cocok dengan filter ini.
              </div>
            ) : (
              <>
                {/* DESKTOP TABLE */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#d4af37]/15 dark:border-zinc-800/80 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        <th className="py-3.5 pl-5 pr-3">Kode &amp; Penyewa</th>
                        <th className="py-3.5 px-3">Armada &amp; Jaminan</th>
                        <th className="py-3.5 px-3">Jadwal Sewa (24 Jam)</th>
                        <th className="py-3.5 px-3">Total</th>
                        <th className="py-3.5 px-3">Status</th>
                        <th className="py-3.5 pl-3 pr-5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#d4af37]/15 dark:divide-zinc-800/70 text-xs">
                      {filteredBookings.map((b) => {
                        const cleanPhone = b.customerPhone
                          .replace(/\D/g, "")
                          .replace(/^0/, "62");
                        const pickT = b.pickupTime || "09:00";
                        const retT = b.returnTime || "09:00";
                        const meta =
                          BOOKING_STATUS_META[b.status] ||
                          BOOKING_STATUS_META.PENDING;

                        return (
                          <tr
                            key={b.id}
                            className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40 transition-colors"
                          >
                            {/* Col 1: Code & Customer */}
                            <td className="py-3.5 pl-5 pr-3 align-middle">
                              <span className="font-mono text-xs font-extrabold text-[#9e7812] dark:text-amber-300 whitespace-nowrap block">
                                {b.bookingCode}
                              </span>
                              <p className="mt-0.5 text-sm font-bold text-zinc-900 dark:text-white">
                                {b.customerName}
                              </p>
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                {b.customerPhone}
                              </p>
                            </td>

                            {/* Col 2: Car & Motor Guarantee */}
                            <td className="py-3.5 px-3 align-middle">
                              <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                                {b.car.name}
                              </p>
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                {b.withDriver ? "Dengan Sopir" : "Lepas Kunci"} •{" "}
                                Jaminan: {b.guaranteeMotorBrand} (
                                {b.guaranteeMotorYear})
                              </p>
                            </td>

                            {/* Col 3: Schedule & 24h Time */}
                            <td className="py-3.5 px-3 align-middle">
                              <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                                {formatDateId(b.startDate)} –{" "}
                                {formatDateId(b.endDate)}
                              </p>
                              <p className="mt-0.5 text-[11px] font-medium text-[#9e7812] dark:text-amber-300">
                                {b.totalDays} hari • Ambil {pickT} – Kembali{" "}
                                {retT} WIB
                              </p>
                            </td>

                            {/* Col 4: Price */}
                            <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                              <span className="text-sm font-extrabold gold-gradient-text">
                                {formatRupiah(b.totalPrice)}
                              </span>
                            </td>

                            {/* Col 5: Status Dropdown */}
                            <td className="py-3.5 px-3 align-middle">
                              <div className="relative w-44">
                                <select
                                  value={b.status}
                                  onChange={(e) =>
                                    handleStatusChange(b, e.target.value)
                                  }
                                  className={`w-full appearance-none rounded-xl border pl-3 pr-8 py-1.5 text-xs font-bold focus:outline-none cursor-pointer transition-colors ${meta.selectColorClass}`}
                                >
                                  <option
                                    value="PENDING"
                                    className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                                  >
                                    Menunggu Konfirmasi
                                  </option>
                                  <option
                                    value="CONFIRMED"
                                    className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                                  >
                                    Dikonfirmasi
                                  </option>
                                  <option
                                    value="ONGOING"
                                    className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                                  >
                                    Sedang Disewa
                                  </option>
                                  <option
                                    value="COMPLETED"
                                    className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                                  >
                                    Selesai
                                  </option>
                                  <option
                                    value="CANCELLED"
                                    className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                                  >
                                    Dibatalkan
                                  </option>
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 opacity-75" />
                              </div>
                            </td>

                            {/* Col 6: Compact Action Buttons */}
                            <td className="py-3.5 pl-3 pr-5 align-middle text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setDetailBookingId(b.id)}
                                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#d4af37]/40 bg-[#d4af37]/15 px-2.5 text-xs font-bold text-[#8a6a10] dark:text-amber-300 hover:bg-[#d4af37]/25 cursor-pointer"
                                  title="Lihat Detail, Edit Jam, & Foto KTP/Selfie"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>Detail &amp; KTP</span>
                                </button>

                                <a
                                  href={`https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(
                                    `Halo Kak ${b.customerName},\nKami dari Admin *M4H4 Trans* ingin mengonfirmasi pesanan sewa mobil Anda:\n\n• Kode Booking: *${b.bookingCode}*\n• Unit: *${b.car.name}*\n• Tanggal: ${formatDateId(
                                      b.startDate
                                    )} - ${formatDateId(
                                      b.endDate
                                    )}\n• Jam Ambil & Kembali: ${pickT} WIB - ${retT} WIB\n• Status: *${
                                      meta.label
                                    }*`
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25"
                                  title="Chat WhatsApp Penyewa"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                </a>

                                <button
                                  type="button"
                                  onClick={() => handleDeleteBooking(b.id)}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-400/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                                  title="Hapus Pesanan"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* MOBILE COMPACT LIST */}
                <div className="md:hidden divide-y divide-[#d4af37]/15 dark:divide-zinc-800/80">
                  {filteredBookings.map((b) => {
                    const meta =
                      BOOKING_STATUS_META[b.status] ||
                      BOOKING_STATUS_META.PENDING;
                    const cleanPhone = b.customerPhone
                      .replace(/\D/g, "")
                      .replace(/^0/, "62");
                    const pickT = b.pickupTime || "09:00";
                    const retT = b.returnTime || "09:00";

                    return (
                      <div key={b.id} className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-mono text-xs font-bold text-[#9e7812] dark:text-amber-300 whitespace-nowrap block">
                              {b.bookingCode}
                            </span>
                            <p className="text-sm font-bold text-zinc-900 dark:text-white mt-0.5">
                              {b.customerName}
                            </p>
                            <p className="text-xs font-semibold text-[#9e7812] dark:text-amber-200">
                              {b.car.name}
                            </p>
                          </div>
                          <span className="text-sm font-extrabold gold-gradient-text">
                            {formatRupiah(b.totalPrice)}
                          </span>
                        </div>

                        <div className="text-[11px] text-zinc-600 dark:text-zinc-400 space-y-0.5">
                          <p>
                            {formatDateId(b.startDate)} –{" "}
                            {formatDateId(b.endDate)} ({b.totalDays} hr)
                          </p>
                          <p>
                            Ambil {pickT} WIB • Kembali {retT} WIB
                          </p>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <div className="relative flex-1">
                            <select
                              value={b.status}
                              onChange={(e) =>
                                handleStatusChange(b, e.target.value)
                              }
                              className={`w-full appearance-none rounded-xl border pl-3 pr-8 py-2 text-xs font-bold focus:outline-none transition-colors ${meta.selectColorClass}`}
                            >
                              <option
                                value="PENDING"
                                className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                              >
                                Menunggu Konfirmasi
                              </option>
                              <option
                                value="CONFIRMED"
                                className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                              >
                                Dikonfirmasi
                              </option>
                              <option
                                value="ONGOING"
                                className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                              >
                                Sedang Disewa
                              </option>
                              <option
                                value="COMPLETED"
                                className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                              >
                                Selesai
                              </option>
                              <option
                                value="CANCELLED"
                                className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                              >
                                Dibatalkan
                              </option>
                            </select>
                            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 opacity-75" />
                          </div>

                          <button
                            type="button"
                            onClick={() => setDetailBookingId(b.id)}
                            className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/15 px-2.5 text-xs font-bold text-[#8a6a10] dark:text-amber-300 shrink-0 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Detail</span>
                          </button>

                          <a
                            href={`https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(
                              `Halo Kak ${b.customerName},\nKami dari Admin *M4H4 Trans* ingin mengonfirmasi pesanan sewa mobil Anda:\n\n• Kode Booking: *${b.bookingCode}*\n• Unit: *${b.car.name}*\n• Tanggal: ${formatDateId(
                                b.startDate
                              )} - ${formatDateId(
                                b.endDate
                              )}\n• Jam Ambil & Kembali: ${pickT} WIB - ${retT} WIB\n• Status: *${
                                meta.label
                              }*`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 shrink-0"
                            title="Chat WhatsApp Penyewa"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </a>

                          <button
                            type="button"
                            onClick={() => handleDeleteBooking(b.id)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-400/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 shrink-0 cursor-pointer"
                            title="Hapus Pesanan"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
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
                    className="rounded-lg border border-[#d4af37]/30 dark:border-zinc-700 bg-zinc-50 dark:bg-transparent px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-300 hover:border-[#d4af37] cursor-pointer"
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
                    className="rounded-lg border border-[#d4af37]/30 dark:border-zinc-700 bg-zinc-50 dark:bg-transparent p-1.5 text-zinc-800 dark:text-zinc-300 hover:border-[#d4af37] cursor-pointer"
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
                    className="rounded-lg border border-[#d4af37]/30 dark:border-zinc-700 bg-zinc-50 dark:bg-transparent p-1.5 text-zinc-800 dark:text-zinc-300 hover:border-[#d4af37] cursor-pointer"
                    aria-label="Bulan berikutnya"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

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
                      BOOKING_STATUS_META[b.status] ||
                      BOOKING_STATUS_META.PENDING;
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
                        </div>
                        <button
                          type="button"
                          onClick={() => setDetailBookingId(b.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8a6a10] dark:text-amber-300 hover:underline pt-1 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Lihat Detail &amp; Foto KTP
                        </button>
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
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/30 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:border-[#d4af37] cursor-pointer"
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
              className="animate-fade-up luxury-card w-full rounded-2xl p-6 sm:p-7 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#d4af37]/20 dark:border-zinc-800 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
                    Pengaturan Kontak &amp; Pembayaran M4H4 Trans
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Nomor WhatsApp dan rekening di sini otomatis ditampilkan ke
                    customer setelah booking.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="gold-button hidden sm:inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold cursor-pointer disabled:opacity-60 shrink-0 shadow-sm"
                >
                  <Save className="h-4 w-4" />
                  {savingSettings ? "Menyimpan..." : "Simpan Pengaturan"}
                </button>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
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
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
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
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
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
              </div>

              <div className="grid gap-5 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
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
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
                    No. Rekening
                  </label>
                  <input
                    type="text"
                    required
                    value={setting.bankAccountNumber}
                    onChange={(e) =>
                      setSetting({
                        ...setting,
                        bankAccountNumber: e.target.value,
                      })
                    }
                    className={fieldInputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Atas Nama Rekening
                  </label>
                  <input
                    type="text"
                    required
                    value={setting.bankAccountHolder}
                    onChange={(e) =>
                      setSetting({
                        ...setting,
                        bankAccountHolder: e.target.value,
                      })
                    }
                    className={fieldInputCls}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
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

              <div className="flex justify-end pt-2 border-t border-[#d4af37]/20 dark:border-zinc-800 sm:hidden">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="gold-button w-full inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm cursor-pointer disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {savingSettings ? "Menyimpan..." : "Simpan Pengaturan"}
                </button>
              </div>
            </form>
          )
        )}
        </main>
      </div>

      {/* BOOKING FULL DETAIL, TIME EDIT, & KTP/SELFIE MODAL */}
      {detailBooking && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetailBookingId(null);
          }}
          className="animate-backdrop-in fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
        >
          <div className="animate-modal-in relative my-2 sm:my-8 w-full max-w-2xl rounded-2xl border border-[#d4af37]/35 bg-white dark:bg-[#101014] p-4 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-2 border-b border-[#d4af37]/20 dark:border-zinc-800 pb-3.5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-extrabold text-[#9e7812] dark:text-amber-300">
                    {detailBooking.bookingCode}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      BOOKING_STATUS_META[detailBooking.status]?.colorClass || ""
                    }`}
                  >
                    {BOOKING_STATUS_META[detailBooking.status]?.label ||
                      detailBooking.status}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-zinc-900 dark:text-white mt-1">
                  {detailBooking.customerName} — {detailBooking.car.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailBookingId(null)}
                className="rounded-lg p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Customer, Schedule, & Motor Details Grid */}
            <div className="grid gap-3.5 sm:grid-cols-2 text-xs">
              <div className="rounded-xl soft-subcard p-3.5 space-y-1.5">
                <p className="font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-300 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" />
                  Identitas Penyewa
                </p>
                <p className="text-sm font-bold text-zinc-900 dark:text-white">
                  {detailBooking.customerName}
                </p>
                <p className="text-zinc-700 dark:text-zinc-300">
                  WhatsApp: {detailBooking.customerPhone}
                </p>
                <p className="font-mono text-zinc-700 dark:text-zinc-300">
                  NIK KTP: {detailBooking.customerKtpNumber}
                </p>
                <p className="text-zinc-600 dark:text-zinc-400 flex items-start gap-1">
                  <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#b88e19]" />
                  <span>{detailBooking.customerAddress}</span>
                </p>
              </div>

              <div className="rounded-xl soft-subcard p-3.5 space-y-1.5">
                <p className="font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-300 flex items-center gap-1.5">
                  <Bike className="h-3.5 w-3.5" />
                  Jaminan &amp; Rincian Sewa
                </p>
                <p className="text-sm font-bold text-zinc-900 dark:text-white">
                  Motor: {detailBooking.guaranteeMotorBrand} (
                  {detailBooking.guaranteeMotorYear})
                </p>
                <p className="font-mono text-zinc-700 dark:text-zinc-300">
                  Plat Motor: {detailBooking.guaranteeMotorPlate}
                </p>
                <p className="text-zinc-700 dark:text-zinc-300">
                  Tanggal: {formatDateId(detailBooking.startDate)} –{" "}
                  {formatDateId(detailBooking.endDate)} ({detailBooking.totalDays}{" "}
                  hari)
                </p>
                <p className="text-sm font-extrabold gold-gradient-text pt-0.5">
                  Total: {formatRupiah(detailBooking.totalPrice)}
                </p>
                {detailBooking.notes && (
                  <p className="text-zinc-500 dark:text-zinc-400 italic">
                    Catatan: {detailBooking.notes}
                  </p>
                )}
              </div>
            </div>

            {/* Editable Status & Pickup/Return Time Controls inside Modal */}
            <div className="rounded-xl soft-subcard p-3.5 grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[10px] uppercase text-zinc-500 mb-1 font-bold">
                  Status Pesanan
                </label>
                <div className="relative">
                  <select
                    value={detailBooking.status}
                    onChange={(e) =>
                      handleStatusChange(detailBooking, e.target.value)
                    }
                    className="w-full appearance-none rounded-lg border border-[#d4af37]/30 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-3 pr-8 py-2 text-xs font-bold text-zinc-900 dark:text-white focus:border-[#d4af37] focus:outline-none cursor-pointer"
                  >
                    <option
                      value="PENDING"
                      className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                    >
                      Menunggu Konfirmasi
                    </option>
                    <option
                      value="CONFIRMED"
                      className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                    >
                      Dikonfirmasi
                    </option>
                    <option
                      value="ONGOING"
                      className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                    >
                      Sedang Disewa
                    </option>
                    <option
                      value="COMPLETED"
                      className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                    >
                      Selesai
                    </option>
                    <option
                      value="CANCELLED"
                      className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                    >
                      Dibatalkan
                    </option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase text-zinc-500 mb-1 font-bold">
                  Jam Pengambilan
                </label>
                <div className="relative">
                  <select
                    value={detailBooking.pickupTime || "09:00"}
                    onChange={(e) =>
                      handleTimeChange(
                        detailBooking,
                        "pickupTime",
                        e.target.value
                      )
                    }
                    className="w-full appearance-none rounded-lg border border-[#d4af37]/30 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-3 pr-8 py-2 text-xs font-bold text-zinc-900 dark:text-white focus:border-[#d4af37] focus:outline-none cursor-pointer"
                  >
                    {TIME_SLOTS.map((t) => (
                      <option
                        key={`mod-p-${t}`}
                        value={t}
                        className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                      >
                        {t} WIB
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase text-zinc-500 mb-1 font-bold">
                  Jam Pengembalian
                </label>
                <div className="relative">
                  <select
                    value={detailBooking.returnTime || "09:00"}
                    onChange={(e) =>
                      handleTimeChange(
                        detailBooking,
                        "returnTime",
                        e.target.value
                      )
                    }
                    className="w-full appearance-none rounded-lg border border-[#d4af37]/30 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-3 pr-8 py-2 text-xs font-bold text-zinc-900 dark:text-white focus:border-[#d4af37] focus:outline-none cursor-pointer"
                  >
                    {TIME_SLOTS.map((t) => (
                      <option
                        key={`mod-r-${t}`}
                        value={t}
                        className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white"
                      >
                        {t} WIB
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                </div>
              </div>
            </div>

            {/* e-KYC KTP & Selfie Photos Section */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-300">
                  Dokumen Verifikasi KTP &amp; Selfie
                </p>
                {typeof detailBooking.faceMatchScore === "number" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                    <ScanFace className="h-3.5 w-3.5" />
                    Kecocokan Wajah AI: {detailBooking.faceMatchScore}% (Sesuai KTP)
                  </span>
                )}
              </div>

              {detailPhotosError && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-400/50 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                  <span className="flex items-center gap-1.5 font-medium">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    {detailPhotosError}
                  </span>
                  <button
                    type="button"
                    onClick={() => loadDetailPhotos(detailBooking.id, true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-400/50 bg-white dark:bg-zinc-900 px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Coba Lagi
                  </button>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                    1. Foto / Dokumen KTP
                  </p>
                  <div className="relative h-48 w-full overflow-hidden rounded-xl border border-[#d4af37]/35 bg-zinc-50 dark:bg-zinc-950">
                    {loadingDetailPhotos && !activeDetailPhotos ? (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                        <Loader2 className="h-5 w-5 animate-spin text-[#d4af37]" />
                        <span>Memuat foto KTP...</span>
                      </div>
                    ) : activeDetailPhotos?.ktpImageUrl ||
                      detailBooking.ktpImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={
                          activeDetailPhotos?.ktpImageUrl ||
                          detailBooking.ktpImageUrl ||
                          ""
                        }
                        alt="Foto KTP Penyewa"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                        Belum ada foto KTP
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                    2. Foto Selfie Memegang KTP
                  </p>
                  <div className="relative h-48 w-full overflow-hidden rounded-xl border border-[#d4af37]/35 bg-zinc-50 dark:bg-zinc-950">
                    {loadingDetailPhotos && !activeDetailPhotos ? (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                        <Loader2 className="h-5 w-5 animate-spin text-[#d4af37]" />
                        <span>Memuat foto selfie...</span>
                      </div>
                    ) : activeDetailPhotos?.selfieKtpImageUrl ||
                      detailBooking.selfieKtpImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={
                          activeDetailPhotos?.selfieKtpImageUrl ||
                          detailBooking.selfieKtpImageUrl ||
                          ""
                        }
                        alt="Foto Selfie Penyewa"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                        Belum ada foto selfie
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 pt-3 border-t border-[#d4af37]/20 dark:border-zinc-800">
              <a
                href={`https://api.whatsapp.com/send?phone=${detailBooking.customerPhone
                  .replace(/\D/g, "")
                  .replace(/^0/, "62")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" />
                Hubungi Penyewa via WA
              </a>
              <button
                type="button"
                onClick={() => setDetailBookingId(null)}
                className="gold-button inline-flex h-10 items-center justify-center rounded-xl px-6 text-xs font-bold cursor-pointer"
              >
                Tutup Detail
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POP-UP MODAL WHEN STATUS IS UPDATED */}
      {statusPopup && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setStatusPopup(null);
          }}
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div className="animate-modal-in w-full max-w-md rounded-2xl border border-[#d4af37]/35 bg-white dark:bg-[#121216] p-6 text-center space-y-4 shadow-2xl">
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

      {/* ADD / EDIT CAR MODAL */}
      {showCarForm && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCarForm(false);
          }}
          className="animate-backdrop-in fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
        >
          <div className="animate-modal-in relative my-2 sm:my-8 w-full max-w-xl rounded-2xl border border-[#d4af37]/35 bg-white dark:bg-[#101014] p-4 sm:p-6 space-y-4 shadow-2xl">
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
                    onChange={(e) =>
                      setCarForm({ ...carForm, name: e.target.value })
                    }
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
                    onChange={(e) =>
                      setCarForm({ ...carForm, brand: e.target.value })
                    }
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
                    onChange={(e) =>
                      setCarForm({ ...carForm, category: e.target.value })
                    }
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
                      setCarForm({
                        ...carForm,
                        pricePerDay: Number(e.target.value),
                      })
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
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-[#d4af37]/30 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-5 text-xs font-bold text-zinc-800 dark:text-zinc-300 hover:border-[#d4af37] cursor-pointer"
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

      {/* Mobile & Tablet Fixed Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#d4af37]/25 dark:border-zinc-800 bg-white/95 dark:bg-[#09090b]/95 backdrop-blur-xl px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        <div className="grid grid-cols-4 gap-1">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={`mob-nav-${tab.id}`}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 px-1 text-[10px] font-bold transition-all cursor-pointer ${
                  active
                    ? "gold-button shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate max-w-full">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
