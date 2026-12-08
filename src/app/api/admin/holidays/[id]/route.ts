import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { logConfigChange } from "@/lib/seed";
import { HolidayCalendar } from "@/models/HolidayCalendar";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await req.json();
    await connectDB();

    const updateDoc: Record<string, unknown> = {};
    if (body.name !== undefined) updateDoc.name = String(body.name).trim();
    if (body.year !== undefined) updateDoc.year = Number(body.year);
    if (body.legalEntity !== undefined)
      updateDoc.legalEntity = String(body.legalEntity).trim();
    if (body.state !== undefined) updateDoc.state = String(body.state).trim();
    if (body.locations !== undefined) updateDoc.locations = body.locations;
    if (body.optionalHolidayQuota !== undefined)
      updateDoc.optionalHolidayQuota = Math.max(
        0,
        Number(body.optionalHolidayQuota)
      );
    if (body.holidays !== undefined) updateDoc.holidays = body.holidays;
    if (body.isActive !== undefined)
      updateDoc.isActive = Boolean(body.isActive);

    const updated = await HolidayCalendar.findByIdAndUpdate(id, updateDoc, {
      new: true,
      runValidators: true,
    }).lean();

    if (!updated) {
      return NextResponse.json(
        { error: "Holiday calendar not found." },
        { status: 404 }
      );
    }

    await logConfigChange(
      auth.session.email,
      "HOLIDAY_CALENDAR",
      "UPDATE",
      `Updated calendar "${updated.name}" (${updated.holidays?.length || 0} holidays)`
    );

    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update holiday calendar.");
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    await connectDB();

    const deleted = await HolidayCalendar.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Holiday calendar not found." },
        { status: 404 }
      );
    }

    await logConfigChange(
      auth.session.email,
      "HOLIDAY_CALENDAR",
      "DELETE",
      `Deleted holiday calendar "${deleted.name}"`
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to delete holiday calendar.");
  }
}
