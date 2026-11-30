import { notFound } from "next/navigation";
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
    whatsappNumber: "6281234567890",
    bankName: "BCA",
    bankAccountNumber: "1234567890",
    bankAccountHolder: "M4H4 Trans",
    address: "Hubungi admin via WhatsApp untuk lokasi garasi & pengambilan unit",
    driverFeePerDay: 150000,
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f3f1ec] dark:bg-[#09090b] transition-colors">
      <Navbar />
      <BookingFormPage
        car={car}
        setting={setting}
        initialStartDate={query.startDate}
        initialEndDate={query.endDate}
      />
      <Footer whatsappNumber={setting.whatsappNumber} address={setting.address} />
    </div>
  );
}
