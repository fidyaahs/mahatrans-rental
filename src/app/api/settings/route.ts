import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { settingUpdateSchema } from "@/lib/validation";

export async function GET() {
  try {
    let setting = await prisma.rentalSetting.findUnique({
      where: { id: "default" },
    });

    if (!setting) {
      setting = await prisma.rentalSetting.create({
        data: { id: "default" },
      });
    }

    return NextResponse.json({ setting });
  } catch (error) {
    console.error("GET /api/settings error:", error);
    return NextResponse.json(
      { error: "Gagal memuat pengaturan rental" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = settingUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Pengaturan tidak valid" },
        { status: 400 }
      );
    }

    const setting = await prisma.rentalSetting.upsert({
      where: { id: "default" },
      update: parsed.data,
      create: { id: "default", ...parsed.data },
    });

    return NextResponse.json({ setting });
  } catch (error) {
    console.error("PATCH /api/settings error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan" },
      { status: 500 }
    );
  }
}
