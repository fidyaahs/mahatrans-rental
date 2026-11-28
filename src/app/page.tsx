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
import { formatRupiah } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [cars, settingRow] = await Promise.all([
    prisma.car.findMany({
      orderBy: [{ pricePerDay: "desc" }, { createdAt: "asc" }],
    }),
    prisma.rentalSetting.findUnique({ where: { id: "default" } }),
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

  const featuredCar = cars[0];
  const minPrice = cars.length > 0 ? Math.min(...cars.map((c) => c.pricePerDay)) : 300000;

  return (
    <div className="min-h-screen flex flex-col bg-[#09090b]">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden border-b border-amber-500/15">
          {/* Ambient Gold Glow */}
          <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-[420px] w-[760px] rounded-full bg-amber-500/10 blur-[130px]" />

          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8 relative">
            <div className="grid gap-12 lg:grid-cols-12 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-xs font-semibold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  M4H4 Trans Car Rental • Booking Online 24/7
                </div>

                <h1 className="font-[var(--font-outfit)] text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
                  Sewa Mobil{" "}
                  <span className="gold-gradient-text">Nyaman, Terawat</span>{" "}
                  &amp; Harga Transparan
                </h1>

                <p className="text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
                  Nikmati perjalanan bisnis maupun liburan keluarga bersama{" "}
                  <strong className="text-zinc-200">M4H4 Trans</strong>. Tersedia
                  Innova Reborn, Mitsubishi Xpander, Suzuki XL7, All New Xenia, dan
                  Honda Brio mulai dari{" "}
                  <strong className="text-amber-300">{formatRupiah(minPrice)}/hari</strong>.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="#armada"
                    className="gold-button inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm shadow-lg"
                  >
                    Lihat Armada &amp; Pesan
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/cek-pesanan"
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900/80 px-6 py-3.5 text-sm font-semibold text-zinc-200 hover:border-amber-500/50 hover:text-amber-300 transition-all"
                  >
                    <Search className="h-4 w-4" />
                    Cek Status Pesanan
                  </Link>
                </div>

                {/* Quick Trust Highlights */}
                <div className="grid grid-cols-3 gap-4 pt-6 border-t border-zinc-800/80 max-w-lg">
                  <div>
                    <p className="text-2xl font-extrabold text-amber-300">{cars.length} Unit</p>
                    <p className="text-xs text-zinc-400">Armada Pilihan</p>
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-amber-300">300rb</p>
                    <p className="text-xs text-zinc-400">Mulai Per Hari</p>
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-amber-300">Cepat</p>
                    <p className="text-xs text-zinc-400">Konfirmasi WA</p>
                  </div>
                </div>
              </div>

              {/* Hero Right Card */}
              <div className="lg:col-span-5">
                <div className="luxury-card relative overflow-hidden rounded-3xl p-4 shadow-2xl shadow-black/60">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl">
                    <Image
                      src={featuredCar?.imageUrl || "/images/cars/innova-reborn.jpg"}
                      alt={featuredCar?.name || "Toyota Innova Reborn"}
                      fill
                      priority
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
                          Unit Favorit
                        </span>
                        <p className="text-lg font-bold text-white">
                          {featuredCar?.name || "Toyota Innova Reborn"}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-extrabold text-amber-300">
                          {formatRupiah(featuredCar?.pricePerDay || 600000)}
                        </p>
                        <p className="text-[11px] text-zinc-300">per hari</p>
                      </div>
                    </div>
                  </div>

                  {/* Mini Price Strip */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3 flex items-center gap-2.5">
                      <IdCard className="h-5 w-5 text-amber-400 shrink-0" />
                      <div>
                        <p className="font-semibold text-zinc-100">Syarat KTP</p>
                        <p className="text-[11px] text-zinc-400">KTP Asli Aktif</p>
                      </div>
                    </div>
                    <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3 flex items-center gap-2.5">
                      <Bike className="h-5 w-5 text-amber-400 shrink-0" />
                      <div>
                        <p className="font-semibold text-zinc-100">Motor Jaminan</p>
                        <p className="text-[11px] text-zinc-400">Tahun 2019 ke Atas</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FLEET & PRICING SECTION */}
        <FleetSection cars={cars} setting={setting} />

        {/* REQUIREMENTS SECTION */}
        <section
          id="syarat"
          className="border-y border-amber-500/15 bg-[#0d0d11] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-amber-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Ketentuan Sewa
              </span>
              <h2 className="mt-3 font-[var(--font-outfit)] text-3xl sm:text-4xl font-extrabold text-white">
                Persyaratan Sewa Mobil
              </h2>
              <p className="mt-2 text-sm sm:text-base text-zinc-400">
                Proses mudah dan tidak berbelit. Cukup siapkan persyaratan utama
                berikut saat pengambilan unit mobil:
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <div className="luxury-card rounded-2xl p-6 space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300">
                  <IdCard className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-white">1. KTP Asli Penyewa</h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  Wajib menyertakan <strong className="text-zinc-200">KTP Asli</strong>{" "}
                  yang masih berlaku sesuai identitas pemesan sebagai dokumen
                  verifikasi resmi selama masa sewa.
                </p>
              </div>

              <div className="luxury-card rounded-2xl p-6 space-y-4 border-amber-400/35">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300">
                  <Bike className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-white">
                  2. Motor Jaminan 2019 ke Atas
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  Wajib menitipkan{" "}
                  <strong className="text-amber-300">
                    sepeda motor keluaran tahun 2019 ke atas
                  </strong>{" "}
                  beserta STNK asli dalam kondisi normal selama masa penyewaan
                  berlangsung.
                </p>
              </div>

              <div className="luxury-card rounded-2xl p-6 space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300">
                  <Clock className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-white">
                  3. Ketepatan Waktu &amp; Kondisi Unit
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  Unit diserahkan dalam keadaan bersih dan siap pakai. Pengembalian
                  sesuai jadwal dan kondisi awal agar jaminan dapat langsung
                  diambil kembali.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* HOW TO BOOK SECTION */}
        <section id="cara-sewa" className="py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <h2 className="font-[var(--font-outfit)] text-3xl sm:text-4xl font-extrabold text-white">
                Cara Booking di M4H4 Trans
              </h2>
              <p className="mt-2 text-sm sm:text-base text-zinc-400">
                Tanpa perlu daftar akun — cukup 3 langkah cepat dari HP Anda.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Pilih Armada & Tanggal",
                  desc: "Pilih mobil yang sesuai kebutuhan Anda (Innova Reborn, Xpander, XL7, Xenia, atau Brio) lalu klik Sewa Unit Ini.",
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
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-zinc-800/80 bg-zinc-950/70 p-6 relative"
                >
                  <span className="font-[var(--font-outfit)] text-4xl font-extrabold text-amber-400/25">
                    {item.step}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-white flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-amber-400 shrink-0" />
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer whatsappNumber={setting.whatsappNumber} address={setting.address} />
    </div>
  );
}
