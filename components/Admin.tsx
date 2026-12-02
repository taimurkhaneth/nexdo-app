"use client";

import { useCallback, useEffect, useState } from "react";
import type { Catalog, Category, Product, Settings } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { Logo } from "./Logo";
import { Contacts, Promotions } from "./AdminPromotions";

type Tab = "products" | "categories" | "promotions" | "contacts" | "settings";

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "item";
// Never crash on a non-JSON reply (e.g. a platform error page).
async function readJson(res: Response): Promise<any> {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    if (res.status === 413) return { error: "That photo is too large. Please try a smaller one." };
    return { error: `Server error (${res.status}). Please try again.` };
  }
}

const uid = (s: string) => `${slug(s)}-${Math.random().toString(36).slice(2, 6)}`;

export default function Admin() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [tab, setTab] = useState<Tab>("products");
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  const [storage, setStorage] = useState<string | undefined>();

  const flash = (msg: string, long = false) => {
    setToast(msg);
    setTimeout(() => setToast(""), long ? 7000 : 2500);
  };

  const load = useCallback(async () => {
    const res = await fetch("/api/catalog", { cache: "no-store" });
    setCatalog(await res.json());
  }, []);

  useEffect(() => {
    fetch("/api/admin/session")
      .then((r) => r.json())
      .then((d) => {
        setAuthed(d.admin);
        setStorage(d.storage);
        if (d.admin) load();
      });
  }, [load]);

  // Every change is saved straight away so the website updates immediately.
  const save = async (next: Catalog, msg = "Saved") => {
    const prev = catalog;
    setCatalog(next);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/catalog", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (res.status === 401) {
        setAuthed(false);
        throw new Error("Signed out. Please sign in again.");
      }
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.error || "Save failed");
      setCatalog(data);
      flash(msg);
    } catch (e) {
      setCatalog(prev);
      flash(e instanceof Error ? e.message : "Save failed", true);
    } finally {
      setSaving(false);
    }
  };

  if (authed === null) return <div className="login"><Logo light size={40} /></div>;
  if (!authed)
    return (
      <Login
        onDone={() => {
          setAuthed(true);
          load();
          fetch("/api/admin/session").then((r) => r.json()).then((d) => setStorage(d.storage));
        }}
      />
    );
  if (!catalog) return <div className="login"><Logo light size={40} /></div>;

  return (
    <div className="admin">
      <div className="admin-top">
        <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Logo light size={24} /> <b style={{ fontSize: 14, opacity: 0.9 }}>Admin</b>
        </span>
        <span className="actions">
          {saving && <span style={{ fontSize: 12, opacity: 0.85 }}>Saving…</span>}
          <a className="ghost" href="/" target="_blank">View shop</a>
          <button
            className="ghost"
            onClick={async () => {
              await fetch("/api/admin/logout", { method: "POST" });
              setAuthed(false);
            }}
          >
            Sign out
          </button>
        </span>
      </div>
      {storage === "missing" && (
        <div className="warn">
          <b>Changes can&apos;t be saved yet.</b> Storage is not connected. In Vercel, open this project, go to{" "}
          <b>Storage</b>, create or connect a <b>Blob</b> store to this project, then <b>redeploy</b>.
        </div>
      )}
      <div className="tabs">
        {(["products", "categories", "promotions", "contacts", "settings"] as Tab[]).map((t) => (
          <button key={t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      <div className="panel">
        {tab === "products" && <Products catalog={catalog} save={save} flash={flash} />}
        {tab === "categories" && <Categories catalog={catalog} save={save} />}
        {tab === "promotions" && <Promotions catalog={catalog} save={save} flash={flash} />}
        {tab === "contacts" && <Contacts catalog={catalog} save={save} />}
        {tab === "settings" && <SettingsForm catalog={catalog} save={save} />}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="login">
      <form
        className="login-card"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const res = await fetch("/api/admin/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password }),
          });
          setBusy(false);
          if (res.ok) onDone();
          else setError((await readJson(res)).error || "Sign in failed");
        }}
      >
        <Logo size={36} />
        <p style={{ color: "var(--muted)", margin: "4px 0 18px", fontSize: 14 }}>Admin panel</p>
        <div className="field" style={{ textAlign: "left" }}>
          <label htmlFor="pw">Password</label>
          <input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
          {error && <div className="err">{error}</div>}
        </div>
        <button className="btn" style={{ width: "100%", marginTop: 14 }} disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}

/* ---------------- Products ---------------- */

function Products({
  catalog,
  save,
  flash,
}: {
  catalog: Catalog;
  save: (c: Catalog, msg?: string) => Promise<void>;
  flash: (m: string, long?: boolean) => void;
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [editing, setEditing] = useState<Product | null>(null);
  const catName = (id: string) => catalog.categories.find((c) => c.id === id);

  const list = catalog.products.filter(
    (p) => (cat === "all" || p.categoryId === cat) && p.name.toLowerCase().includes(q.trim().toLowerCase())
  );
  const outCount = catalog.products.filter((p) => !p.inStock).length;

  const upsert = (p: Product) => {
    const exists = catalog.products.some((x) => x.id === p.id);
    const products = exists ? catalog.products.map((x) => (x.id === p.id ? p : x)) : [p, ...catalog.products];
    return save({ ...catalog, products }, exists ? "Product updated" : "Product added");
  };

  return (
    <>
      <div className="stats">
        <div className="stat"><b>{catalog.products.length}</b><span>Products</span></div>
        <div className="stat"><b>{catalog.categories.length}</b><span>Categories</span></div>
        <div className="stat"><b>{outCount}</b><span>Out of stock</span></div>
      </div>
      <div className="toolbar">
        <input placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="all">All categories</option>
          {catalog.categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <button
          className="btn"
          onClick={() =>
            setEditing({
              id: "",
              name: "",
              categoryId: cat !== "all" ? cat : catalog.categories[0]?.id ?? "",
              price: 0,
              unit: "",
              inStock: true,
            })
          }
        >
          + Add product
        </button>
      </div>
      <div className="rows">
        {list.map((p) => (
          <div className="row" key={p.id}>
            <div className="row-thumb">{p.image ? <img src={p.image} alt="" /> : catName(p.categoryId)?.icon ?? "🛒"}</div>
            <div className="row-main">
              <div className="t">{p.name}</div>
              <div className="s">
                {formatPrice(p.price)} · {p.unit} · {catName(p.categoryId)?.name ?? "No category"}
              </div>
            </div>
            <div className="row-side">
              <span className="stock-label" style={{ color: p.inStock ? "var(--leaf)" : "var(--muted)" }}>
                {p.inStock ? "In stock" : "Out of stock"}
              </span>
              <label className="switch" title="Available">
                <input
                  type="checkbox"
                  checked={p.inStock}
                  onChange={(e) => upsert({ ...p, inStock: e.target.checked })}
                />
                <span />
              </label>
              <button className="btn secondary" onClick={() => setEditing(p)}>Edit</button>
            </div>
          </div>
        ))}
        {list.length === 0 && <div className="empty">No products here yet.</div>}
      </div>
      {editing && (
        <ProductModal
          product={editing}
          categories={catalog.categories}
          flash={flash}
          onClose={() => setEditing(null)}
          onSave={async (p) => {
            await upsert(p.id ? p : { ...p, id: uid(p.name) });
            setEditing(null);
          }}
          onDelete={
            editing.id
              ? async () => {
                  if (!confirm(`Delete "${editing.name}"?`)) return;
                  await save({ ...catalog, products: catalog.products.filter((x) => x.id !== editing.id) }, "Product deleted");
                  setEditing(null);
                }
              : undefined
          }
        />
      )}
    </>
  );
}

// Shrink photos in the browser so uploads are fast on slow mobile data.
async function resizeImage(file: File, max = 900): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read image"))), "image/jpeg", 0.82)
  );
}

function ProductModal({
  product,
  categories,
  onClose,
  onSave,
  onDelete,
  flash,
}: {
  product: Product;
  categories: Category[];
  onClose: () => void;
  onSave: (p: Product) => Promise<void>;
  onDelete?: () => Promise<void>;
  flash: (m: string, long?: boolean) => void;
}) {
  const [p, setP] = useState<Product>(product);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const icon = categories.find((c) => c.id === p.categoryId)?.icon ?? "🛒";

  const upload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const blob = await resizeImage(file);
      const form = new FormData();
      form.append("file", new File([blob], "photo.jpg", { type: "image/jpeg" }));
      const res = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setP((x) => ({ ...x, image: data.url }));
    } catch (e) {
      flash(e instanceof Error ? e.message : "Upload failed", true);
    } finally {
      setUploading(false);
    }
  };

  const valid = p.name.trim() && p.categoryId && p.unit.trim() && p.price >= 0;

  return (
    <div className="modal" onClick={onClose}>
      <form
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!valid) return;
          setBusy(true);
          await onSave({ ...p, name: p.name.trim(), unit: p.unit.trim() });
          setBusy(false);
        }}
      >
        <h3>{product.id ? "Edit product" : "Add product"}</h3>
        <div className="form">
          <div className="img-pick">
            <div className="row-thumb">{p.image ? <img src={p.image} alt="" /> : icon}</div>
            <div style={{ display: "grid", gap: 6 }}>
              <label className="btn secondary" style={{ textAlign: "center" }}>
                {uploading ? "Uploading…" : p.image ? "Change photo" : "Upload photo"}
                <input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
              </label>
              {p.image && (
                <button type="button" className="btn danger" onClick={() => setP({ ...p, image: undefined })}>
                  Remove photo
                </button>
              )}
            </div>
          </div>
          <div className="field">
            <label>Product name</label>
            <input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} required />
          </div>
          <div className="field">
            <label>Category</label>
            <select value={p.categoryId} onChange={(e) => setP({ ...p, categoryId: e.target.value })}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
              ))}
            </select>
          </div>
          <div className="two">
            <div className="field">
              <label>Price (Rs)</label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={Number.isFinite(p.price) ? p.price : 0}
                onChange={(e) => setP({ ...p, price: Math.max(0, Number(e.target.value)) })}
              />
            </div>
            <div className="field">
              <label>Unit / size</label>
              <input placeholder="1 kg, 500 ml, dozen" value={p.unit} onChange={(e) => setP({ ...p, unit: e.target.value })} />
            </div>
          </div>
          <p className="hint" style={{ margin: 0 }}>Set price to 0 to show "Price on request".</p>
          <label className="check">
            <input type="checkbox" checked={p.inStock} onChange={(e) => setP({ ...p, inStock: e.target.checked })} />
            Available (in stock)
          </label>
        </div>
        <div className="modal-actions">
          <span>{onDelete && <button type="button" className="btn danger" onClick={onDelete}>Delete</button>}</span>
          <span style={{ display: "flex", gap: 8 }}>
            <button type="button" className="btn secondary" onClick={onClose}>Cancel</button>
            <button className="btn" disabled={!valid || busy || uploading}>{busy ? "Saving…" : "Save"}</button>
          </span>
        </div>
      </form>
    </div>
  );
}

