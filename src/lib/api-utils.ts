import { NextResponse } from "next/server";

/**
 * Normalizes Mongoose/validation errors into clean JSON HTTP responses.
 */
export function handleApiError(err: unknown, fallback = "Internal server error") {
  console.error("[API Error]", err);

  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: number }).code === 11000
  ) {
    return NextResponse.json(
      { error: "A record with that unique identifier already exists." },
      { status: 409 }
    );
  }

  if (err instanceof Error && err.name === "ValidationError") {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }

  if (err instanceof Error && err.name === "CastError") {
    return NextResponse.json({ error: "Invalid resource ID." }, { status: 400 });
  }

  return NextResponse.json(
    { error: err instanceof Error ? err.message : fallback },
    { status: 500 }
  );
}
