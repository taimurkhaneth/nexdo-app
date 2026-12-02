"use client";

import { useEffect, useMemo, useState } from "react";
import type { Catalog, Product } from "@/lib/types";
import {
  buildOrderMessage,
  cartTotal,
  formatPrice,
  whatsappLink,
  type CartLine,
  type Customer,
} from "@/lib/format";
import { Logo } from "./Logo";
import { PhoneIcon, PinIcon, SearchIcon, WhatsAppIcon } from "./icons";

const CART_KEY = "nexdo_cart_v1";
const CUSTOMER_KEY = "nexdo_customer_v1";

type Cart = Record<string, number>; // productId -> qty

export default function Shop({ catalog }: { catalog: Catalog }) {
  const { settings, categories } = catalog;
  const [cart, setCart] = useState<Cart>({});
  const [active, setActive] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY) || "{}") as Cart;
      setCart(saved);
    } catch {}
  }, []);
  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  const byId = useMemo(() => new Map(catalog.products.map((p) => [p.id, p])), [catalog.products]);

  const lines: CartLine[] = Object.entries(cart)
    .map(([id, qty]) => ({ product: byId.get(id) as Product, qty }))
    .filter((l) => l.product && l.product.inStock && l.qty > 0);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const total = cartTotal(lines);

  const setQty = (id: string, qty: number) =>
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[id];
      else next[id] = Math.min(qty, 99);
      return next;
    });

  const q = query.trim().toLowerCase();
  const visible = catalog.products.filter(
    (p) =>
      (active === "all" || p.categoryId === active) &&
      (!q || p.name.toLowerCase().includes(q) || p.unit.toLowerCase().includes(q))
  );
  const sections = categories
    .map((c) => ({ cat: c, items: visible.filter((p) => p.categoryId === c.id) }))
    .filter((s) => s.items.length > 0);

  const iconFor = (p: Product) => categories.find((c) => c.id === p.categoryId)?.icon ?? "🛒";

  return (
    <main className="shop">
      <header className="hero">
        <div className="hero-top">
          <Logo light size={34} />
          <a className="hero-call" href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}>
            <PhoneIcon size={14} /> {settings.phone}
          </a>
        </div>
        <div className="tagline">{settings.tagline}</div>
        {settings.announcement && <p className="urdu">{settings.announcement}</p>}
        <div className="hero-area">
          <PinIcon /> Delivering in {settings.serviceArea}
        </div>
      </header>

      <div className="search-wrap">
        <span className="search-icon"><SearchIcon /></span>
        <input
          className="search"
          type="search"
          placeholder="Search atta, milk, medicine..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search products"
        />
      </div>

      <div className="perks">
        <span className="perk">🛵 Free delivery on 1st order</span>
        <span className="perk">🛡️ Safe & secure</span>
        <span className="perk">⏱️ On-time delivery</span>
        <span className="perk">💬 Order on WhatsApp</span>
      </div>

      <nav className="chips" aria-label="Categories">
        <button className={`chip ${active === "all" ? "active" : ""}`} onClick={() => setActive("all")}>
          🛒 All
        </button>
        {categories.map((c) => (
          <button key={c.id} className={`chip ${active === c.id ? "active" : ""}`} onClick={() => setActive(c.id)}>
            {c.icon} {c.name}
          </button>
        ))}
      </nav>

      {sections.length === 0 && <div className="empty">No products found. Try another search.</div>}

      {sections.map(({ cat, items }) => (
        <section className="section" key={cat.id}>
          <div className="section-head">
            <span className="section-pill">{cat.name}</span>
            {cat.subtitle && <span className="section-sub">{cat.subtitle}</span>}
          </div>
          <div className="grid">
            {items.map((p) => (
              <ProductCard key={p.id} p={p} icon={iconFor(p)} qty={cart[p.id] || 0} setQty={(n) => setQty(p.id, n)} />
            ))}
          </div>
        </section>
      ))}

      <footer className="footer">
        <div><Logo size={22} /></div>
        <p>
          {settings.address} · {settings.serviceArea}
          <br />
          Call <a href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}>{settings.phone}</a> · WhatsApp{" "}
          <a href={`https://wa.me/${settings.whatsapp}`}>+{settings.whatsapp}</a>
        </p>
      </footer>

      {count > 0 && !open && (
        <button className="cartbar" onClick={() => setOpen(true)}>
          <span>
            <strong>{count} item{count > 1 ? "s" : ""} · Rs {total.toLocaleString("en-PK")}</strong>
            <small>{settings.deliveryNote}</small>
          </span>
          <span className="go">View cart</span>
        </button>
      )}

      {open && (
        <CartDrawer
          lines={lines}
          total={total}
          catalog={catalog}
          iconFor={iconFor}
          setQty={setQty}
          onClose={() => setOpen(false)}
          onSent={() => {
            setCart({});
            setOpen(false);
          }}
        />
      )}
    </main>
  );
}

