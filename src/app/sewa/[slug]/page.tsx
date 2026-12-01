import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, MessageCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BookingFormPage from "@/components/BookingFormPage";

export const dynamic = "force-dynamic";

export default async function SewaUnitPage(props: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ startDate?: string; endDate?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([
    props.params,
    props.searchParams,
  ]);

  const [car, settingRow] = await Promise.all([
    prisma.car.findFirst({
      where: {
        OR: [{ slug }, { id: slug }],
      },
    }),
    prisma.rentalSetting.findUnique({ where: { id: "default" } }),
  ]);

  if (!car) {
    notFound();
  }

  const setting = settingRow ?? {
    businessName: "M4H4 Trans",
    whatsappNumber: "6282226662422",
    bankName: "BCA",
    bankAccountNumber: "1234567890",
    bankAccountHolder: "M4H4 Trans",
    address: "Hubungi admin via WhatsApp untuk lokasi garasi & pengambilan unit",
    driverFeePerDay: 150000,
  };

  const cleanWa = setting.whatsappNumber
    .replace(/\D/g, "")
    .replace(/^0/, "62");

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#09090b] transition-colors">
      <Navbar />
      {car.isAvailable ? (
        <BookingFormPage
          car={car}
          setting={setting}
          initialStartDate={query.startDate}
          initialEndDate={query.endDate}
        />
      ) : (
        <main className="flex-1 py-8 sm:py-12">
          <div className="mx-auto max-w-xl px-4 sm:px-6 lg:px-8 space-y-4">
            <Link
              href="/#armada"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-[#9e7812] dark:hover:text-amber-300 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali ke Daftar Armada
            </Link>

            <div className="animate-fade-up luxury-card rounded-2xl sm:rounded-3xl overflow-hidden">
              <div className="relative h-52 w-full bg-zinc-900">
                <Image
                  src={car.imageUrl}
                  alt={car.name}
                  fill
                  sizes="(max-width: 640px) 100vw, 576px"
                  className="object-cover opacity-70"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute top-3 right-3">
                  <span className="rounded-full border border-rose-400/50 bg-rose-500/25 px-3 py-1 text-xs font-bold text-rose-100 backdrop-blur-md">
                    Unit Tidak Tersedia
                  </span>
                </div>
                <div className="absolute bottom-4 left-5 right-5">
                  <p className="text-xs font-semibold text-[#f3d37a]">
                    {car.category} • {car.year}
                  </p>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-white">
                    {car.name}
                  </h1>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <div className="flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-500/10 p-4 text-xs sm:text-sm text-rose-800 dark:text-rose-200">
                  <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                  <div>
                    <p className="font-bold">
                      Maaf, unit ini sedang tidak tersedia untuk disewa saat ini.
                    </p>
                    <p className="mt-1 opacity-90">
                      Anda dapat memilih unit armada lainnya yang tersedia atau
                      menghubungi Admin via WhatsApp untuk menanyakan jadwal
                      ketersediaan berikutnya.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Link
                    href="/#armada"
                    className="gold-button flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold shadow-sm"
                  >
                    Lihat Armada Tersedia
                  </Link>
                  <a
                    href={`https://api.whatsapp.com/send?phone=${cleanWa}&text=${encodeURIComponent(
                      `Halo Admin *${setting.businessName}*, saya ingin menanyakan kapan unit *${car.name}* tersedia untuk disewa.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-500 transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Tanya Admin via WA
                  </a>
                </div>
              </div>
            </div>
          </div>
        </main>
      )}
      <Footer
        whatsappNumber={setting.whatsappNumber}
        address={setting.address}
      />
    </div>
  );
}
