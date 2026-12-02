"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Catalog, Product, Promotion } from "@/lib/types";
import {
  buildOrderMessage,
  cartTotal,
  formatPrice,
  whatsappLink,
  type CartLine,
  type Customer,
} from "@/lib/format";
import { productEmoji } from "@/lib/emoji";
import { CartO } from "./Logo";
import { PhoneIcon, PinIcon, SearchIcon, WhatsAppIcon } from "./icons";

const CART_KEY = "nexdo_cart_v1";
const CUSTOMER_KEY = "nexdo_customer_v1";

type Cart = Record<string, number>; // productId -> qty

const tel = (n: string) => `tel:${n.replace(/[^\d+]/g, "")}`;
const intl = (n: string) => {
  const d = n.replace(/\D/g, "");
  return d.startsWith("0") ? `92${d.slice(1)}` : d;
};

export default function Shop({ catalog }: { catalog: Catalog }) {
  const { settings, categories } = catalog;
  const promotions = (catalog.promotions ?? []).filter((p) => p.active);
  const contacts = settings.contacts ?? [];
  const [cart, setCart] = useState<Cart>({});
  const [active, setActive] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const productsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setCart(JSON.parse(localStorage.getItem(CART_KEY) || "{}") as Cart);
    } catch {}
  }, []);
  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  const byId = useMemo(() => new Map(catalog.products.map((p) => [p.id, p])), [catalog.products]);
  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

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
    .map((c, i) => ({ cat: c, index: i + 1, items: visible.filter((p) => p.categoryId === c.id) }))
    .filter((s) => s.items.length > 0);

  const emojiFor = (p: Product) => productEmoji(p.name, catById.get(p.categoryId)?.icon ?? "🛒");

  const showCategory = (id: string) => {
    setActive(id);
    setQuery("");
    requestAnimationFrame(() => productsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const promoHref = (p: Promotion): string | undefined => {
    if (p.ctaType === "whatsapp") {
      const num = p.ctaValue ? intl(p.ctaValue) : settings.whatsapp;
      return whatsappLink(num, `Assalam o Alaikum ${settings.shopName}, I'm interested in: ${p.title}`);
    }
    if (p.ctaType === "call") return tel(p.ctaValue || settings.phone);
    if (p.ctaType === "link" && p.ctaValue) return p.ctaValue;
    return undefined;
  };

  return (
    <main className="sf">
      <header className="sf-top">
        <a href="/" className="sf-brand" aria-label={`${settings.shopName} home`}>
          <span className="sf-word">NEXD</span>
          <CartO size={30} color="#fff" />
        </a>
        <div className="sf-loc">
          <PinIcon size={16} />
          <span>
            <small>Delivering in</small>
            {settings.serviceArea.split(",")[0]}
          </span>
        </div>
        <a className="sf-iconbtn" href={tel(settings.phone)} aria-label={`Call ${settings.phone}`}>
          <PhoneIcon size={18} />
        </a>
      </header>

      <section className="sf-hero">
        <svg className="sf-speed" viewBox="0 0 120 60" aria-hidden="true">
          <rect x="30" y="8" width="90" height="7" rx="3.5" />
          <rect x="10" y="24" width="110" height="7" rx="3.5" />
          <rect x="46" y="40" width="74" height="7" rx="3.5" />
        </svg>
        <p className="sf-eyebrow">
          <span className="sf-dot" /> {settings.tagline}
        </p>
        <h1 className="sf-h1">
          Your bazaar,
          <br />
          <em>at your door.</em>
        </h1>
        {settings.announcement && (
          <p className="sf-urdu" lang="ur" dir="rtl">
            {settings.announcement}
          </p>
        )}
        <label className="sf-search">
          <SearchIcon size={20} />
          <input
            type="search"
            placeholder="Search atta, milk, medicine…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value) setActive("all");
            }}
            onKeyDown={(e) => e.key === "Enter" && productsRef.current?.scrollIntoView({ behavior: "smooth" })}
            aria-label="Search products"
          />
        </label>
      </section>

      {promotions.length > 0 && !q && (
        <PromoCarousel promos={promotions} hrefFor={promoHref} onCategory={showCategory} />
      )}

      {!q && (
        <section className="sf-block" aria-labelledby="cat-h">
          <div className="sf-head">
            <h2 id="cat-h">Shop by category</h2>
            <span className="sf-count">{catalog.products.length} items</span>
          </div>
          <div className="sf-cats">
            {categories.map((c) => (
              <button key={c.id} className="sf-cat" onClick={() => showCategory(c.id)}>
                <span className="sf-cat-icon" aria-hidden="true">{c.icon}</span>
                <span className="sf-cat-name">{c.name}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {!q && (
        <section className="sf-steps" aria-label="How ordering works">
          <div className="sf-step"><b>1</b><span>Add items to your cart</span></div>
          <div className="sf-step"><b>2</b><span>Send the order on WhatsApp</span></div>
          <div className="sf-step"><b>3</b><span>We deliver to your door</span></div>
        </section>
      )}

      <div ref={productsRef} className="sf-anchor" />
      <nav className="sf-chips" aria-label="Filter by category">
        <button className={`sf-chip ${active === "all" ? "on" : ""}`} aria-pressed={active === "all"} onClick={() => setActive("all")}>
          All
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            className={`sf-chip ${active === c.id ? "on" : ""}`}
            aria-pressed={active === c.id}
            onClick={() => setActive(c.id)}
          >
            <span aria-hidden="true">{c.icon}</span> {c.name}
          </button>
        ))}
      </nav>

      {sections.length === 0 && (
        <div className="sf-empty">
          <p>Nothing matches “{query}”.</p>
          <a href={whatsappLink(settings.whatsapp, `Assalam o Alaikum, do you have: ${query}?`)} className="sf-btn ghost">
            <WhatsAppIcon size={18} /> Ask us on WhatsApp
          </a>
        </div>
      )}

      {sections.map(({ cat, index, items }) => (
        <section className="sf-block" key={cat.id} aria-labelledby={`h-${cat.id}`}>
          <div className="sf-sechead">
            <span className="sf-num" aria-hidden="true">{String(index).padStart(2, "0")}</span>
            <div>
              <h2 id={`h-${cat.id}`}>{cat.name}</h2>
              {cat.subtitle && <p>{cat.subtitle}</p>}
            </div>
          </div>
          <div className="sf-grid">
            {items.map((p, i) => (
              <ProductCard
                key={p.id}
                p={p}
                emoji={emojiFor(p)}
                tone={index % 4}
                delay={Math.min(i, 8)}
                qty={cart[p.id] || 0}
                setQty={(n) => setQty(p.id, n)}
              />
            ))}
          </div>
        </section>
      ))}

      {contacts.length > 0 && (
        <section className="sf-help" aria-labelledby="help-h">
          <h2 id="help-h">Need help with an order?</h2>
          <p>Call or message us. We reply fast.</p>
          <ul className="sf-contacts">
            {contacts.map((c) => (
              <li key={c.id}>
                <div>
                  <small>{c.label}</small>
                  <b>{c.phone}</b>
                </div>
                <span className="sf-contact-actions">
                  <a className="sf-round" href={tel(c.phone)} aria-label={`Call ${c.label}`}>
                    <PhoneIcon size={18} />
                  </a>
                  {c.whatsapp && (
                    <a className="sf-round wa" href={`https://wa.me/${intl(c.phone)}`} aria-label={`WhatsApp ${c.label}`}>
                      <WhatsAppIcon size={20} />
                    </a>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="sf-foot">
        <div className="sf-foot-mark">
          <span className="sf-word dark">NEXD</span>
          <CartO size={34} color="var(--teal)" />
        </div>
        <p className="sf-foot-tag">{settings.tagline}</p>
        <p className="sf-foot-addr">
          <PinIcon size={15} /> {settings.address}, {settings.serviceArea}
        </p>
        <Socials s={settings.socials} />
      </footer>

      {count > 0 && !open && (
        <button className="sf-cartbar" onClick={() => setOpen(true)}>
          <span className="sf-cartbar-count" aria-hidden="true">{count}</span>
          <span className="sf-cartbar-text">
            <b>View cart</b>
            <small>{count} item{count > 1 ? "s" : ""}</small>
          </span>
          <span className="sf-cartbar-total">Rs {total.toLocaleString("en-PK")}</span>
        </button>
      )}

      {open && (
        <CartDrawer
          lines={lines}
          total={total}
          catalog={catalog}
          emojiFor={emojiFor}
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

function Socials({ s }: { s?: { facebook?: string; instagram?: string; tiktok?: string } }) {
  const items = [
    { k: "Facebook", url: s?.facebook },
    { k: "Instagram", url: s?.instagram },
    { k: "TikTok", url: s?.tiktok },
  ].filter((x) => x.url);
  if (!items.length) return null;
  return (
    <p className="sf-socials">
      {items.map((x) => (
        <a key={x.k} href={x.url} target="_blank" rel="noreferrer">
          {x.k}
        </a>
      ))}
    </p>
  );
}

function PromoCarousel({
  promos,
  hrefFor,
  onCategory,
}: {
  promos: Promotion[];
  hrefFor: (p: Promotion) => string | undefined;
  onCategory: (id: string) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const paused = useRef(false);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setIdx(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (promos.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      const el = track.current;
      if (!el || paused.current) return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % promos.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    }, 5500);
    return () => clearInterval(t);
  }, [promos.length]);

  const go = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" });

  return (
    <section className="sf-promos" aria-roledescription="carousel" aria-label="Offers">
      <div
        className="sf-track"
        ref={track}
        onPointerDown={() => (paused.current = true)}
        onMouseEnter={() => (paused.current = true)}
        onMouseLeave={() => (paused.current = false)}
      >
        {promos.map((p, i) => {
          const href = hrefFor(p);
          const external = p.ctaType === "whatsapp" || p.ctaType === "link";
          return (
            <article
              key={p.id}
              className={`sf-promo t-${p.theme} ${p.image ? "has-img" : ""}`}
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${promos.length}`}
            >
              <div className="sf-promo-body">
                {p.tag && <span className="sf-promo-tag">{p.tag}</span>}
                <h3>{p.title}</h3>
                {p.subtitle && <p>{p.subtitle}</p>}
                {p.ctaType !== "none" && p.ctaLabel && (
                  p.ctaType === "category" ? (
                    <button className="sf-promo-cta" onClick={() => p.ctaValue && onCategory(p.ctaValue)}>
                      {p.ctaLabel} <span aria-hidden="true">→</span>
                    </button>
                  ) : (
                    <a className="sf-promo-cta" href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
                      {p.ctaType === "whatsapp" && <WhatsAppIcon size={18} />} {p.ctaLabel} <span aria-hidden="true">→</span>
                    </a>
                  )
                )}
              </div>
              {p.image ? (
                <img className="sf-promo-img" src={p.image} alt="" />
              ) : (
                <span className="sf-promo-ring" aria-hidden="true" />
              )}
            </article>
          );
        })}
      </div>
      {promos.length > 1 && (
        <div className="sf-dots">
          {promos.map((p, i) => (
            <button
              key={p.id}
              className={i === idx ? "on" : ""}
              onClick={() => go(i)}
              aria-label={`Show offer ${i + 1}`}
              aria-current={i === idx}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function ProductCard({
  p,
  emoji,
  tone,
  delay,
  qty,
  setQty,
}: {
  p: Product;
  emoji: string;
  tone: number;
  delay: number;
  qty: number;
  setQty: (n: number) => void;
}) {
  return (
    <article className={`sf-card ${p.inStock ? "" : "out"}`} style={{ animationDelay: `${delay * 40}ms` }}>
      <div className={`sf-card-media tone-${tone}`}>
        {p.image ? <img src={p.image} alt={p.name} loading="lazy" /> : <span className="sf-emoji" aria-hidden="true">{emoji}</span>}
        <span className="sf-unit">{p.unit}</span>
        {!p.inStock && <span className="sf-soldout">Out of stock</span>}
      </div>
      <div className="sf-card-body">
        <h3 className="sf-card-name">{p.name}</h3>
        <div className="sf-card-foot">
          <span className={`sf-price ${p.price > 0 ? "" : "req"}`}>
            {p.price > 0 ? (
              <>
                <small>Rs</small> {p.price.toLocaleString("en-PK")}
              </>
            ) : (
              "Price on request"
            )}
          </span>
          {qty > 0 ? (
            <span className="sf-stepper">
              <button onClick={() => setQty(qty - 1)} aria-label={`Remove one ${p.name}`}>−</button>
              <output aria-live="polite">{qty}</output>
              <button onClick={() => setQty(qty + 1)} aria-label={`Add one more ${p.name}`}>+</button>
            </span>
          ) : (
            <button className="sf-add" disabled={!p.inStock} onClick={() => setQty(1)} aria-label={`Add ${p.name} to cart`}>
              <span aria-hidden="true">+</span>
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
  emojiFor,
  setQty,
  onClose,
  onSent,
}: {
  lines: CartLine[];
  total: number;
  catalog: Catalog;
  emojiFor: (p: Product) => string;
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const set = (k: keyof Customer) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setC((prev) => ({ ...prev, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (c.name.trim().length < 2) errs.name = "Please enter your name";
    if (c.phone.replace(/\D/g, "").length < 10) errs.phone = "Please enter a valid phone number";
    if (c.address.trim().length < 5) errs.address = "Please enter your village or area and a landmark";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name: c.name, phone: c.phone, address: c.address }));
    const text = buildOrderMessage(lines, c, catalog.settings);
    window.open(whatsappLink(catalog.settings.whatsapp, text), "_blank");
    onSent();
  };

  return (
    <>
      <div className="sf-overlay" onClick={onClose} />
      <div className="sf-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-h">
        <div className="sf-handle" />
        <div className="sf-drawer-head">
          <h2 id="cart-h">Your cart</h2>
          <button className="sf-close" onClick={onClose} aria-label="Close cart">×</button>
        </div>

        {lines.length === 0 && <p className="sf-empty">Your cart is empty.</p>}
        <ul className="sf-lines">
          {lines.map(({ product: p, qty }) => (
            <li key={p.id}>
              <span className="sf-line-thumb">{p.image ? <img src={p.image} alt="" /> : emojiFor(p)}</span>
              <span className="sf-line-info">
                <b>{p.name}</b>
                <small>{p.unit} · {formatPrice(p.price)}</small>
              </span>
              <span className="sf-stepper">
                <button onClick={() => setQty(p.id, qty - 1)} aria-label={`Remove one ${p.name}`}>−</button>
                <output>{qty}</output>
                <button onClick={() => setQty(p.id, qty + 1)} aria-label={`Add one more ${p.name}`}>+</button>
              </span>
            </li>
          ))}
        </ul>

        {lines.length > 0 && (
          <>
            <div className="sf-total">
              <span>Total</span>
              <b>Rs {total.toLocaleString("en-PK")}</b>
            </div>
            <p className="sf-note">{catalog.settings.deliveryNote}</p>

            <form className="sf-form" onSubmit={submit} noValidate>
              <h3>Delivery details</h3>
              <div className="sf-field">
                <label htmlFor="name">Your name</label>
                <input id="name" value={c.name} onChange={set("name")} autoComplete="name" aria-invalid={!!errors.name} />
                {errors.name && <p className="sf-err">{errors.name}</p>}
              </div>
              <div className="sf-field">
                <label htmlFor="phone">Phone number</label>
                <input id="phone" type="tel" inputMode="tel" placeholder="03xx xxxxxxx" value={c.phone} onChange={set("phone")} autoComplete="tel" aria-invalid={!!errors.phone} />
                {errors.phone && <p className="sf-err">{errors.phone}</p>}
              </div>
              <div className="sf-field">
                <label htmlFor="address">Delivery address</label>
                <textarea id="address" rows={2} placeholder="Village or mohalla, nearest landmark" value={c.address} onChange={set("address")} aria-invalid={!!errors.address} />
                {errors.address && <p className="sf-err">{errors.address}</p>}
              </div>
              <div className="sf-field">
                <label htmlFor="note">Note (optional)</label>
                <input id="note" placeholder="e.g. deliver after Asr" value={c.note} onChange={set("note")} />
              </div>
              <button className="sf-wa" type="submit">
                <WhatsAppIcon /> Send order on WhatsApp
              </button>
              <p className="sf-note center">WhatsApp opens with your order ready. Just press send.</p>
            </form>
          </>
        )}
      </div>
    </>
  );
}