function ProductCard({ p, icon, qty, setQty }: { p: Product; icon: string; qty: number; setQty: (n: number) => void }) {
  return (
    <article className={`card ${p.inStock ? "" : "out"}`}>
      <div className="card-img">
        {p.image ? <img src={p.image} alt={p.name} loading="lazy" /> : <span aria-hidden="true">{icon}</span>}
        {!p.inStock && <span className="badge out">Out of stock</span>}
      </div>
      <div className="card-body">
        <div className="card-name">{p.name}</div>
        <div className="card-unit">{p.unit}</div>
        <div className="card-foot">
          <span className={`price ${p.price > 0 ? "" : "req"}`}>{formatPrice(p.price)}</span>
          {qty > 0 ? (
            <span className="stepper">
              <button onClick={() => setQty(qty - 1)} aria-label="Remove one">−</button>
              <span>{qty}</span>
              <button onClick={() => setQty(qty + 1)} aria-label="Add one">+</button>
            </span>
          ) : (
            <button className="add" disabled={!p.inStock} onClick={() => setQty(1)} aria-label={`Add ${p.name}`}>
              +
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function CartDrawer({
  lines,
  total,
  catalog,
  iconFor,
  setQty,
  onClose,
  onSent,
}: {
  lines: CartLine[];
  total: number;
  catalog: Catalog;
  iconFor: (p: Product) => string;
  setQty: (id: string, n: number) => void;
  onClose: () => void;
  onSent: () => void;
}) {
  const [c, setC] = useState<Customer>({ name: "", phone: "", address: "", note: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof Customer, string>>>({});

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CUSTOMER_KEY) || "null");
      if (saved) setC({ ...saved, note: "" });
    } catch {}
  }, []);

  const set = (k: keyof Customer) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setC((prev) => ({ ...prev, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (c.name.trim().length < 2) errs.name = "Please enter your name";
    if (c.phone.replace(/\D/g, "").length < 10) errs.phone = "Please enter a valid phone number";
    if (c.address.trim().length < 5) errs.address = "Please enter your village / area and landmark";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name: c.name, phone: c.phone, address: c.address }));
    const text = buildOrderMessage(lines, c, catalog.settings);
    window.open(whatsappLink(catalog.settings.whatsapp, text), "_blank");
    onSent();
  };

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className="drawer" role="dialog" aria-label="Your cart">
        <div className="drawer-handle" />
        <h2>
          Your cart
          <button className="x" onClick={onClose} aria-label="Close">×</button>
        </h2>

        {lines.length === 0 && <p className="empty">Your cart is empty.</p>}
        {lines.map(({ product: p, qty }) => (
          <div className="line" key={p.id}>
            <div className="line-thumb">{p.image ? <img src={p.image} alt="" /> : iconFor(p)}</div>
            <div className="line-info">
              <div>{p.name}</div>
              <div>{p.unit} · {formatPrice(p.price)}</div>
            </div>
            <span className="stepper">
              <button onClick={() => setQty(p.id, qty - 1)} aria-label="Remove one">−</button>
              <span>{qty}</span>
              <button onClick={() => setQty(p.id, qty + 1)} aria-label="Add one">+</button>
            </span>
          </div>
        ))}

        {lines.length > 0 && (
          <>
            <div className="totals">
              <span>Total</span>
              <span>Rs {total.toLocaleString("en-PK")}</span>
            </div>
            <p className="hint">{catalog.settings.deliveryNote}</p>

            <form className="form" onSubmit={submit} noValidate>
              <div className="field">
                <label htmlFor="name">Your name</label>
                <input id="name" value={c.name} onChange={set("name")} autoComplete="name" />
                {errors.name && <div className="err">{errors.name}</div>}
              </div>
              <div className="field">
                <label htmlFor="phone">Phone number</label>
                <input id="phone" type="tel" inputMode="tel" placeholder="03xx xxxxxxx" value={c.phone} onChange={set("phone")} autoComplete="tel" />
                {errors.phone && <div className="err">{errors.phone}</div>}
              </div>
              <div className="field">
                <label htmlFor="address">Delivery address</label>
                <textarea id="address" rows={2} placeholder="Village / mohalla, nearest landmark" value={c.address} onChange={set("address")} />
                {errors.address && <div className="err">{errors.address}</div>}
              </div>
              <div className="field">
                <label htmlFor="note">Note (optional)</label>
                <input id="note" placeholder="e.g. deliver after Asr" value={c.note} onChange={set("note")} />
              </div>
              <button className="wa-btn" type="submit">
                <WhatsAppIcon /> Send order on WhatsApp
              </button>
            </form>
          </>
        )}
      </div>
    </>
  );
}
