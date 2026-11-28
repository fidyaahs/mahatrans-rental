import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // 1. Seed default Admin account (admin / m4h4admin)
  const passwordHash = await bcrypt.hash("m4h4admin", 10);
  await prisma.admin.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      name: "Admin M4H4 Trans",
      passwordHash,
    },
  });

  // 2. Seed default Rental Settings
  await prisma.rentalSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      businessName: "M4H4 Trans",
      whatsappNumber: "6281234567890",
      bankName: "BCA",
      bankAccountNumber: "1234567890",
      bankAccountHolder: "M4H4 Trans",
      address: "Hubungi admin via WhatsApp untuk lokasi garasi & pengambilan unit",
      driverFeePerDay: 150000,
    },
  });

  // 3. Seed 5 Cars with exact M4H4 Trans pricing
  const cars = [
    {
      slug: "toyota-innova-reborn",
      name: "Toyota Innova Reborn",
      brand: "Toyota",
      category: "MPV Premium",
      pricePerDay: 600000,
      transmission: "Matic / Manual",
      seats: 7,
      fuelType: "Diesel / Bensin",
      year: 2022,
      plateNumber: "B 1444 MHT",
      imageUrl: "/images/cars/innova-reborn.jpg",
      description:
        "Kenyamanan kelas eksekutif untuk perjalanan bisnis, wisata keluarga, maupun tamu VIP. Kabin luas, suspensi empuk, dan performa tangguh di segala rute.",
      features: [
        "Kabin Luas 7 Penumpang",
        "AC Double Blower Dingin",
        "Suspensi Nyaman & Senyap",
        "Unit Bersih & Wangi",
      ],
      isAvailable: true,
    },
    {
      slug: "mitsubishi-xpander",
      name: "Mitsubishi Xpander",
      brand: "Mitsubishi",
      category: "MPV Keluarga",
      pricePerDay: 400000,
      transmission: "Matic",
      seats: 7,
      fuelType: "Bensin",
      year: 2023,
      plateNumber: "B 2404 MHT",
      imageUrl: "/images/cars/mitsubishi-xpander.jpg",
      description:
        "MPV modern dengan desain gagah dan bantingan suspensi terbaik di kelasnya. Cocok untuk perjalanan dalam maupun luar kota bersama keluarga.",
      features: [
        "7 Penumpang Lega",
        "Head Unit Touchscreen",
        "Ground Clearance Tinggi",
        "Irit & Responsif",
      ],
      isAvailable: true,
    },
    {
      slug: "suzuki-xl7",
      name: "Suzuki XL7",
      brand: "Suzuki",
      category: "SUV / Crossover",
      pricePerDay: 400000,
      transmission: "Matic",
      seats: 7,
      fuelType: "Bensin",
      year: 2023,
      plateNumber: "B 7704 MHT",
      imageUrl: "/images/cars/suzuki-xl7.jpg",
      description:
        "SUV 7-seater tangguh dan stylish yang siap menemani perjalanan wisata maupun dinas. Posisi berkendara mantap dengan bagasi lapang.",
      features: [
        "Desain SUV Gagah",
        "7 Penumpang Nyaman",
        "AC Digital & Double Blower",
        "Bagasi Luas",
      ],
      isAvailable: true,
    },
    {
      slug: "daihatsu-all-new-xenia",
      name: "Daihatsu All New Xenia",
      brand: "Daihatsu",
      category: "MPV Keluarga",
      pricePerDay: 350000,
      transmission: "Manual / Matic",
      seats: 7,
      fuelType: "Bensin",
      year: 2023,
      plateNumber: "B 3504 MHT",
      imageUrl: "/images/cars/all-new-xenia.jpg",
      description:
        "Pilihan favorit keluarga yang ekonomis, lincah, dan hemat bahan bakar. Model terbaru dengan kabin lega dan fitur keselamatan lengkap.",
      features: [
        "Sangat Irit BBM",
        "7 Penumpang Fleksibel",
        "AC Double Blower",
        "Perawatan Berkala Rutin",
      ],
      isAvailable: true,
    },
    {
      slug: "honda-brio",
      name: "Honda Brio",
      brand: "Honda",
      category: "City Car",
      pricePerDay: 300000,
      transmission: "Matic",
      seats: 5,
      fuelType: "Bensin",
      year: 2023,
      plateNumber: "B 3004 MHT",
      imageUrl: "/images/cars/honda-brio.jpg",
      description:
        "City car lincah, stylish, dan super irit untuk mobilitas harian di dalam kota. Mudah diparkir dengan performa mesin responsif khas Honda.",
      features: [
        "Super Irit BBM",
        "Lincah di Jalan Kota",
        "5 Penumpang Nyaman",
        "Audio Bluetooth",
      ],
      isAvailable: true,
    },
  ];

  for (const car of cars) {
    await prisma.car.upsert({
      where: { slug: car.slug },
      update: {
        name: car.name,
        brand: car.brand,
        category: car.category,
        pricePerDay: car.pricePerDay,
        transmission: car.transmission,
        seats: car.seats,
        fuelType: car.fuelType,
        year: car.year,
        imageUrl: car.imageUrl,
        description: car.description,
        features: car.features,
      },
      create: car,
    });
  }

  console.log("Seed M4H4 Trans berhasil! 5 mobil + 1 admin + pengaturan siap.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
