import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { createBookingSchema } from "@/lib/validation";
import { calculateDays, generateBookingCode } from "@/lib/format";

function maskKtp(ktp: string): string {
  if (ktp.length < 8) return "****";
  return `${ktp.slice(0, 4)}********${ktp.slice(-4)}`;
}

export async function GET(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get("code")?.trim().toUpperCase();

    if (code) {
      const [booking, setting] = await Promise.all([
        prisma.booking.findUnique({
          where: { bookingCode: code },
          include: { car: true },
        }),
        prisma.rentalSetting.findUnique({
          where: { id: "default" },
        }),
      ]);

      if (!booking) {
        return NextResponse.json(
          { error: "Kode booking tidak ditemukan. Periksa kembali kode Anda." },
          { status: 404 }
        );
      }

      return NextResponse.json({
        booking: {
          ...booking,
          customerKtpNumber: maskKtp(booking.customerKtpNumber),
          ktpImageUrl: null,
          selfieKtpImageUrl: null,
        },
        setting,
      });
    }

    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const status = request.nextUrl.searchParams.get("status");
    const bookings = await prisma.booking.findMany({
      where:
        status && status !== "ALL"
          ? {
              status: status as
                | "PENDING"
                | "CONFIRMED"
                | "ONGOING"
                | "COMPLETED"
                | "CANCELLED",
            }
          : undefined,
      // Explicitly omit heavy Base64 ktpImageUrl & selfieKtpImageUrl from the list endpoint
      // so the Admin dashboard stays fast and well below Vercel's 4.5 MB payload limit.
      select: {
        id: true,
        bookingCode: true,
        carId: true,
        customerName: true,
        customerPhone: true,
        customerKtpNumber: true,
        customerAddress: true,
        faceMatchScore: true,
        faceMatchStatus: true,
        guaranteeMotorBrand: true,
        guaranteeMotorYear: true,
        guaranteeMotorPlate: true,
        startDate: true,
        endDate: true,
        pickupTime: true,
        returnTime: true,
        totalDays: true,
        withDriver: true,
        totalPrice: true,
        notes: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        car: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ bookings });
  } catch (error) {
    console.error("GET /api/bookings error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data pesanan" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Data pemesanan tidak valid",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const startIso = data.startDate.slice(0, 10);
    const endIso = data.endDate.slice(0, 10);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(startIso) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(endIso)
    ) {
      return NextResponse.json(
        { error: "Format tanggal sewa tidak valid" },
        { status: 400 }
      );
    }

    // Compare against current WIB (UTC+7) calendar date to block past-date bookings
    const todayWibStr = new Date(Date.now() + 7 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    if (startIso < todayWibStr) {
      return NextResponse.json(
        { error: "Tanggal mulai sewa tidak boleh lebih awal dari hari ini" },
        { status: 400 }
      );
    }

    const startDate = new Date(`${startIso}T00:00:00.000Z`);
    const endDate = new Date(`${endIso}T00:00:00.000Z`);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return NextResponse.json(
        { error: "Format tanggal sewa tidak valid" },
        { status: 400 }
      );
    }

    if (endDate < startDate) {
      return NextResponse.json(
        { error: "Tanggal selesai harus sama atau setelah tanggal mulai sewa" },
        { status: 400 }
      );
    }

    // Run lookups in parallel to minimize latency
    const [car, overlapping, setting] = await Promise.all([
      prisma.car.findUnique({ where: { id: data.carId } }),
      prisma.booking.findFirst({
        where: {
          carId: data.carId,
          status: { in: ["CONFIRMED", "ONGOING"] },
          AND: [
            { startDate: { lte: endDate } },
            { endDate: { gte: startDate } },
          ],
        },
      }),
      prisma.rentalSetting.findUnique({
        where: { id: "default" },
      }),
    ]);

    if (!car) {
      return NextResponse.json(
        { error: "Armada mobil tidak ditemukan" },
        { status: 404 }
      );
    }

    if (!car.isAvailable) {
      return NextResponse.json(
        { error: "Maaf, unit ini sedang tidak tersedia untuk disewa" },
        { status: 409 }
      );
    }

    if (overlapping) {
      return NextResponse.json(
        {
          error:
            "Unit ini sudah terjadwal di rentang tanggal tersebut. Silakan pilih tanggal lain atau unit lainnya.",
        },
        { status: 409 }
      );
    }

    const totalDays = calculateDays(startDate, endDate);
    const driverFee = data.withDriver ? setting?.driverFeePerDay ?? 150000 : 0;
    const totalPrice = (car.pricePerDay + driverFee) * totalDays;

    const bookingCode = generateBookingCode();

    const booking = await prisma.booking.create({
      data: {
        bookingCode,
        carId: car.id,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        customerKtpNumber: data.customerKtpNumber,
        customerAddress: data.customerAddress,
        ktpImageUrl: data.ktpImageUrl,
        selfieKtpImageUrl: data.selfieKtpImageUrl,
        faceMatchScore: data.faceMatchScore,
        faceMatchStatus: data.faceMatchStatus,
        guaranteeMotorBrand: data.guaranteeMotorBrand,
        guaranteeMotorYear: data.guaranteeMotorYear,
        guaranteeMotorPlate: data.guaranteeMotorPlate.toUpperCase(),
        startDate,
        endDate,
        pickupTime: data.pickupTime || "09:00",
        returnTime: data.returnTime || data.pickupTime || "09:00",
        totalDays,
        withDriver: data.withDriver,
        totalPrice,
        notes: data.notes || null,
        status: "PENDING",
      },
      include: { car: true },
    });

    return NextResponse.json({ booking, setting }, { status: 201 });
  } catch (error) {
    console.error("POST /api/bookings error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan pesanan" },
      { status: 500 }
    );
  }
}
