import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { logConfigChange } from "@/lib/seed";
import { WeeklyOffPolicy } from "@/models/WeeklyOffPolicy";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await req.json();
    await connectDB();

    const updated = await WeeklyOffPolicy.findByIdAndUpdate(
      id,
      {
        ...(body.name !== undefined && { name: String(body.name).trim() }),
        ...(body.description !== undefined && {
          description: String(body.description).trim(),
        }),
        ...(body.locations !== undefined && { locations: body.locations }),
        ...(body.patternType !== undefined && {
          patternType: body.patternType,
        }),
        ...(body.offDays !== undefined && { offDays: body.offDays }),
        ...(body.alternateWeeks !== undefined && {
          alternateWeeks: body.alternateWeeks,
        }),
        ...(body.isActive !== undefined && {
          isActive: Boolean(body.isActive),
        }),
      },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { error: "Weekly-off policy not found." },
        { status: 404 }
      );
    }

    await logConfigChange(
      auth.session.email,
      "WEEKLY_OFF",
      "UPDATE",
      `Updated weekly-off policy "${updated.name}"`
    );

    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update weekly-off policy.");
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    await connectDB();

    const deleted = await WeeklyOffPolicy.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Weekly-off policy not found." },
        { status: 404 }
      );
    }

    await logConfigChange(
      auth.session.email,
      "WEEKLY_OFF",
      "DELETE",
      `Deleted weekly-off policy "${deleted.name}"`
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to delete weekly-off policy.");
  }
}
