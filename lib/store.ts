import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { del, list, put } from "@vercel/blob";
import seed from "./seed.json";
import type { Catalog } from "./types";

// Storage strategy
// - On Vercel (BLOB_READ_WRITE_TOKEN set): every save writes a new, uniquely
//   named JSON file under catalog/ in Vercel Blob. Reading lists that folder
//   and loads the newest file. Unique names mean no CDN cache can serve a
//   stale catalog after the admin saves.
// - Locally (no token): the catalog lives in .data/catalog.json.

const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const LOCAL_FILE = path.join(process.cwd(), ".data", "catalog.json");
const PREFIX = "catalog/";
const KEEP_VERSIONS = 10;

export const seedCatalog = seed as Catalog;

async function newestBlobs() {
  const { blobs } = await list({ prefix: PREFIX, limit: 1000 });
  return blobs.sort(
    (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
  );
}

export async function getCatalog(): Promise<Catalog> {
  try {
    if (useBlob()) {
      const blobs = await newestBlobs();
      if (blobs.length === 0) return seedCatalog;
      const res = await fetch(blobs[0].url, { cache: "no-store" });
      if (!res.ok) throw new Error(`catalog fetch ${res.status}`);
      return (await res.json()) as Catalog;
    }
    const raw = await fs.readFile(LOCAL_FILE, "utf8");
    return JSON.parse(raw) as Catalog;
  } catch (err) {
    if (useBlob()) console.error("Failed to load catalog from Blob", err);
    return seedCatalog;
  }
}

export async function saveCatalog(catalog: Catalog): Promise<Catalog> {
  const data: Catalog = { ...catalog, updatedAt: new Date().toISOString() };
  const json = JSON.stringify(data);
  if (useBlob()) {
    await put(`${PREFIX}catalog-${Date.now()}.json`, json, {
      access: "public",
      addRandomSuffix: true,
      contentType: "application/json",
    });
    // Keep a few old versions as a safety net, delete the rest.
    const blobs = await newestBlobs();
    const old = blobs.slice(KEEP_VERSIONS).map((b) => b.url);
    if (old.length) await del(old).catch(() => {});
  } else {
    await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
    await fs.writeFile(LOCAL_FILE, json, "utf8");
  }
  return data;
}

export async function saveImage(file: File): Promise<string> {
  const ext = (file.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
  const name = `${Date.now()}.${ext}`;
  if (useBlob()) {
    const blob = await put(`products/${name}`, file, {
      access: "public",
      addRandomSuffix: true,
      contentType: file.type,
    });
    return blob.url;
  }
  const dir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name}`;
}
