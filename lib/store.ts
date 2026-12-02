import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { del, get, list, put } from "@vercel/blob";
import seed from "./seed.json";
import type { Catalog } from "./types";

// Storage strategy
// - On Vercel (Blob store connected): every save writes a new, uniquely
//   named JSON file under catalog/ in Vercel Blob. Reading lists that folder
//   and loads the newest file, bypassing the CDN cache. Works with both public
//   and private Blob stores.
// - Locally (no token): the catalog lives in .data/catalog.json.

// Newer Vercel Blob connections add BLOB_STORE_ID and authenticate with the
// project's OIDC token instead of adding BLOB_READ_WRITE_TOKEN. @vercel/blob
// handles both, so either variable means storage is connected.
const useBlob = () =>
  Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const LOCAL_FILE = path.join(process.cwd(), ".data", "catalog.json");
const PREFIX = "catalog/";
const KEEP_VERSIONS = 10;

export const seedCatalog = seed as Catalog;

/** Thrown when the server cannot save. The message is shown to the admin. */
export class StorageError extends Error {}

export type StorageStatus = "blob" | "local" | "missing";

export function storageStatus(): StorageStatus {
  if (useBlob()) return "blob";
  // Vercel's file system is read-only, so local files only work off Vercel.
  return process.env.VERCEL ? "missing" : "local";
}

const MISSING_MSG =
  "Storage is not connected. In Vercel open your project, go to Storage, create or connect a Blob store to this project, then redeploy.";

// Vercel Blob stores are either public or private. We detect which one this
// store is on the first write and remember it.
type Access = "public" | "private";
let access: Access | null = null;

function describe(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  return `Storage error: ${msg}`;
}

async function putAuto(pathname: string, body: string | Blob, contentType: string) {
  const order: Access[] = access ? [access, access === "public" ? "private" : "public"] : ["private", "public"];
  let lastErr: unknown;
  for (const a of order) {
    try {
      const blob = await put(pathname, body, { access: a, addRandomSuffix: true, contentType });
      access = a;
      return { blob, access: a };
    } catch (err) {
      lastErr = err;
    }
  }
  console.error("Blob put failed", lastErr);
  throw new StorageError(describe(lastErr));
}

async function newestBlobs() {
  const { blobs } = await list({ prefix: PREFIX, limit: 1000 });
  return blobs.sort(
    (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
  );
}

async function readBlobText(url: string): Promise<string> {
  const order: Access[] = access ? [access, access === "public" ? "private" : "public"] : ["private", "public"];
  let lastErr: unknown;
  for (const a of order) {
    try {
      const res = await get(url, { access: a, useCache: false });
      if (!res) throw new Error("not found");
      return await new Response(res.stream).text();
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

// Catalogs saved before promotions and contacts existed get the starter ones.
function withDefaults(c: Catalog): Catalog {
  return {
    ...c,
    promotions: c.promotions ?? seedCatalog.promotions ?? [],
    settings: {
      ...c.settings,
      contacts: c.settings.contacts ?? seedCatalog.settings.contacts ?? [],
      socials: c.settings.socials ?? seedCatalog.settings.socials ?? {},
    },
  };
}

export async function getCatalog(): Promise<Catalog> {
  return withDefaults(await loadCatalog());
}

async function loadCatalog(): Promise<Catalog> {
  try {
    if (useBlob()) {
      const blobs = await newestBlobs();
      if (blobs.length === 0) return seedCatalog;
      return JSON.parse(await readBlobText(blobs[0].url)) as Catalog;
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
  const status = storageStatus();
  if (status === "missing") throw new StorageError(MISSING_MSG);
  if (status === "blob") {
    await putAuto(`${PREFIX}catalog-${Date.now()}.json`, json, "application/json");
    // Keep a few old versions as a safety net, delete the rest.
    try {
      const blobs = await newestBlobs();
      const old = blobs.slice(KEEP_VERSIONS).map((b) => b.url);
      if (old.length) await del(old);
    } catch (err) {
      console.error("Old catalog cleanup failed", err);
    }
  } else {
    await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
    await fs.writeFile(LOCAL_FILE, json, "utf8");
  }
  return data;
}

export async function saveImage(file: File): Promise<string> {
  const ext = (file.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
  const name = `${Date.now()}.${ext}`;
  const status = storageStatus();
  if (status === "missing") throw new StorageError(MISSING_MSG);
  if (status === "blob") {
    const { blob, access: a } = await putAuto(`products/${name}`, file, file.type);
    // Private stores can't be read by browsers directly, so serve through our route.
    return a === "public" ? blob.url : `/api/img?u=${encodeURIComponent(blob.url)}`;
  }
  const dir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name}`;
}

/** Streams a private blob (product photo) to the browser. */
export async function readPrivateImage(url: string) {
  return get(url, { access: "private" });
}
