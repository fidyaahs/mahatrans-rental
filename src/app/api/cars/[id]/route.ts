import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { carUpsertSchema } from "@/lib/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const car = await prisma.car.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
    });

    if (!car) {
      return NextResponse.json({ error: "Mobil tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ car });
  } catch (error) {
    console.error("GET /api/cars/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memuat detail mobil" },
      { status: 500 }
    );
  }
}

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

    // Allow quick availability toggle or full update
    if (
      typeof body.isAvailable === "boolean" &&
      Object.keys(body).length === 1
    ) {
      const updated = await prisma.car.update({
        where: { id },
        data: { isAvailable: body.isAvailable },
      });
      return NextResponse.json({ car: updated });
    }

    const parsed = carUpsertSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data tidak valid" },
        { status: 400 }
      );
    }

    const updated = await prisma.car.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ car: updated });
  } catch (error) {
    console.error("PATCH /api/cars/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data mobil" },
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
    await prisma.car.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/cars/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus mobil" },
      { status: 500 }
    );
  }
}
