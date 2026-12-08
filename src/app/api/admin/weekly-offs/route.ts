import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { logConfigChange } from "@/lib/seed";
import { WeeklyOffPolicy } from "@/models/WeeklyOffPolicy";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const items = await WeeklyOffPolicy.find({}).sort({ createdAt: 1 }).lean();
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, "Failed to fetch weekly-off policies.");
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const body = await req.json();
    const name = String(body.name || "").trim();

    if (!name) {
      return NextResponse.json(
        { error: "Weekly-off policy name is required." },
        { status: 400 }
      );
    }

    const created = await WeeklyOffPolicy.create({
      name,
      description: String(body.description || "").trim(),
      locations: Array.isArray(body.locations) ? body.locations : [],
      patternType: body.patternType || "FIXED",
      offDays: Array.isArray(body.offDays)
        ? body.offDays
        : ["SATURDAY", "SUNDAY"],
      alternateWeeks: Array.isArray(body.alternateWeeks)
        ? body.alternateWeeks
        : [],
      isActive: Boolean(body.isActive ?? true),
    });

    await logConfigChange(
      auth.session.email,
      "WEEKLY_OFF",
      "CREATE",
      `Created weekly-off policy "${created.name}"`
    );

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create weekly-off policy.");
  }
}
