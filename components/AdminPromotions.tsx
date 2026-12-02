"use client";

import { useState } from "react";
import type { Catalog, Contact, Promotion, PromoAction, PromoTheme } from "@/lib/types";

type Save = (c: Catalog, msg?: string) => Promise<void>;
type Flash = (m: string, long?: boolean) => void;

const uid = (s: string) =>
  `${s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "item"}-${Math.random().toString(36).slice(2, 6)}`;

const THEMES: { id: PromoTheme; label: string; swatch: string; ink: string }[] = [
  { id: "teal", label: "Teal", swatch: "#007a7e", ink: "#fff" },
  { id: "ink", label: "Dark", swatch: "#0b3b3e", ink: "#fff" },
  { id: "leaf", label: "Green", swatch: "#77bc48", ink: "#0b3b3e" },
  { id: "mist", label: "Light", swatch: "#ffffff", ink: "#0b3b3e" },
];

const ACTIONS: { id: PromoAction; label: string; hint: string }[] = [
  { id: "category", label: "Open a category", hint: "" },
  { id: "whatsapp", label: "Message on WhatsApp", hint: "Leave empty to use the shop's WhatsApp number" },
  { id: "call", label: "Call a number", hint: "Leave empty to use the shop's phone number" },
  { id: "link", label: "Open a link", hint: "Full web address, e.g. https://facebook.com/nexdo" },
  { id: "none", label: "No button", hint: "" },
];

async function readJson(res: Response): Promise<{ error?: string; url?: string }> {
  try {
    return JSON.parse(await res.text());
  } catch {
    return { error: res.status === 413 ? "That photo is too large." : `Server error (${res.status}).` };
  }
}

async function resize(file: File, max = 1200): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Could not read image"))), "image/jpeg", 0.85));
}

/* ---------------- Promotions ---------------- */

export function Promotions({ catalog, save, flash }: { catalog: Catalog; save: Save; flash: Flash }) {
  const promos = catalog.promotions ?? [];
  const [editing, setEditing] = useState<Promotion | null>(null);

  const write = (next: Promotion[], msg: string) => save({ ...catalog, promotions: next }, msg);
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= promos.length) return;
    const next = [...promos];
    [next[i], next[j]] = [next[j], next[i]];
    write(next, "Order updated");
  };

  return (
    <>
      <p className="hint">
        Banners slide across the top of your shop. Use them for offers, new stock, Eid deals or your contact numbers.
        Turn one off to hide it without deleting.
      </p>
      <div className="toolbar">
        <button
          className="btn"
          onClick={() =>
            setEditing({ id: "", title: "", subtitle: "", tag: "", theme: "teal", ctaLabel: "Order now", ctaType: "whatsapp", ctaValue: "", active: true })
          }
        >
          + Add banner
        </button>
      </div>
      <div className="rows">
        {promos.map((p, i) => {
          const th = THEMES.find((t) => t.id === p.theme) ?? THEMES[0];
          return (
            <div className="row promo-row" key={p.id}>
              <div className="promo-swatch" style={{ background: p.image ? `center/cover url(${p.image})` : th.swatch, color: th.ink }}>
                {!p.image && "Aa"}
              </div>
              <div className="row-main">
                <div className="t">{p.title}</div>
                <div className="s">{p.tag || th.label} · {ACTIONS.find((a) => a.id === p.ctaType)?.label}</div>
              </div>
              <div className="row-side">
                <label className="switch" title="Show on shop">
                  <input type="checkbox" checked={p.active} onChange={(e) => write(promos.map((x) => (x.id === p.id ? { ...x, active: e.target.checked } : x)), e.target.checked ? "Banner shown" : "Banner hidden")} />
                  <span />
                </label>
                <button className="btn secondary" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
                <button className="btn secondary" onClick={() => move(i, 1)} disabled={i === promos.length - 1} aria-label="Move down">↓</button>
                <button className="btn secondary" onClick={() => setEditing(p)}>Edit</button>
              </div>
            </div>
          );
        })}
        {promos.length === 0 && <div className="empty">No banners yet.</div>}
      </div>
      {editing && (
        <PromoModal
          promo={editing}
          catalog={catalog}
          flash={flash}
          onClose={() => setEditing(null)}
          onSave={async (p) => {
            const exists = promos.some((x) => x.id === p.id);
            const next = exists ? promos.map((x) => (x.id === p.id ? p : x)) : [...promos, { ...p, id: uid(p.title) }];
            await write(next, exists ? "Banner updated" : "Banner added");
            setEditing(null);
          }}
          onDelete={
            editing.id
              ? async () => {
                  if (!confirm(`Delete the banner "${editing.title}"?`)) return;
                  await write(promos.filter((x) => x.id !== editing.id), "Banner deleted");
                  setEditing(null);
                }
              : undefined
          }
        />
      )}
    </>
  );
}

