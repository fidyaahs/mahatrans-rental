export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateId(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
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
  { label: string; colorClass: string; description: string }
> = {
  PENDING: {
    label: "Menunggu Konfirmasi",
    colorClass: "bg-amber-500/15 text-amber-300 border-amber-500/40",
    description:
      "Pesanan telah diterima. Silakan konfirmasi via WhatsApp dan siapkan KTP serta motor jaminan (tahun 2019+).",
  },
  CONFIRMED: {
    label: "Dikonfirmasi",
    colorClass: "bg-sky-500/15 text-sky-300 border-sky-500/40",
    description:
      "Pesanan telah disetujui admin. Unit siap diambil sesuai jadwal yang ditentukan.",
  },
  ONGOING: {
    label: "Sedang Disewa",
    colorClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
    description:
      "Unit sedang dalam masa sewa. Hati-hati di jalan dan selamat berkendara!",
  },
  COMPLETED: {
    label: "Selesai",
    colorClass: "bg-zinc-500/20 text-zinc-200 border-zinc-500/40",
    description:
      "Masa sewa telah selesai. Terima kasih telah menggunakan layanan M4H4 Trans.",
  },
  CANCELLED: {
    label: "Dibatalkan",
    colorClass: "bg-rose-500/15 text-rose-300 border-rose-500/40",
    description: "Pesanan ini telah dibatalkan.",
  },
};
