import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { StorageError, saveImage } from "@/lib/store";

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Upload failed. Please try a smaller photo." }, { status: 400 });
  const file = form.get("file");
  if (!(file instanceof File) || !file.type.startsWith("image/")) {
    return NextResponse.json({ error: "Please choose an image" }, { status: 400 });
  }
  if (file.size > 4 * 1024 * 1024) {
    return NextResponse.json({ error: "Image is too large (max 4 MB)" }, { status: 400 });
  }
  try {
    const url = await saveImage(file);
    return NextResponse.json({ url });
  } catch (err) {
    console.error("Upload failed", err);
    const msg = err instanceof StorageError ? err.message : "Upload failed. Please try again.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