/* ---------------- Categories ---------------- */

function Categories({ catalog, save }: { catalog: Catalog; save: (c: Catalog, msg?: string) => Promise<void> }) {
  const [editing, setEditing] = useState<Category | null>(null);
  const count = (id: string) => catalog.products.filter((p) => p.categoryId === id).length;

  const move = (i: number, dir: -1 | 1) => {
    const cats = [...catalog.categories];
    const j = i + dir;
    if (j < 0 || j >= cats.length) return;
    [cats[i], cats[j]] = [cats[j], cats[i]];
    save({ ...catalog, categories: cats }, "Order updated");
  };

  return (
    <>
      <div className="toolbar">
        <button className="btn" onClick={() => setEditing({ id: "", name: "", icon: "🛒", subtitle: "" })}>
          + Add category
        </button>
      </div>
      <div className="rows">
        {catalog.categories.map((c, i) => (
          <div className="row" key={c.id}>
            <div className="row-thumb">{c.icon}</div>
            <div className="row-main">
              <div className="t">{c.name}</div>
              <div className="s">{count(c.id)} products{c.subtitle ? ` · ${c.subtitle}` : ""}</div>
            </div>
            <div className="row-side">
              <button className="btn secondary" onClick={() => move(i, -1)} aria-label="Move up" disabled={i === 0}>↑</button>
              <button className="btn secondary" onClick={() => move(i, 1)} aria-label="Move down" disabled={i === catalog.categories.length - 1}>↓</button>
              <button className="btn secondary" onClick={() => setEditing(c)}>Edit</button>
            </div>
          </div>
        ))}
      </div>
      {editing && (
        <div className="modal" onClick={() => setEditing(null)}>
          <form
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editing.name.trim()) return;
              const c = { ...editing, name: editing.name.trim() };
              const categories = c.id
                ? catalog.categories.map((x) => (x.id === c.id ? c : x))
                : [...catalog.categories, { ...c, id: uid(c.name) }];
              await save({ ...catalog, categories }, c.id ? "Category updated" : "Category added");
              setEditing(null);
            }}
          >
            <h3>{editing.id ? "Edit category" : "Add category"}</h3>
            <div className="form">
              <div className="two" style={{ gridTemplateColumns: "90px 1fr" }}>
                <div className="field">
                  <label>Icon</label>
                  <input value={editing.icon} maxLength={4} onChange={(e) => setEditing({ ...editing, icon: e.target.value })} style={{ textAlign: "center", fontSize: 22 }} />
                </div>
                <div className="field">
                  <label>Name</label>
                  <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} required />
                </div>
              </div>
              <div className="field">
                <label>Short description</label>
                <input value={editing.subtitle ?? ""} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} />
              </div>
            </div>
            <div className="modal-actions">
              <span>
                {editing.id && (
                  <button
                    type="button"
                    className="btn danger"
                    onClick={async () => {
                      const n = count(editing.id);
                      if (n > 0) {
                        alert(`Move or delete the ${n} products in this category first.`);
                        return;
                      }
                      if (!confirm(`Delete "${editing.name}"?`)) return;
                      await save({ ...catalog, categories: catalog.categories.filter((x) => x.id !== editing.id) }, "Category deleted");
                      setEditing(null);
                    }}
                  >
                    Delete
                  </button>
                )}
              </span>
              <span style={{ display: "flex", gap: 8 }}>
                <button type="button" className="btn secondary" onClick={() => setEditing(null)}>Cancel</button>
                <button className="btn">Save</button>
              </span>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

