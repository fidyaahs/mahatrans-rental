"use client";

import { useState, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Users,
  Fuel,
  Settings2,
  Check,
  Sparkles,
  Search,
  RotateCcw,
  CalendarCheck2,
} from "lucide-react";
import { formatRupiah, formatDateId } from "@/lib/format";
import type { CarItem, SettingItem } from "@/types/rental";
import DatePickerInput from "./DatePickerInput";
import ScrollReveal from "./ScrollReveal";

export interface BookedRange {
  carId: string;
  startDate: string;
  endDate: string;
}

interface FleetSectionProps {
  cars: CarItem[];
  setting: SettingItem;
  bookedRanges?: BookedRange[];
}

function getTodayStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export default function FleetSection({
  cars,
  bookedRanges = [],
}: FleetSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState("Semua");

  // Date Availability Filter state
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");
  const [appliedStartDate, setAppliedStartDate] = useState("");
  const [appliedEndDate, setAppliedEndDate] = useState("");
  const [dateError, setDateError] = useState("");

  const fleetGridRef = useRef<HTMLDivElement>(null);

  const isDateFiltered = Boolean(appliedStartDate && appliedEndDate);

  function scrollToFleetGrid() {
    setTimeout(() => {
      fleetGridRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);
  }

  function applyDateFilter(start: string, end: string) {
    if (!start || !end) {
      setDateError("Pilih tanggal mulai dan tanggal selesai terlebih dahulu.");
      return;
    }
    if (end < start) {
      setDateError("Tanggal selesai harus sama atau setelah tanggal mulai.");
      return;
    }
    setDateError("");
    setAppliedStartDate(start);
    setAppliedEndDate(end);
    scrollToFleetGrid();
  }

  // Instant 0ms client-side availability calculation
  const baseCars = useMemo(() => {
    if (!appliedStartDate || !appliedEndDate) return cars;

    const conflictingCarIds = new Set(
      bookedRanges
        .filter(
          (r) =>
            r.startDate <= appliedEndDate && r.endDate >= appliedStartDate
        )
        .map((r) => r.carId)
    );

    return cars.filter(
      (car) => car.isAvailable && !conflictingCarIds.has(car.id)
    );
  }, [cars, bookedRanges, appliedStartDate, appliedEndDate]);

  const categories = useMemo(() => {
    const set = new Set<string>(["Semua"]);
    cars.forEach((c) => set.add(c.category));
    return Array.from(set);
  }, [cars]);

  const displayedCars = useMemo(() => {
    if (selectedCategory === "Semua") return baseCars;
    return baseCars.filter((c) => c.category === selectedCategory);
  }, [baseCars, selectedCategory]);

  function handleCheckAvailability(e: React.FormEvent) {
    e.preventDefault();
    applyDateFilter(filterStartDate, filterEndDate);
  }

  function handleResetDateFilter() {
    setFilterStartDate("");
    setFilterEndDate("");
    setAppliedStartDate("");
    setAppliedEndDate("");
    setDateError("");
  }

  return (
    <section id="armada" className="py-10 sm:py-14 relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* DATE AVAILABILITY FILTER CARD */}
        <ScrollReveal className="luxury-card rounded-2xl p-4 sm:p-5 mb-8 sm:mb-10 relative z-20">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#d4af37]/15 border border-[#d4af37]/35 text-[#9e7812] dark:text-amber-300 shrink-0">
              <CalendarCheck2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white">
                Cek Ketersediaan Unit Berdasarkan Tanggal
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Pilih tanggal rencana sewa Anda — halaman akan langsung menampilkan unit yang tersedia di tanggal tersebut.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleCheckAvailability}
            className="grid gap-3 sm:grid-cols-12 items-end"
          >
            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                Tanggal Mulai
              </label>
              <DatePickerInput
                value={filterStartDate}
                minDate={getTodayStr()}
                placeholder="Pilih tanggal mulai"
                hasError={Boolean(dateError && !filterStartDate)}
                onChange={(val) => {
                  setFilterStartDate(val);
                  setDateError("");
                  const nextEnd =
                    filterEndDate && filterEndDate >= val ? filterEndDate : val;
                  setFilterEndDate(nextEnd);
                  if (filterEndDate && filterEndDate >= val) {
                    applyDateFilter(val, filterEndDate);
                  }
                }}
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                Tanggal Selesai
              </label>
              <DatePickerInput
                value={filterEndDate}
                minDate={filterStartDate || getTodayStr()}
                placeholder="Pilih tanggal selesai"
                hasError={Boolean(dateError && !filterEndDate)}
                onChange={(val) => {
                  setFilterEndDate(val);
                  setDateError("");
                  const start = filterStartDate || getTodayStr();
                  if (!filterStartDate) setFilterStartDate(start);
                  applyDateFilter(start, val);
                }}
              />
            </div>

            <div className="sm:col-span-4 flex gap-2">
              <button
                type="submit"
                className="gold-button flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm shadow-sm cursor-pointer"
              >
                <Search className="h-4 w-4" />
                Cari Unit Tersedia
              </button>
              {isDateFiltered && (
                <button
                  type="button"
                  onClick={handleResetDateFilter}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/30 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 py-2.5 text-xs font-semibold text-zinc-800 dark:text-zinc-300 hover:border-[#d4af37]"
                  title="Tampilkan semua unit"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset
                </button>
              )}
            </div>
          </form>

          {dateError && (
            <p className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
              {dateError}
            </p>
          )}
        </ScrollReveal>

        {/* Scroll target anchor right above the available cars */}
        <div
          id="daftar-unit-mobil"
          ref={fleetGridRef}
          className="scroll-mt-24"
        />

        {isDateFiltered && (
          <div className="animate-fade-up mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-5 py-3.5 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
            <span>
              Menampilkan <strong>{displayedCars.length} unit tersedia</strong> untuk tanggal{" "}
              <strong>{formatDateId(appliedStartDate)}</strong> s/d{" "}
              <strong>{formatDateId(appliedEndDate)}</strong>.
            </span>
            <button
              type="button"
              onClick={handleResetDateFilter}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-emerald-500/40 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/15"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Tampilkan Semua Unit
            </button>
          </div>
        )}

        {/* Section Heading & Category Filter */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/40 bg-[#d4af37]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#8a6a10] dark:text-amber-300">
              <Sparkles className="h-3.5 w-3.5 text-[#b88e19] dark:text-amber-400 shrink-0" />
              Armada M4H4 Trans
            </span>
            <h2 className="mt-3 font-[var(--font-outfit)] text-2xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white">
              Pilih Mobil &amp; Daftar Harga
            </h2>
            <p className="mt-2 text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-lg">
              Semua unit selalu dalam kondisi prima, bersih, wangi, dan diservis rutin.
              Harga transparan per hari tanpa biaya tersembunyi.
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 shrink-0 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`whitespace-nowrap shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? "gold-button shadow-sm"
                    : "border border-[#d4af37]/25 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-300 hover:border-[#d4af37] hover:text-[#8a6a10] dark:hover:text-amber-300"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Cars Grid */}
        {displayedCars.length === 0 ? (
          <div className="luxury-card rounded-2xl p-12 text-center space-y-3">
            <p className="text-base font-bold text-zinc-900 dark:text-white">
              Tidak ada unit tersedia untuk filter yang dipilih
            </p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Coba pilih rentang tanggal lain atau klik reset untuk melihat seluruh armada.
            </p>
            {isDateFiltered && (
              <button
                type="button"
                onClick={handleResetDateFilter}
                className="gold-button inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                Tampilkan Semua Unit
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {displayedCars.map((car, idx) => (
              <ScrollReveal
                key={car.id}
                delayMs={(idx % 3) * 90}
                className="luxury-card group flex flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1.5 hover:border-[#d4af37]/50 hover:shadow-xl"
              >
                {/* Image */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-900">
                  <Image
                    src={car.imageUrl}
                    alt={car.name}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="rounded-full bg-black/75 backdrop-blur-md border border-[#d4af37]/40 px-3 py-1 text-[11px] font-bold text-[#f3d37a]">
                      {car.category}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3">
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold backdrop-blur-md border ${
                        car.isAvailable
                          ? "bg-emerald-500/25 border-emerald-400/50 text-emerald-200"
                          : "bg-rose-500/25 border-rose-400/50 text-rose-200"
                      }`}
                    >
                      {car.isAvailable ? "Tersedia" : "Sedang Disewa"}
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="flex flex-1 flex-col p-5">
                  <div>
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      {car.brand} • {car.year}
                    </p>
                    <h3 className="text-xl font-bold text-zinc-900 dark:text-white group-hover:text-[#9e7812] dark:group-hover:text-amber-300 transition-colors">
                      {car.name}
                    </h3>
                  </div>

                  {/* Price Highlight */}
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-2xl font-extrabold gold-gradient-text">
                      {formatRupiah(car.pricePerDay)}
                    </span>
                    <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      / hari
                    </span>
                  </div>

                  {/* Specs Row — soft-subcard so it blends smoothly without boxy gray borders */}
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl soft-subcard p-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    <div className="flex flex-col items-center gap-1 text-center">
                      <Users className="h-4 w-4 text-[#b88e19] dark:text-amber-400" />
                      <span>{car.seats} Kursi</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 text-center border-x border-[#d4af37]/15 dark:border-zinc-800/80 px-1">
                      <Settings2 className="h-4 w-4 text-[#b88e19] dark:text-amber-400" />
                      <span className="truncate max-w-full">{car.transmission}</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 text-center">
                      <Fuel className="h-4 w-4 text-[#b88e19] dark:text-amber-400" />
                      <span className="truncate max-w-full">{car.fuelType}</span>
                    </div>
                  </div>

                  <p className="mt-3.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
                    {car.description}
                  </p>

                  {/* Features */}
                  {car.features.length > 0 && (
                    <ul className="mt-4 space-y-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                      {car.features.slice(0, 3).map((feat, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-[#b88e19] dark:text-amber-400 shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-6 pt-2">
                    {car.isAvailable ? (
                      <Link
                        href={`/sewa/${car.slug}${
                          (appliedStartDate || filterStartDate) &&
                          (appliedEndDate || filterEndDate)
                            ? `?startDate=${encodeURIComponent(
                                appliedStartDate || filterStartDate
                              )}&endDate=${encodeURIComponent(
                                appliedEndDate || filterEndDate
                              )}`
                            : ""
                        }`}
                        className="gold-button flex w-full items-center justify-center rounded-xl py-3 text-sm font-bold transition-all shadow-sm"
                      >
                        Sewa Unit Ini
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="w-full rounded-xl py-3 text-sm font-bold bg-zinc-300/70 dark:bg-zinc-800 text-zinc-500 cursor-not-allowed"
                      >
                        Unit Tidak Tersedia
                      </button>
                    )}
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
