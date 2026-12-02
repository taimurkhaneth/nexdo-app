import { readPrivateImage } from "@/lib/store";

// Serves product photos from a private Vercel Blob store.
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams.get("u") || "";
  let host = "";
  try {
    host = new URL(u).hostname;
  } catch {}
  if (!host.endsWith(".blob.vercel-storage.com")) {
    return new Response("Not found", { status: 404 });
  }
  const res = await readPrivateImage(u).catch(() => null);
  if (!res || !("stream" in res) || !res.stream) return new Response("Not found", { status: 404 });
  return new Response(res.stream, {
    headers: {
      "Content-Type": res.blob.contentType || "image/jpeg",
      // File names are unique, so photos can be cached for a long time.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
