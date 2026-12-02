import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { saveImage } from "@/lib/store";

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File) || !file.type.startsWith("image/")) {
    return NextResponse.json({ error: "Please choose an image" }, { status: 400 });
  }
  if (file.size > 4 * 1024 * 1024) {
    return NextResponse.json({ error: "Image is too large (max 4 MB)" }, { status: 400 });
  }
  const url = await saveImage(file);
  return NextResponse.json({ url });
}
