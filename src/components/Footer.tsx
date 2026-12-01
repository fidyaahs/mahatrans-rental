import Link from "next/link";
import Image from "next/image";
import { Phone, MapPin } from "lucide-react";

interface FooterProps {
  whatsappNumber?: string;
  address?: string;
}

export default function Footer({
  whatsappNumber = "6281234567890",
  address = "Hubungi admin via WhatsApp untuk lokasi garasi & pengambilan unit",
}: FooterProps) {
  const cleanWa = whatsappNumber.replace(/\D/g, "");

  return (
    <footer className="mt-auto border-t border-[#d4af37]/20 bg-zinc-50 dark:bg-[#060608] transition-colors">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-3">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#d4af37]/45 bg-zinc-900">
                <Image
                  src="/images/logo-m4h4.jpg"
                  alt="M4H4 Trans"
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </div>
              <div>
                <h3 className="font-[var(--font-outfit)] text-lg font-extrabold tracking-wider gold-gradient-text">
                  M4H4 TRANS
                </h3>
                <p className="text-xs tracking-[0.2em] text-zinc-500 dark:text-zinc-400 uppercase">
                  Car Rental
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Solusi sewa mobil terpercaya dengan armada bersih, terawat, dan harga
              transparan. Siap menemani perjalanan bisnis maupun liburan keluarga Anda.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-300">
              Menu Cepat
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-zinc-600 dark:text-zinc-400">
              <li>
                <Link
                  href="/#armada"
                  className="hover:text-[#9e7812] dark:hover:text-amber-300 transition-colors"
                >
                  Daftar Armada &amp; Harga
                </Link>
              </li>
              <li>
                <Link
                  href="/#syarat"
                  className="hover:text-[#9e7812] dark:hover:text-amber-300 transition-colors"
                >
                  Persyaratan Sewa (KTP &amp; Motor 2019+)
                </Link>
              </li>
              <li>
                <Link
                  href="/cek-pesanan"
                  className="hover:text-[#9e7812] dark:hover:text-amber-300 transition-colors"
                >
                  Cek Status Pemesanan
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-300">
              Kontak &amp; Layanan
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-zinc-600 dark:text-zinc-400">
              <li className="flex items-start gap-2.5">
                <Phone className="h-4 w-4 text-[#b88e19] dark:text-amber-400 shrink-0 mt-0.5" />
                <a
                  href={`https://api.whatsapp.com/send?phone=${cleanWa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#9e7812] dark:hover:text-amber-300 transition-colors"
                >
                  WhatsApp: +{cleanWa}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#b88e19] dark:text-amber-400 shrink-0 mt-0.5" />
                <span>{address}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-[#d4af37]/20 dark:border-zinc-800/80 pt-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <p>&copy; {new Date().getFullYear()} M4H4 Trans Car Rental. All rights reserved.</p>
          <p>Syarat wajib: KTP Asli &amp; Motor Jaminan Tahun 2019 ke Atas.</p>
        </div>
      </div>
    </footer>
  );
}
