"use client";

import { useState, useRef, useEffect } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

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

function toIsoDate(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function parseIsoDate(iso: string): Date | null {
  if (!iso) return null;
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatDisplayDate(iso: string): string {
  const dt = parseIsoDate(iso);
  if (!dt) return "";
  return `${dt.getDate()} ${MONTH_NAMES[dt.getMonth()]} ${dt.getFullYear()}`;
}

interface DatePickerInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  minDate?: string;
  placeholder?: string;
  hasError?: boolean;
}

export default function DatePickerInput({
  id,
  value,
  onChange,
  minDate,
  placeholder = "Pilih tanggal",
  hasError = false,
}: DatePickerInputProps) {
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const initialRefDate =
    parseIsoDate(value) || parseIsoDate(minDate || "") || new Date();
  const [viewYear, setViewYear] = useState(initialRefDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialRefDate.getMonth());

  useEffect(() => {
    const dt = parseIsoDate(value);
    if (dt) {
      setViewYear(dt.getFullYear());
      setViewMonth(dt.getMonth());
    }
  }, [value]);

  useEffect(() => {
    function handleOutsidePointer(e: MouseEvent | TouchEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) {
      document.addEventListener("mousedown", handleOutsidePointer);
      document.addEventListener("touchstart", handleOutsidePointer, {
        passive: true,
      });
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsidePointer);
      document.removeEventListener("touchstart", handleOutsidePointer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleToggleOpen() {
    if (!open && containerRef.current && typeof window !== "undefined") {
      const rect = containerRef.current.getBoundingClientRect();
      const popoverWidth = Math.min(296, window.innerWidth - 32);
      setAlignRight(rect.left + popoverWidth > window.innerWidth - 12);
    }
    setOpen((o) => !o);
  }

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfMonth; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        onClick={handleToggleOpen}
        className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
          hasError
            ? "border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/35 dark:text-rose-100"
            : "border-[#d4af37]/30 bg-white text-zinc-900 hover:border-[#d4af37] dark:border-zinc-800 dark:bg-zinc-950 dark:text-white dark:hover:border-amber-400"
        }`}
      >
        <span className="flex items-center gap-2.5 truncate">
          <Calendar className="h-4 w-4 text-[#b88e19] dark:text-amber-400 shrink-0" />
          <span
            className={
              value
                ? "font-medium text-zinc-900 dark:text-white"
                : "text-zinc-400 dark:text-zinc-500"
            }
          >
            {value ? formatDisplayDate(value) : placeholder}
          </span>
        </span>
      </button>

      {open && (
        <div
          className={`animate-popover-in absolute z-50 mt-2 w-[min(18.5rem,calc(100vw-2rem))] rounded-2xl border border-[#d4af37]/35 bg-white p-3.5 shadow-2xl dark:bg-[#121216] dark:shadow-black/80 ${
            alignRight ? "right-0" : "left-0"
          }`}
        >
          {/* Month Navigation */}
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={prevMonth}
              className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-zinc-900 dark:text-white">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Day Headers */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {DAY_NAMES.map((day) => (
              <span
                key={day}
                className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 py-1"
              >
                {day}
              </span>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} />;
              const iso = toIsoDate(viewYear, viewMonth, day);
              const isDisabled = Boolean(minDate && iso < minDate);
              const isSelected = value === iso;
              const isToday =
                iso ===
                toIsoDate(
                  new Date().getFullYear(),
                  new Date().getMonth(),
                  new Date().getDate()
                );

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    onChange(iso);
                    setOpen(false);
                  }}
                  className={`h-8 w-8 mx-auto flex items-center justify-center rounded-lg text-xs font-semibold transition-all ${
                    isSelected
                      ? "gold-button shadow-sm"
                      : isDisabled
                      ? "text-zinc-300 dark:text-zinc-700 cursor-not-allowed"
                      : isToday
                      ? "border border-[#d4af37] text-[#9e7812] dark:text-amber-300 hover:bg-[#d4af37]/15"
                      : "text-zinc-800 hover:bg-[#d4af37]/20 hover:text-[#8a6a10] dark:text-zinc-200 dark:hover:bg-amber-500/20 dark:hover:text-amber-300 cursor-pointer"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