/* ---------------- Settings ---------------- */

function SettingsForm({ catalog, save }: { catalog: Catalog; save: (c: Catalog, msg?: string) => Promise<void> }) {
  const [s, setS] = useState<Settings>(catalog.settings);
  const set = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) => setS({ ...s, [k]: e.target.value });
  const digits = s.whatsapp.replace(/\D/g, "");
  const waOk = /^92\d{10}$/.test(digits);

  return (
    <form
      className="form"
      style={{ maxWidth: 560 }}
      onSubmit={(e) => {
        e.preventDefault();
        save({ ...catalog, settings: { ...s, whatsapp: digits } }, "Settings saved");
      }}
    >
      <div className="field">
        <label>WhatsApp number for orders</label>
        <input value={s.whatsapp} onChange={set("whatsapp")} placeholder="923191309897" inputMode="numeric" />
        <div className={waOk ? "hint" : "err"} style={{ marginTop: 4 }}>
          {waOk
            ? `Orders will be sent to +${digits}`
            : "Use the international format with 92 and no leading 0, e.g. 923191309897"}
        </div>
      </div>
      <div className="field"><label>Call number shown on site</label><input value={s.phone} onChange={set("phone")} /></div>
      <div className="field"><label>Shop address</label><input value={s.address} onChange={set("address")} /></div>
      <div className="field"><label>Delivery area</label><input value={s.serviceArea} onChange={set("serviceArea")} /></div>
      <div className="field"><label>Delivery note (shown in cart)</label><input value={s.deliveryNote} onChange={set("deliveryNote")} /></div>
      <div className="field"><label>Banner line (Urdu or English)</label><input value={s.announcement} onChange={set("announcement")} dir="auto" /></div>
      <div className="field"><label>Tagline</label><input value={s.tagline} onChange={set("tagline")} /></div>
      <div>
        <button className="btn" disabled={!waOk}>Save settings</button>
      </div>
    </form>
  );
}
