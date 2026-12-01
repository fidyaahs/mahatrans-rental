import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { z } from "zod";

const updateBookingSchema = z.object({
  status: z
    .enum(["PENDING", "CONFIRMED", "ONGOING", "COMPLETED", "CANCELLED"])
    .optional(),
  pickupTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  returnTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateBookingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data pembaruan pesanan tidak valid" },
        { status: 400 }
      );
    }

    // Prevent double-booking when Admin confirms or activates a booking
    if (
      parsed.data.status === "CONFIRMED" ||
      parsed.data.status === "ONGOING"
    ) {
      const target = await prisma.booking.findUnique({
        where: { id },
        select: { id: true, carId: true, startDate: true, endDate: true },
      });

      if (!target) {
        return NextResponse.json(
          { error: "Pesanan tidak ditemukan" },
          { status: 404 }
        );
      }

      const conflict = await prisma.booking.findFirst({
        where: {
          id: { not: target.id },
          carId: target.carId,
          status: { in: ["CONFIRMED", "ONGOING"] },
          AND: [
            { startDate: { lte: target.endDate } },
            { endDate: { gte: target.startDate } },
          ],
        },
        select: { bookingCode: true, customerName: true },
      });

      if (conflict) {
        return NextResponse.json(
          {
            error: `Jadwal bentrok! Unit ini sudah terkonfirmasi/disewa oleh ${conflict.customerName} (${conflict.bookingCode}) pada tanggal tersebut.`,
          },
          { status: 409 }
        );
      }
    }

    const booking = await prisma.booking.update({
      where: { id },
      data: parsed.data,
      include: { car: true },
    });

    return NextResponse.json({ booking });
  } catch (error) {
    console.error("PATCH /api/bookings/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui pesanan" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    await prisma.booking.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/bookings/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus pesanan" },
      { status: 500 }
    );
  }
}
