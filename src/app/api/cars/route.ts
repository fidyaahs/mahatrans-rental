import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { carUpsertSchema } from "@/lib/validation";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export async function GET(request: NextRequest) {
  try {
    const onlyAvailable = request.nextUrl.searchParams.get("available") === "true";
    const cars = await prisma.car.findMany({
      where: onlyAvailable ? { isAvailable: true } : undefined,
      orderBy: [{ pricePerDay: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json({ cars });
  } catch (error) {
    console.error("GET /api/cars error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar mobil" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = carUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data mobil tidak valid" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const baseSlug = slugify(data.name);
    const existing = await prisma.car.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const car = await prisma.car.create({
      data: {
        slug,
        name: data.name,
        brand: data.brand,
        category: data.category,
        pricePerDay: data.pricePerDay,
        transmission: data.transmission,
        seats: data.seats,
        fuelType: data.fuelType,
        year: data.year,
        plateNumber: data.plateNumber || null,
        imageUrl: data.imageUrl,
        description: data.description,
        features: data.features,
        isAvailable: data.isAvailable,
      },
    });

    return NextResponse.json({ car }, { status: 201 });
  } catch (error) {
    console.error("POST /api/cars error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan mobil" },
      { status: 500 }
    );
  }
}