function PromoModal({
  promo,
  catalog,
  flash,
  onClose,
  onSave,
  onDelete,
}: {
  promo: Promotion;
  catalog: Catalog;
  flash: Flash;
  onClose: () => void;
  onSave: (p: Promotion) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [p, setP] = useState<Promotion>({ ...promo, ctaValue: promo.ctaValue || (promo.ctaType === "category" ? catalog.categories[0]?.id : "") });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const th = THEMES.find((t) => t.id === p.theme) ?? THEMES[0];
  const action = ACTIONS.find((a) => a.id === p.ctaType)!;

  const upload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", new File([await resize(file)], "banner.jpg", { type: "image/jpeg" }));
      const res = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = await readJson(res);
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");
      setP((x) => ({ ...x, image: data.url }));
    } catch (e) {
      flash(e instanceof Error ? e.message : "Upload failed", true);
    } finally {
      setUploading(false);
    }
  };

  const valid = p.title.trim().length > 0 && (p.ctaType !== "link" || /^https?:\/\//.test(p.ctaValue ?? ""));

  return (
    <div className="modal" onClick={onClose}>
      <form
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!valid) return;
          setBusy(true);
          await onSave({ ...p, title: p.title.trim() });
          setBusy(false);
        }}
      >
        <h3>{promo.id ? "Edit banner" : "Add banner"}</h3>

        <div className="promo-preview" style={{ background: th.swatch, color: th.ink, borderColor: p.theme === "mist" ? "#9cc9cf" : th.swatch }}>
          <div>
            {p.tag && <span className="pp-tag">{p.tag}</span>}
            <b>{p.title || "Banner title"}</b>
            {p.subtitle && <small>{p.subtitle}</small>}
            {p.ctaType !== "none" && p.ctaLabel && <span className="pp-cta">{p.ctaLabel} →</span>}
          </div>
          {p.image && <img src={p.image} alt="" />}
        </div>

        <div className="form">
          <div className="field">
            <label>Small label (optional)</label>
            <input value={p.tag ?? ""} placeholder="e.g. Eid offer, New, 10% off" onChange={(e) => setP({ ...p, tag: e.target.value })} />
          </div>
          <div className="field">
            <label>Title</label>
            <input value={p.title} required onChange={(e) => setP({ ...p, title: e.target.value })} />
          </div>
          <div className="field">
            <label>Short text (optional)</label>
            <input value={p.subtitle ?? ""} onChange={(e) => setP({ ...p, subtitle: e.target.value })} />
          </div>
          <div className="field">
            <label>Colour</label>
            <div className="theme-pick">
              {THEMES.map((t) => (
                <button
                  type="button"
                  key={t.id}
                  className={p.theme === t.id ? "on" : ""}
                  onClick={() => setP({ ...p, theme: t.id })}
                  aria-pressed={p.theme === t.id}
                >
                  <span style={{ background: t.swatch }} /> {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="img-pick">
            <label className="btn secondary">
              {uploading ? "Uploading…" : p.image ? "Change picture" : "Add picture (optional)"}
              <input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
            </label>
            {p.image && (
              <button type="button" className="btn danger" onClick={() => setP({ ...p, image: undefined })}>
                Remove picture
              </button>
            )}
          </div>
          <div className="field">
            <label>Button action</label>
            <select
              value={p.ctaType}
              onChange={(e) => {
                const t = e.target.value as PromoAction;
                setP({ ...p, ctaType: t, ctaValue: t === "category" ? catalog.categories[0]?.id : "" });
              }}
            >
              {ACTIONS.map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
          </div>
          {p.ctaType !== "none" && (
            <div className="two">
              <div className="field">
                <label>Button text</label>
                <input value={p.ctaLabel ?? ""} onChange={(e) => setP({ ...p, ctaLabel: e.target.value })} />
              </div>
              <div className="field">
                <label>
                  {p.ctaType === "category" ? "Category" : p.ctaType === "link" ? "Link" : "Number (optional)"}
                </label>
                {p.ctaType === "category" ? (
                  <select value={p.ctaValue} onChange={(e) => setP({ ...p, ctaValue: e.target.value })}>
                    {catalog.categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={p.ctaValue ?? ""}
                    inputMode={p.ctaType === "link" ? "url" : "tel"}
                    placeholder={p.ctaType === "link" ? "https://" : "03xx xxxxxxx"}
                    onChange={(e) => setP({ ...p, ctaValue: e.target.value })}
                  />
                )}
              </div>
            </div>
          )}
          {action.hint && <p className="hint" style={{ margin: 0 }}>{action.hint}</p>}
          <label className="check">
            <input type="checkbox" checked={p.active} onChange={(e) => setP({ ...p, active: e.target.checked })} />
            Show on the shop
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

/* ---------------- Contacts ---------------- */

export function Contacts({ catalog, save }: { catalog: Catalog; save: Save }) {
  const [list, setList] = useState<Contact[]>(catalog.settings.contacts ?? []);
  const [socials, setSocials] = useState(catalog.settings.socials ?? {});
  const update = (i: number, patch: Partial<Contact>) => setList(list.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const valid = list.every((c) => c.label.trim() && c.phone.replace(/\D/g, "").length >= 7);

  return (
    <form
      className="form"
      style={{ maxWidth: 620 }}
      onSubmit={(e) => {
        e.preventDefault();
        save({ ...catalog, settings: { ...catalog.settings, contacts: list.map((c) => ({ ...c, label: c.label.trim(), phone: c.phone.trim() })), socials } }, "Contacts saved");
      }}
    >
      <p className="hint">These numbers show in the “Need help with an order?” box on your shop. Orders still go to the WhatsApp number in Settings.</p>
      {list.map((c, i) => (
        <div className="contact-row" key={c.id}>
          <div className="two">
            <div className="field">
              <label>Name</label>
              <input value={c.label} placeholder="e.g. Pharmacy" onChange={(e) => update(i, { label: e.target.value })} />
            </div>
            <div className="field">
              <label>Number</label>
              <input value={c.phone} inputMode="tel" placeholder="03xx xxxxxxx" onChange={(e) => update(i, { phone: e.target.value })} />
            </div>
          </div>
          <div className="contact-foot">
            <label className="check">
              <input type="checkbox" checked={c.whatsapp} onChange={(e) => update(i, { whatsapp: e.target.checked })} />
              Has WhatsApp
            </label>
            <button type="button" className="btn danger" onClick={() => setList(list.filter((_, j) => j !== i))}>Remove</button>
          </div>
        </div>
      ))}
      <div>
        <button type="button" className="btn secondary" onClick={() => setList([...list, { id: uid("contact"), label: "", phone: "", whatsapp: true }])}>
          + Add number
        </button>
      </div>

      <h3 style={{ margin: "18px 0 0" }}>Social media</h3>
      <p className="hint" style={{ margin: 0 }}>Paste the full link to your page. Leave empty to hide.</p>
      {(["facebook", "instagram", "tiktok"] as const).map((k) => (
        <div className="field" key={k}>
          <label>{k === "tiktok" ? "TikTok" : k[0].toUpperCase() + k.slice(1)}</label>
          <input value={socials[k] ?? ""} inputMode="url" placeholder="https://" onChange={(e) => setSocials({ ...socials, [k]: e.target.value.trim() })} />
        </div>
      ))}
      <div>
        <button className="btn" disabled={!valid}>Save contacts</button>
      </div>
    </form>
  );
}
