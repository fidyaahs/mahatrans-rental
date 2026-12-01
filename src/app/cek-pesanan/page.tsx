import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CekPesananClient from "@/components/CekPesananClient";

export const dynamic = "force-dynamic";

export default async function CekPesananPage() {
  const settingRow = await prisma.rentalSetting.findUnique({
    where: { id: "default" },
  });

  const setting = settingRow ?? {
    businessName: "M4H4 Trans",
    whatsappNumber: "6282226662422",
    bankName: "BCA",
    bankAccountNumber: "1234567890",
    bankAccountHolder: "M4H4 Trans",
    address: "Hubungi admin via WhatsApp untuk lokasi garasi & pengambilan unit",
    driverFeePerDay: 150000,
  };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#09090b] transition-colors">
      <Navbar />
      <Suspense
        fallback={
          <main className="flex-1 flex items-center justify-center py-24 text-zinc-500 dark:text-zinc-400">
            Memuat...
          </main>
        }
      >
        <CekPesananClient initialSetting={setting} />
      </Suspense>
      <Footer
        whatsappNumber={setting.whatsappNumber}
        address={setting.address}
      />
    </div>
  );
}
