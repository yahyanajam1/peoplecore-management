import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { logConfigChange } from "@/lib/seed";
import { HolidayCalendar } from "@/models/HolidayCalendar";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const items = await HolidayCalendar.find({})
      .sort({ year: -1, name: 1 })
      .lean();
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, "Failed to fetch holiday calendars.");
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const body = await req.json();
    const name = String(body.name || "").trim();
    const year = Number(body.year || new Date().getFullYear());

    if (!name) {
      return NextResponse.json(
        { error: "Calendar name is required." },
        { status: 400 }
      );
    }

    const created = await HolidayCalendar.create({
      name,
      year,
      legalEntity: String(body.legalEntity || "Default Entity").trim(),
      state: String(body.state || "").trim(),
      locations: Array.isArray(body.locations) ? body.locations : [],
      optionalHolidayQuota: Math.max(0, Number(body.optionalHolidayQuota ?? 2)),
      holidays: Array.isArray(body.holidays) ? body.holidays : [],
      isActive: Boolean(body.isActive ?? true),
    });

    await logConfigChange(
      auth.session.email,
      "HOLIDAY_CALENDAR",
      "CREATE",
      `Created holiday calendar "${created.name}" (${created.year})`
    );

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create holiday calendar.");
  }
}
