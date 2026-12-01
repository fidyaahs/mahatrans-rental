import Image from "next/image";
import Link from "next/link";
import {
  ShieldCheck,
  IdCard,
  Bike,
  Clock,
  CheckCircle2,
  ArrowRight,
  Search,
  Sparkles,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FleetSection from "@/components/FleetSection";
import ScrollReveal from "@/components/ScrollReveal";
import { formatRupiah } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [cars, settingRow, activeBookings] = await Promise.all([
    prisma.car.findMany({
      orderBy: [{ pricePerDay: "desc" }, { createdAt: "asc" }],
    }),
    prisma.rentalSetting.findUnique({ where: { id: "default" } }),
    prisma.booking.findMany({
      where: {
        status: { in: ["CONFIRMED", "ONGOING"] },
      },
      select: {
        carId: true,
        startDate: true,
        endDate: true,
      },
    }),
  ]);

  const setting = settingRow ?? {
    businessName: "M4H4 Trans",
    whatsappNumber: "6281234567890",
    bankName: "BCA",
    bankAccountNumber: "1234567890",
    bankAccountHolder: "M4H4 Trans",
    address: "Hubungi admin via WhatsApp untuk lokasi garasi & pengambilan unit",
    driverFeePerDay: 150000,
  };

  const bookedRanges = activeBookings.map((b) => ({
    carId: b.carId,
    startDate: b.startDate.toISOString().slice(0, 10),
    endDate: b.endDate.toISOString().slice(0, 10),
  }));

  const featuredCar = cars[0];
  const minPrice =
    cars.length > 0 ? Math.min(...cars.map((c) => c.pricePerDay)) : 300000;

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#09090b] transition-colors">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden border-b border-[#d4af37]/20">
          <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-[420px] w-[760px] rounded-full bg-[#d4af37]/15 dark:bg-amber-500/10 blur-[130px]" />

          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 relative">
            <div className="grid gap-8 lg:gap-10 lg:grid-cols-12 items-center">
              <ScrollReveal className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/40 bg-[#d4af37]/15 px-4 py-1.5 text-xs font-bold text-[#8a6a10] dark:text-amber-300">
                  <Sparkles className="h-3.5 w-3.5 text-[#b88e19] dark:text-amber-400" />
                  M4H4 Trans Car Rental • Booking Online 24/7
                </div>

                <h1 className="font-[var(--font-outfit)] text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-zinc-900 dark:text-white leading-[1.1]">
                  Sewa Mobil{" "}
                  <span className="gold-gradient-text">Nyaman, Terawat</span>{" "}
                  &amp; Harga Transparan
                </h1>

                <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
                  Nikmati perjalanan bisnis maupun liburan keluarga bersama{" "}
                  <strong className="text-zinc-900 dark:text-zinc-200">M4H4 Trans</strong>.
                  Tersedia Innova Reborn, Mitsubishi Xpander, Suzuki XL7, All New Xenia, dan
                  Honda Brio mulai dari{" "}
                  <strong className="text-[#9e7812] dark:text-amber-300">
                    {formatRupiah(minPrice)}/hari
                  </strong>
                  .
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="#armada"
                    className="gold-button inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm shadow-md"
                  >
                    Pilih Tanggal &amp; Armada
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/cek-pesanan"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#d4af37]/30 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/80 px-6 py-3.5 text-sm font-semibold text-zinc-800 dark:text-zinc-200 hover:border-[#d4af37] hover:text-[#8a6a10] dark:hover:text-amber-300 transition-all"
                  >
                    <Search className="h-4 w-4" />
                    Cek Status Pesanan
                  </Link>
                </div>

                {/* Quick Trust Highlights */}
                <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#d4af37]/20 dark:border-zinc-800/80 max-w-lg">
                  <div>
                    <p className="text-2xl font-extrabold gold-gradient-text">
                      {cars.length} Unit
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">Armada Pilihan</p>
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold gold-gradient-text">
                      300rb
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">Mulai Per Hari</p>
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold gold-gradient-text">
                      Cepat
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">Konfirmasi WA</p>
                  </div>
                </div>
              </ScrollReveal>

              {/* Hero Right Card — Seamless frameless edge-to-edge design */}
              <ScrollReveal delayMs={120} className="lg:col-span-5">
                <div className="luxury-card relative overflow-hidden rounded-3xl">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-900">
                    <Image
                      src={featuredCar?.imageUrl || "/images/cars/innova-reborn.jpg"}
                      alt={featuredCar?.name || "Toyota Innova Reborn"}
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 42vw"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-[#f3d37a] font-semibold">
                          Unit Favorit
                        </span>
                        <p className="text-xl font-bold text-white">
                          {featuredCar?.name || "Toyota Innova Reborn"}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-extrabold text-[#f3d37a]">
                          {formatRupiah(featuredCar?.pricePerDay || 600000)}
                        </p>
                        <p className="text-[11px] text-zinc-300">per hari</p>
                      </div>
                    </div>
                  </div>

                  {/* Unified Bottom Info Strip (merges smoothly with card, no separate inner boxes) */}
                  <div className="grid grid-cols-2 divide-x divide-[#d4af37]/20 dark:divide-zinc-800/80 border-t border-[#d4af37]/20 dark:border-zinc-800/80 text-xs">
                    <div className="px-3.5 sm:px-5 py-3.5 sm:py-4 flex items-center gap-2 sm:gap-3">
                      <IdCard className="h-5 w-5 text-[#b88e19] dark:text-amber-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-zinc-900 dark:text-zinc-100 truncate">
                          Syarat KTP
                        </p>
                        <p className="text-[11px] text-zinc-600 dark:text-zinc-400 truncate">
                          KTP Asli Aktif
                        </p>
                      </div>
                    </div>
                    <div className="px-3.5 sm:px-5 py-3.5 sm:py-4 flex items-center gap-2 sm:gap-3">
                      <Bike className="h-5 w-5 text-[#b88e19] dark:text-amber-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-zinc-900 dark:text-zinc-100 truncate">
                          Motor Jaminan
                        </p>
                        <p className="text-[11px] text-zinc-600 dark:text-zinc-400 truncate">
                          Tahun 2019 ke Atas
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* FLEET & DATE FILTER SECTION */}
        <FleetSection cars={cars} setting={setting} bookedRanges={bookedRanges} />

        {/* REQUIREMENTS SECTION */}
        <section
          id="syarat"
          className="border-y border-[#d4af37]/20 bg-zinc-50/70 dark:bg-[#0d0d11] py-12 sm:py-16 transition-colors"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/40 bg-[#d4af37]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#8a6a10] dark:text-amber-300">
                <ShieldCheck className="h-3.5 w-3.5 text-[#b88e19] dark:text-amber-400" />
                Ketentuan Sewa
              </span>
              <h2 className="mt-3 font-[var(--font-outfit)] text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white">
                Persyaratan Sewa Mobil
              </h2>
              <p className="mt-2 text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
                Proses mudah dan tidak berbelit. Cukup siapkan persyaratan utama
                berikut saat pengambilan unit mobil:
              </p>
            </ScrollReveal>

            <div className="grid gap-6 md:grid-cols-3">
              <ScrollReveal delayMs={0} className="luxury-card rounded-2xl p-6 space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#d4af37]/15 border border-[#d4af37]/35 text-[#9e7812] dark:text-amber-300">
                  <IdCard className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
                  1. KTP Asli Penyewa
                </h3>
                <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Wajib menyertakan{" "}
                  <strong className="text-zinc-900 dark:text-zinc-200">KTP Asli</strong>{" "}
                  yang masih berlaku sesuai identitas pemesan sebagai dokumen
                  verifikasi resmi selama masa sewa.
                </p>
              </ScrollReveal>

              <ScrollReveal delayMs={100} className="luxury-card rounded-2xl p-6 space-y-4 border-[#d4af37]/40">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#d4af37]/15 border border-[#d4af37]/35 text-[#9e7812] dark:text-amber-300">
                  <Bike className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
                  2. Motor Jaminan 2019 ke Atas
                </h3>
                <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Wajib menitipkan{" "}
                  <strong className="text-[#9e7812] dark:text-amber-300">
                    sepeda motor keluaran tahun 2019 ke atas
                  </strong>{" "}
                  beserta STNK asli dalam kondisi normal selama masa penyewaan
                  berlangsung.
                </p>
              </ScrollReveal>

              <ScrollReveal delayMs={200} className="luxury-card rounded-2xl p-6 space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#d4af37]/15 border border-[#d4af37]/35 text-[#9e7812] dark:text-amber-300">
                  <Clock className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
                  3. Ketepatan Waktu &amp; Kondisi Unit
                </h3>
                <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Unit diserahkan dalam keadaan bersih dan siap pakai. Pengembalian
                  sesuai jadwal dan kondisi awal agar jaminan dapat langsung
                  diambil kembali.
                </p>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* HOW TO BOOK SECTION */}
        <section id="cara-sewa" className="py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
              <h2 className="font-[var(--font-outfit)] text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white">
                Cara Booking di M4H4 Trans
              </h2>
              <p className="mt-2 text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
                Tanpa perlu daftar akun — cukup 3 langkah cepat dari HP Anda.
              </p>
            </ScrollReveal>

            <div className="grid gap-6 md:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Pilih Tanggal & Armada",
                  desc: "Pilih tanggal sewa untuk langsung melihat unit yang tersedia, lalu klik Sewa Unit Ini.",
                },
                {
                  step: "02",
                  title: "Isi Data & Jaminan",
                  desc: "Lengkapi data diri (NIK KTP) serta detail motor jaminan tahun 2019 ke atas. Sistem otomatis menghitung total biaya.",
                },
                {
                  step: "03",
                  title: "Konfirmasi & Ambil Unit",
                  desc: "Dapatkan Kode Booking, konfirmasi lewat tombol WhatsApp, lalu serah terima unit dengan KTP & motor jaminan.",
                },
              ].map((item, idx) => (
                <ScrollReveal
                  key={item.step}
                  delayMs={idx * 100}
                  className="luxury-card rounded-2xl p-6 relative"
                >
                  <span className="font-[var(--font-outfit)] text-4xl font-extrabold text-[#d4af37]/35">
                    {item.step}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-[#b88e19] dark:text-amber-400 shrink-0" />
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {item.desc}
                  </p>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer whatsappNumber={setting.whatsappNumber} address={setting.address} />
    </div>
  );
}
