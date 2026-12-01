import { z } from "zod";

export const createBookingSchema = z.object({
  carId: z.string().min(1, "Mobil wajib dipilih"),
  customerName: z.string().trim().min(3, "Nama lengkap minimal 3 karakter"),
  customerPhone: z
    .string()
    .trim()
    .regex(
      /^[+]?[\d\s\-]{9,20}$/,
      "Nomor WhatsApp hanya boleh berisi angka (minimal 9 digit)"
    )
    .refine(
      (val) => {
        const digits = val.replace(/\D/g, "");
        return digits.length >= 9 && digits.length <= 15;
      },
      { message: "Nomor WhatsApp harus terdiri dari 9 hingga 15 digit angka" }
    ),
  customerKtpNumber: z
    .string()
    .trim()
    .regex(/^\d{16}$/, "Nomor NIK KTP harus tepat 16 digit angka"),
  customerAddress: z.string().trim().min(8, "Alamat lengkap wajib diisi"),
  ktpImageUrl: z
    .string()
    .min(20, "Foto / dokumen KTP wajib diunggah"),
  selfieKtpImageUrl: z
    .string()
    .min(20, "Foto selfie bersama KTP wajib diambil / diunggah"),
  faceMatchScore: z.coerce.number().int().min(0).max(100),
  faceMatchStatus: z
    .enum(["VERIFIED", "MANUAL_REVIEW"])
    .default("VERIFIED"),
  guaranteeMotorBrand: z
    .string()
    .trim()
    .min(3, "Merk & tipe motor jaminan wajib diisi (contoh: Honda Vario 150)"),
  guaranteeMotorYear: z.coerce
    .number()
    .int("Tahun motor harus berupa angka")
    .min(2019, "Syarat motor jaminan wajib tahun 2019 ke atas")
    .max(new Date().getFullYear() + 1, "Tahun motor tidak valid"),
  guaranteeMotorPlate: z
    .string()
    .trim()
    .min(4, "Plat nomor motor jaminan wajib diisi"),
  startDate: z.string().min(1, "Tanggal mulai sewa wajib diisi"),
  endDate: z.string().min(1, "Tanggal selesai sewa wajib diisi"),
  pickupTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Format jam pengambilan tidak valid")
    .default("09:00"),
  returnTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Format jam pengembalian tidak valid")
    .default("09:00"),
  withDriver: z.boolean().default(false),
  notes: z.string().trim().max(500).optional().default(""),
  agreeTerms: z.literal(true, {
    message: "Anda wajib menyetujui syarat KTP & motor jaminan 2019 ke atas",
  }),
});

export const carUpsertSchema = z.object({
  name: z.string().trim().min(2, "Nama mobil wajib diisi"),
  brand: z.string().trim().min(2, "Merk mobil wajib diisi"),
  category: z.string().trim().min(2, "Kategori wajib diisi"),
  pricePerDay: z.coerce.number().int().min(50000, "Harga minimal Rp 50.000"),
  transmission: z.string().trim().min(2, "Transmisi wajib diisi"),
  seats: z.coerce.number().int().min(2).max(20),
  fuelType: z.string().trim().min(2, "Bahan bakar wajib diisi"),
  year: z.coerce.number().int().min(2005).max(new Date().getFullYear() + 1),
  plateNumber: z.string().trim().optional().nullable(),
  imageUrl: z.string().trim().min(1, "URL gambar wajib diisi"),
  description: z.string().trim().min(10, "Deskripsi minimal 10 karakter"),
  features: z.array(z.string().trim().min(1)).default([]),
  isAvailable: z.boolean().default(true),
});

export const settingUpdateSchema = z.object({
  businessName: z.string().trim().min(2),
  whatsappNumber: z.string().trim().min(8),
  bankName: z.string().trim().min(2),
  bankAccountNumber: z.string().trim().min(4),
  bankAccountHolder: z.string().trim().min(2),
  address: z.string().trim().min(5),
  driverFeePerDay: z.coerce.number().int().min(0),
});
