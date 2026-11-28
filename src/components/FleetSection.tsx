"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import { Users, Fuel, Settings2, Check, Sparkles } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import BookingModal, { CarItem, SettingItem } from "./BookingModal";

interface FleetSectionProps {
  cars: CarItem[];
  setting: SettingItem;
}

export default function FleetSection({ cars, setting }: FleetSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [activeCar, setActiveCar] = useState<CarItem | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(["Semua"]);
    cars.forEach((c) => set.add(c.category));
    return Array.from(set);
  }, [cars]);

  const filteredCars = useMemo(() => {
    if (selectedCategory === "Semua") return cars;
    return cars.filter((c) => c.category === selectedCategory);
  }, [cars, selectedCategory]);

  return (
    <section id="armada" className="py-20 sm:py-24 relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              Armada M4H4 Trans
            </span>
            <h2 className="mt-3 font-[var(--font-outfit)] text-3xl sm:text-4xl font-extrabold text-white">
              Pilih Mobil &amp; Daftar Harga
            </h2>
            <p className="mt-2 text-sm sm:text-base text-zinc-400 max-w-xl">
              Semua unit selalu dalam kondisi prima, bersih, wangi, dan diservis rutin.
              Harga transparan per hari tanpa biaya tersembunyi.
            </p>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                  selectedCategory === cat
                    ? "gold-button shadow-md"
                    : "border border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-amber-500/40 hover:text-amber-300"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Cars Grid */}
        <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {filteredCars.map((car) => (
            <div
              key={car.id}
              className="luxury-card group flex flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:border-amber-400/45 hover:shadow-2xl hover:shadow-amber-500/10"
            >
              {/* Image */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-950">
                <Image
                  src={car.imageUrl}
                  alt={car.name}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0e0e11] via-transparent to-transparent" />
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span className="rounded-full bg-black/70 backdrop-blur-md border border-amber-500/30 px-3 py-1 text-[11px] font-semibold text-amber-300">
                    {car.category}
                  </span>
                </div>
                <div className="absolute top-3 right-3">
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold backdrop-blur-md border ${
                      car.isAvailable
                        ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                        : "bg-rose-500/20 border-rose-400/40 text-rose-300"
                    }`}
                  >
                    {car.isAvailable ? "Tersedia" : "Sedang Disewa"}
                  </span>
                </div>
              </div>

              {/* Content */}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-zinc-400">{car.brand} • {car.year}</p>
                    <h3 className="text-xl font-bold text-white group-hover:text-amber-300 transition-colors">
                      {car.name}
                    </h3>
                  </div>
                </div>

                {/* Price Highlight */}
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-2xl font-extrabold gold-gradient-text">
                    {formatRupiah(car.pricePerDay)}
                  </span>
                  <span className="text-xs text-zinc-400">/ hari</span>
                </div>

                {/* Specs Row */}
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-2.5 text-xs text-zinc-300">
                  <div className="flex flex-col items-center gap-1 text-center">
                    <Users className="h-4 w-4 text-amber-400" />
                    <span>{car.seats} Kursi</span>
                  </div>
                  <div className="flex flex-col items-center gap-1 text-center border-x border-zinc-800/80 px-1">
                    <Settings2 className="h-4 w-4 text-amber-400" />
                    <span className="truncate max-w-full">{car.transmission}</span>
                  </div>
                  <div className="flex flex-col items-center gap-1 text-center">
                    <Fuel className="h-4 w-4 text-amber-400" />
                    <span className="truncate max-w-full">{car.fuelType}</span>
                  </div>
                </div>

                <p className="mt-3.5 text-xs leading-relaxed text-zinc-400 line-clamp-2">
                  {car.description}
                </p>

                {/* Features */}
                {car.features.length > 0 && (
                  <ul className="mt-4 space-y-1.5 text-xs text-zinc-300">
                    {car.features.slice(0, 3).map((feat, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-6 pt-2">
                  <button
                    type="button"
                    disabled={!car.isAvailable}
                    onClick={() => setActiveCar(car)}
                    className={`w-full rounded-xl py-3 text-sm font-bold transition-all ${
                      car.isAvailable
                        ? "gold-button cursor-pointer"
                        : "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                    }`}
                  >
                    {car.isAvailable ? "Sewa Unit Ini" : "Unit Tidak Tersedia"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {activeCar && (
        <BookingModal
          car={activeCar}
          setting={setting}
          onClose={() => setActiveCar(null)}
        />
      )}
    </section>
  );
}
