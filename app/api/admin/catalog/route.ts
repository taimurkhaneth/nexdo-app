import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { StorageError, saveCatalog } from "@/lib/store";
import type { Catalog } from "@/lib/types";

function valid(c: Catalog) {
  return (
    c &&
    c.settings &&
    typeof c.settings.whatsapp === "string" &&
    Array.isArray(c.categories) &&
    Array.isArray(c.products)
  );
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as Catalog | null;
  if (!body || !valid(body)) {
    return NextResponse.json({ error: "Invalid catalog" }, { status: 400 });
  }
  body.settings.whatsapp = body.settings.whatsapp.replace(/\D/g, "");
  try {
    const saved = await saveCatalog(body);
    revalidatePath("/");
    return NextResponse.json(saved);
  } catch (err) {
    console.error("Save catalog failed", err);
    const msg = err instanceof StorageError ? err.message : "Could not save. Please try again.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
