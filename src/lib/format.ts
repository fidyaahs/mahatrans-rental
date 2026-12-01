export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateId(dateInput: Date | string): string {
  let date: Date;
  if (typeof dateInput === "string") {
    const isoOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateInput.trim());
    if (isoOnly) {
      date = new Date(
        Number(isoOnly[1]),
        Number(isoOnly[2]) - 1,
        Number(isoOnly[3])
      );
    } else {
      date = new Date(dateInput);
    }
  } else {
    date = dateInput;
  }
  if (isNaN(date.getTime())) return String(dateInput);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function generateBookingCode(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let rand = "";
  for (let i = 0; i < 4; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `M4H4-${y}${m}${d}-${rand}`;
}

export function calculateDays(start: Date, end: Date): number {
  const startUtc = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endUtc = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  const diff = Math.round((endUtc - startUtc) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff);
}

export const BOOKING_STATUS_META: Record<
  string,
  {
    label: string;
    colorClass: string;
    selectColorClass: string;
    description: string;
  }
> = {
  PENDING: {
    label: "Menunggu Konfirmasi",
    colorClass:
      "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/40",
    selectColorClass:
      "bg-amber-50 text-amber-900 border-amber-300 dark:bg-[#241c09] dark:text-amber-300 dark:border-amber-500/45",
    description:
      "Pesanan telah diterima. Silakan konfirmasi via WhatsApp dan siapkan KTP serta motor jaminan (tahun 2019+).",
  },
  CONFIRMED: {
    label: "Dikonfirmasi",
    colorClass:
      "bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/40",
    selectColorClass:
      "bg-sky-50 text-sky-900 border-sky-300 dark:bg-[#0d202e] dark:text-sky-300 dark:border-sky-500/45",
    description:
      "Pesanan telah disetujui admin. Unit siap diambil sesuai jadwal yang ditentukan.",
  },
  ONGOING: {
    label: "Sedang Disewa",
    colorClass:
      "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/40",
    selectColorClass:
      "bg-emerald-50 text-emerald-900 border-emerald-300 dark:bg-[#0a241b] dark:text-emerald-300 dark:border-emerald-500/45",
    description:
      "Unit sedang dalam masa sewa. Hati-hati di jalan dan selamat berkendara!",
  },
  COMPLETED: {
    label: "Selesai",
    colorClass:
      "bg-zinc-200 text-zinc-800 border-zinc-300 dark:bg-zinc-500/20 dark:text-zinc-200 dark:border-zinc-500/40",
    selectColorClass:
      "bg-zinc-100 text-zinc-900 border-zinc-300 dark:bg-[#1e1e24] dark:text-zinc-200 dark:border-zinc-600/60",
    description:
      "Masa sewa telah selesai. Terima kasih telah menggunakan layanan M4H4 Trans.",
  },
  CANCELLED: {
    label: "Dibatalkan",
    colorClass:
      "bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/40",
    selectColorClass:
      "bg-rose-50 text-rose-900 border-rose-300 dark:bg-[#2a1218] dark:text-rose-300 dark:border-rose-500/45",
    description: "Pesanan ini telah dibatalkan.",
  },
};
