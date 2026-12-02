import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server-auth";
import { supabaseServer } from "@/lib/supabase-server";

export const runtime = "nodejs";

const BUCKET = "staff-avatars";
const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function noStore(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  try {
    const staff = await requireAuth();
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return noStore({ error: "Choose an image to upload." }, 400);
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return noStore({ error: "Use a JPG, PNG, or WebP image." }, 400);
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return noStore({ error: "The image must be smaller than 2 MB." }, 400);
    }

    const path = `${staff.id}/avatar`;
    const { error } = await supabaseServer.storage
      .from(BUCKET)
      .upload(path, Buffer.from(await file.arrayBuffer()), {
        contentType: file.type,
        cacheControl: "0",
        upsert: true,
      });

    if (error) {
      console.error("Staff avatar upload failed:", error);
      return noStore({ error: "Unable to save your profile photo. Please try again." }, 500);
    }

    const { data } = supabaseServer.storage.from(BUCKET).getPublicUrl(path);
    const avatarUrl = `${data.publicUrl}?v=${Date.now()}`;

    return noStore({ success: true, avatarUrl });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHENTICATED") {
      return noStore({ error: "Please sign in again." }, 401);
    }

    console.error("Staff avatar endpoint error:", error);
    return noStore({ error: "Unable to update your profile photo." }, 500);
  }
}

export async function DELETE() {
  try {
    const staff = await requireAuth();
    const path = `${staff.id}/avatar`;
    const { error } = await supabaseServer.storage.from(BUCKET).remove([path]);

    if (error) {
      console.error("Staff avatar removal failed:", error);
      return noStore({ error: "Unable to remove your profile photo." }, 500);
    }

    return noStore({ success: true });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHENTICATED") {
      return noStore({ error: "Please sign in again." }, 401);
    }

    console.error("Staff avatar endpoint error:", error);
    return noStore({ error: "Unable to remove your profile photo." }, 500);
  }
}
