import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server-auth";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET() {
  try {
    const staff = await requireAuth();
    const { data } = supabaseServer.storage
      .from("staff-avatars")
      .getPublicUrl(`${staff.id}/avatar`);

    return NextResponse.json(
      {
        success: true,
        user: {
          ...staff,
          avatarUrl: `${data.publicUrl}?v=${Date.now()}`,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    if (message === "UNAUTHENTICATED") {
      return NextResponse.json(
        {
          success: false,
          error: "Authentication required",
        },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    console.error("Auth profile error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to load authenticated user.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
