import { useCallback, useEffect, useRef, useState } from "react";
import { CATS, ITEMS, PROMOS, SLIDES, catById, waLink } from "./catalog.js";

const HELP_LINK = "https://wa.me/923191309897?text=Hi%20Nexdo%2C%20I%20need%20some%20help";

const Use = ({ id, ...rest }) => (
  <svg className="i" aria-hidden="true" {...rest}>
    <use href={"#" + id} />
  </svg>
);
const WaIcon = () => (
  <svg aria-hidden="true">
    <use href="#wa" />
  </svg>
);
const ChevL = () => (
  <svg viewBox="0 0 24 24">
    <path d="M15 18 9 12l6-6" />
  </svg>
);
const ChevR = () => (
  <svg viewBox="0 0 24 24">
    <path d="m9 18 6-6-6-6" />
  </svg>
);
const PlayIcon = () => (
  <svg viewBox="0 0 24 24">
    <path d="M8 5v14l11-7z" />
  </svg>
);
const CartO = () => (
  <span className="o" aria-hidden="true">
    <svg className="i">
      <use href="#i-cart" />
    </svg>
  </span>
);

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("nexdo-cart") || "{}");
    const cart = saved.cart || {};
    Object.keys(cart).forEach((k) => {
      if (!ITEMS[k]) delete cart[k];
    });
    return { cart, custom: saved.custom || [] };
  } catch {
    return { cart: {}, custom: [] };
  }
}

function getHash() {
  return (window.location.hash || "#home").slice(1);
}

/* ---------- shared bits ---------- */

function Ctrl({ id, q, outOfStock, setQty }) {
  if (outOfStock)
    return (
      <button className="add" type="button" disabled aria-disabled="true">
        Unavailable
      </button>
    );
  if (!q)
    return (
      <button className="add" type="button" aria-label="Add to cart" onClick={() => setQty(id, 1)}>
        <Use id="i-cart" />
        <span>Add</span>
      </button>
    );
  return (
    <div className="stepper">
      <button type="button" aria-label="Remove one" onClick={() => setQty(id, q - 1)}>
        −
      </button>
      <span>{q}</span>
      <button type="button" aria-label="Add one" onClick={() => setQty(id, q + 1)}>
        +
      </button>
    </div>
  );
}

function ItemCard({ it, cart, setQty }) {
  return (
    <article className={"item" + (it.outOfStock ? " oos" : "")} data-id={it.id}>
      <div className="pic">
        <img src={it.img} alt={it.name} loading="lazy" />
      </div>
      <h3>{it.name}</h3>
      <p className="meta">
        {it.sub} · {it.unit}
      </p>
      {it.outOfStock && <span className="oos-tag">Out of stock</span>}
      <div className="row">
        <span className="price">Price on WhatsApp</span>
        <Ctrl id={it.id} q={cart[it.id] || 0} outOfStock={it.outOfStock} setQty={setQty} />
      </div>
    </article>
  );
}

function PCard({ it, namePfx, cart, setQty }) {
  const [fav, setFav] = useState(false);
  const full = namePfx + it.name;
  return (
    <article className={"item pcard" + (it.outOfStock ? " oos" : "")} data-id={it.id}>
      <div className="pic">
        <img src={it.img} alt={it.name} loading="lazy" />
      </div>
      <div className="trow">
        <h3>{full}</h3>
        <button className="fav" type="button" aria-label={"Save " + full} aria-pressed={fav ? "true" : "false"} onClick={() => setFav(!fav)}>
          <svg className="i">
            <use href="#i-heart" />
          </svg>
        </button>
      </div>
      <p className="meta">
        {full} · {it.unit}
      </p>
      {it.outOfStock && <span className="oos-tag">Out of stock</span>}
      <div className="row">
        <span className="price">Price on WhatsApp</span>
        <Ctrl id={it.id} q={cart[it.id] || 0} outOfStock={it.outOfStock} setQty={setQty} />
      </div>
    </article>
  );
}

/* ---------- home ---------- */

function Badge() {
  return (
    <span className="badge">
      <span className="bo">
        <Use id="i-cart" />
      </span>
      <span>
        <b>NEXDO</b>
        <small>Online Delivery</small>
      </span>
    </span>
  );
}

function SlideText({ kind }) {
  if (kind === "brand")
    return (
      <>
        <h1 className="big xl">
          NEXD
          <CartO />
          <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)" }}>O</span>
        </h1>
        <p className="big md">
          You Click, <br />
          We Deliver
        </p>
      </>
    );
  if (kind === "veg")
    return (
      <>
        <p className="big lg first">Fresh</p>
        <p className="big lg">Vegetables</p>
        <p className="big md">Delivered Daily</p>
      </>
    );
  return (
    <>
      <p className="big lg first">Personal</p>
      <p className="big lg">Care</p>
      <p className="big md">Soap · Shampoo · Creams</p>
    </>
  );
}

function Slider() {
  const [cur, setCur] = useState(0);
  const [tick, setTick] = useState(0); // bump to restart the autoplay timer
  const n = SLIDES.length;
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setCur((c) => (c + 1) % n), 6000);
    return () => clearInterval(t);
  }, [tick, n]);
  const go = (i) => {
    setCur((i + n) % n);
    setTick((t) => t + 1);
  };
  return (
    <div className="hero-wrap">
      <section className="slider" id="slider" aria-roledescription="carousel" aria-label="Nexdo offers">
        {SLIDES.map((sl, i) => {
          const kind = sl.l && sl.r ? "" : sl.l ? " one-l" : " one-r";
          return (
            <div key={i} className={"slide" + kind + (i === cur ? " on" : "")} role="group" aria-roledescription="slide" aria-label={i + 1 + " of " + n}>
              {sl.l && (
                <div className={"pic l" + (sl.r ? "" : " only")}>
                  <img src={sl.l} alt={sl.la} />
                </div>
              )}
              <div className="txt">
                <Badge />
                <SlideText kind={sl.kind} />
              </div>
              {sl.r && (
                <div className={"pic r" + (sl.l ? "" : " only")}>
                  <img src={sl.r} alt={sl.ra} />
                </div>
              )}
            </div>
          );
        })}
        <button className="arrow prev" type="button" aria-label="Previous slide" onClick={() => go(cur - 1)}>
          <ChevL />
        </button>
        <button className="arrow next" type="button" aria-label="Next slide" onClick={() => go(cur + 1)}>
          <ChevR />
        </button>
        <div className="dots">
          {SLIDES.map((_, i) => (
            <button key={i} type="button" aria-label={"Go to slide " + (i + 1)} className={i === cur ? "on" : undefined} onClick={() => go(i)} />
          ))}
        </div>
      </section>
    </div>
  );
}

function CategoryRow({ openCartCustom }) {
  const row = useRef(null);
  const step = () => {
    const c = row.current.querySelector(".cat");
    return c ? (c.getBoundingClientRect().width + 20) * 3 : 300;
  };
  return (
    <div className="catrow">
      <button className="rowarrow prev" type="button" aria-label="Scroll categories left" onClick={() => row.current.scrollBy({ left: -step(), behavior: "smooth" })}>
        <ChevL />
      </button>
      <div className="cats" id="cats" ref={row}>
        <a className="cat brand" href="#about">
          <div className="cat-tile">
            <span className="bt">
              NEXD
              <CartO />
            </span>
            <span className="bs">
              You Click,
              <br />
              We Deliver
            </span>
          </div>
          <b>Nexdo</b>
        </a>
        {CATS.map((c) => (
          <a key={c.id} className="cat" href={"#cat-" + c.id}>
            <div className="cat-tile">
              <img src={c.img} alt={c.name} loading="lazy" />
            </div>
            <b>{c.name}</b>
            <span>{c.list.length} items</span>
          </a>
        ))}
        <a
          className="cat any"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            openCartCustom();
          }}
        >
          <div className="cat-tile" aria-hidden="true">
            <svg className="i">
              <use href="#i-list" />
            </svg>
          </div>
          <b>Anything Else</b>
          <span>Write your own list</span>
        </a>
      </div>
      <button className="rowarrow next" type="button" aria-label="Scroll categories right" onClick={() => row.current.scrollBy({ left: step(), behavior: "smooth" })}>
        <ChevR />
      </button>
    </div>
  );
}

function PromoSection({ pr, cart, setQty }) {
  const row = useRef(null);
  const st = () => row.current.clientWidth * 0.8;
  return (
    <section className="sec promo-sec" style={{ paddingTop: 0 }}>
      <div className="wrap wide">
        <div className="sec-title">
          <h2>{pr.title}</h2>
        </div>
        <a
          className={"promo-banner" + (pr.photo ? " has-photo" : "") + (pr.kind ? " k-" + pr.kind : "")}
          href={"#cat-" + pr.linkCat}
          style={{ "--pb": pr.photo ? "url(" + pr.photo + ")" : pr.bg }}
          aria-label={pr.title}
        >
          {pr.kind === "meat" ? (
            <div className="pt meat">
              <span className="m1">{pr.l1}</span>
              <span className="m2">{pr.l2}</span>
              <span className="m3">{pr.l3}</span>
              <span className="m4">{pr.tag}</span>
            </div>
          ) : (
            <div className="pt">
              <span className="s1">{pr.l1}</span>
              <span className="s2">{pr.l2}</span>
              <span className="s3">{pr.tag}</span>
            </div>
          )}
          <div className="pp">
            <img src={pr.img} alt="" loading="lazy" />
          </div>
        </a>
        <div className="prow-panel">
          <button className="rowarrow prev" type="button" aria-label="Scroll left" onClick={() => row.current.scrollBy({ left: -st(), behavior: "smooth" })}>
            <ChevL />
          </button>
          <div className="prow" ref={row}>
            {pr.list.map((it) => (
              <PCard key={it.id} it={it} namePfx={pr.namePfx} cart={cart} setQty={setQty} />
            ))}
          </div>
          <button className="rowarrow next" type="button" aria-label="Scroll right" onClick={() => row.current.scrollBy({ left: st(), behavior: "smooth" })}>
            <ChevR />
          </button>
        </div>
        <a className="viewall" href={"#cat-" + pr.linkCat}>
          View all →
        </a>
      </div>
    </section>
  );
}

function PromoVideo() {
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);
  return (
    <section className="sec video-sec-wrap">
      <div className="wrap">
        <div className="sec-title">
          <h2>See Nexdo in Action</h2>
        </div>
        <div className="video-sec">
          <div className="v-wrap">
            <video
              id="promoVideo"
              ref={video}
              poster="/images/promo-main-poster.jpg"
              playsInline
              preload="none"
              controls={playing}
              onPause={() => {
                if (video.current.currentTime === 0) setPlaying(false);
              }}
            >
              <source src="/videos/promo-main.mp4" type="video/mp4" />
            </video>
            <button
              className={"v-play" + (playing ? " playing" : "")}
              id="promoPlayBtn"
              type="button"
              aria-label="Play the Nexdo promotional video"
              onClick={() => {
                setPlaying(true);
                video.current.play();
              }}
            >
              <PlayIcon />
            </button>
          </div>
          <div className="v-copy">
            <h2>You Click, We Deliver</h2>
            <p>Our riders, our branded delivery bags, our everyday run across Balambat and Timergara — see what ordering from Nexdo actually looks like.</p>
            <a className="viewall" href={waLink("Hi Nexdo, I'd like to place an order")} target="_blank" rel="noopener">
              Order now on WhatsApp →
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function VideoTile({ src, poster, cap }) {
  const v = useRef(null);
  const [playing, setPlaying] = useState(false);
  return (
    <div
      className={"g-tile g-vid" + (playing ? " playing" : "")}
      data-kind="video"
      onClick={() => {
        if (v.current.paused) {
          v.current.play();
          setPlaying(true);
        } else {
          v.current.pause();
          setPlaying(false);
        }
      }}
    >
      <video ref={v} src={src} poster={poster} muted loop playsInline preload="none" />
      <span className="g-play">
        <PlayIcon />
      </span>
      <span className="g-cap">{cap}</span>
    </div>
  );
}

function Gallery({ openLightbox }) {
  return (
    <section className="sec gallery-sec" style={{ paddingTop: 0 }}>
      <div className="wrap wide">
        <div className="sec-title">
          <h2>Nexdo Gallery</h2>
        </div>
        <div className="gallery-grid">
          <div className="g-tile" data-kind="image" onClick={() => openLightbox("/images/gallery-office.jpg")}>
            <img src="/images/gallery-office.jpg" alt="Inside the Nexdo office" loading="lazy" />
            <span className="g-cap">Our office</span>
          </div>
          <div className="g-tile" data-kind="image" onClick={() => openLightbox("/images/gallery-handoff.jpg")}>
            <img src="/images/gallery-handoff.jpg" alt="A Nexdo rider handing over an order" loading="lazy" />
            <span className="g-cap">Order handoff</span>
          </div>
          <VideoTile src="/videos/gallery-delivery.mp4" poster="/images/gallery-delivery-poster.jpg" cap="Out on delivery" />
          <VideoTile src="/videos/gallery-event.mp4" poster="/images/gallery-event-poster.jpg" cap="Nexdo at Al-Zamzam Mall" />
        </div>
      </div>
    </section>
  );
}

function Home({ cart, setQty, openCartCustom, openLightbox }) {
  return (
    <>
      <Slider />
      <section className="promise">
        <div className="wrap">
          <div>
            <span className="ic">
              <svg className="i">
                <use href="#i-gift" />
              </svg>
            </span>
            Free delivery on 1st order
          </div>
          <div>
            <span className="ic">
              <svg className="i">
                <use href="#i-shield" />
              </svg>
            </span>
            Safe &amp; secure deliveries
          </div>
          <div>
            <span className="ic">
              <svg className="i">
                <use href="#i-clock" />
              </svg>
            </span>
            On-time delivery
          </div>
          <div>
            <span className="ic">
              <svg className="i">
                <use href="#i-tag" />
              </svg>
            </span>
            Affordable delivery charges
          </div>
        </div>
      </section>
      <section className="sec" id="shop">
        <div className="wrap">
          <div className="sec-title">
            <h2>Shop by Category</h2>
          </div>
          <CategoryRow openCartCustom={openCartCustom} />
        </div>
      </section>
      {PROMOS.map((pr) => (
        <PromoSection key={pr.title} pr={pr} cart={cart} setQty={setQty} />
      ))}
      <PromoVideo />
      <Gallery openLightbox={openLightbox} />
      <section className="sec" id="about" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-title">
            <h2>How Nexdo works</h2>
          </div>
          <p style={{ maxWidth: "62ch", margin: "-2.2rem auto 2.4rem", textAlign: "center", color: "var(--muted)", fontSize: ".98rem", lineHeight: 1.6 }}>
            Nexdo is a WhatsApp-based delivery service for Balambat and Timergara, in Dir Lower, Khyber Pakhtunkhwa. Order groceries, fresh fruit and vegetables, meat, medicines, home care, baby products, personal care, beverages, snacks and bakery items straight from your phone &mdash; no app to install, no account to create. Send your list on WhatsApp, we confirm the price and delivery charge, and a Nexdo rider brings it to your door with cash on delivery.
          </p>
          <div className="steps">
            <div className="step">
              <span className="n">1</span>
              <div>
                <h3>Pick your items</h3>
                <p>Choose from the categories, or write anything you need in your order.</p>
              </div>
            </div>
            <div className="step">
              <span className="n">2</span>
              <div>
                <h3>Send on WhatsApp</h3>
                <p>Your list goes to Nexdo. We confirm prices and the delivery charge before buying.</p>
              </div>
            </div>
            <div className="step">
              <span className="n">3</span>
              <div>
                <h3>We deliver</h3>
                <p>A Nexdo rider brings your order to your door. Pay cash on delivery.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/* ---------- category & search ---------- */

function CategoryPage({ c, filter, setFilter, cart, setQty, openCartCustom }) {
  const subs = ["All", ...c.subs];
  const f = subs.includes(filter) ? filter : "All";
  const list = c.list.filter((it) => f === "All" || it.sub === f);
  return (
    <div className="wrap">
      <section className="banner" style={{ "--b1": c.b }}>
        <div>
          <a className="back" href="#home">
            <Use id="i-back" />
            All categories
          </a>
          <h1>{c.name}</h1>
          <span className="tag">{c.tag}</span>
          <div className="badges">
            {c.badges.map((b) => (
              <span key={b}>
                <Use id="i-check" />
                {b}
              </span>
            ))}
          </div>
        </div>
        <div className="art">
          <img src={c.img} alt={c.name} />
        </div>
      </section>
      <div className="filters" role="tablist" aria-label={c.name + " sections"}>
        {subs.map((s) => (
          <button key={s} type="button" className={"chip" + (s === f ? " on" : "")} role="tab" aria-selected={s === f} onClick={() => setFilter(s)}>
            {s}
          </button>
        ))}
      </div>
      <div className="grid-head">
        <h2>{f === "All" ? c.name : f}</h2>
        <small>{list.length} items</small>
      </div>
      <div className="items">
        {list.map((it) => (
          <ItemCard key={it.id} it={it} cart={cart} setQty={setQty} />
        ))}
      </div>
      <div className="anycard">
        <div>
          <h3>Can't find what you need?</h3>
          <p>Add any item, brand or shop name to your order and we'll get it for you.</p>
        </div>
        <button className="btn btn-white" style={{ background: "var(--brand)", color: "#fff" }} type="button" onClick={openCartCustom}>
          Write it in your order
        </button>
      </div>
    </div>
  );
}

function SearchPage({ query, cart, setQty, addCustomItem }) {
  const q = query.toLowerCase();
  const hits = [];
  CATS.forEach((c) =>
    c.list.forEach((it) => {
      if ((it.name + " " + it.sub + " " + c.name).toLowerCase().indexOf(q) >= 0) hits.push(it);
    }),
  );
  return (
    <div className="wrap" style={{ paddingTop: "1.4rem" }}>
      <div className="grid-head">
        <h2>Results for "{query}"</h2>
        <small>{hits.length} items</small>
      </div>
      {hits.length ? (
        <div className="items">
          {hits.map((it) => (
            <ItemCard key={it.id} it={it} cart={cart} setQty={setQty} />
          ))}
        </div>
      ) : (
        <p className="empty">No match in our list, but we can still bring it. Add it to your order as a custom item.</p>
      )}
      <div className="anycard">
        <div>
          <h3>Not in the list?</h3>
          <p>Add "{query}" as a custom item and we'll find it for you.</p>
        </div>
        <button className="btn" style={{ background: "var(--brand)", color: "#fff" }} type="button" onClick={() => addCustomItem(query)}>
          Add "{query}"
        </button>
      </div>
    </div>
  );
}

/* ---------- app ---------- */

export default function App() {
  const [hash, setHash] = useState(getHash);
  const [search, setSearch] = useState("");
  const query = search.trim();
  const [filter, setFilter] = useState("All");
  const [{ cart, custom }, setOrder] = useState(loadCart);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [customInput, setCustomInput] = useState("");
  const [form, setForm] = useState({ cName: "", cPhone: "", cAddress: "", cArea: "Balambat", cPay: "Cash on delivery", cNote: "" });
  const [err, setErr] = useState("");
  const customRef = useRef(null);

  // Persist the cart exactly like the original ("nexdo-cart" in localStorage).
  useEffect(() => {
    try {
      localStorage.setItem("nexdo-cart", JSON.stringify({ cart, custom }));
    } catch {
      /* ignore */
    }
  }, [cart, custom]);

  // Hash routing.
  useEffect(() => {
    const onHash = () => {
      setFilter("All");
      setSearch("");
      setHash(getHash());
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const cat = hash.indexOf("cat-") === 0 ? catById(hash.slice(4)) : null;
  const navKey = query ? "" : cat ? hash : "home";

  useEffect(() => {
    if (query) return;
    if (!cat && (hash === "shop" || hash === "about")) {
      const s = document.getElementById(hash);
      if (s) s.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
    // only on route change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hash]);

  // Category menu: close on outside click / Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e) => {
      if (!e.target.closest(".catdrop")) setMenuOpen(false);
    };
    document.addEventListener("click", onDoc);
    return () => document.removeEventListener("click", onDoc);
  }, [menuOpen]);

  // Escape closes menu, drawer and lightbox.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      setDrawerOpen(false);
      setLightboxSrc(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawerOpen || lightboxSrc ? "hidden" : "";
  }, [drawerOpen, lightboxSrc]);

  const setQty = useCallback((id, q) => {
    setOrder((o) => {
      const next = { ...o.cart };
      if (q <= 0) delete next[id];
      else next[id] = q;
      return { ...o, cart: next };
    });
  }, []);

  const count = Object.values(cart).reduce((a, b) => a + b, 0) + custom.length;

  const openCart = () => setDrawerOpen(true);
  const openCartCustom = () => {
    setDrawerOpen(true);
    setTimeout(() => customRef.current && customRef.current.focus(), 50);
  };
  const addCustomItem = (v) => {
    setOrder((o) => ({ ...o, custom: [...o.custom, v] }));
    setDrawerOpen(true);
  };
  const addCustom = () => {
    const v = customInput.trim();
    if (!v) return;
    setOrder((o) => ({ ...o, custom: [...o.custom, v] }));
    setCustomInput("");
  };
  const removeCustom = (i) => setOrder((o) => ({ ...o, custom: o.custom.filter((_, j) => j !== i) }));

  const field = (k) => ({ id: k, value: form[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) });

  const sendOrder = () => {
    const val = (k) => (form[k] || "").trim();
    if (!count) {
      setErr("Add at least one item to your order.");
      return;
    }
    const miss = [];
    if (!val("cName")) miss.push("name");
    if (!val("cPhone")) miss.push("phone");
    if (!val("cAddress")) miss.push("address");
    if (miss.length) {
      setErr("Please add your " + miss.join(", ") + ".");
      return;
    }
    setErr("");
    const lines = ["*New Nexdo order*", ""];
    CATS.forEach((c) => {
      const rows = c.list.filter((it) => cart[it.id]);
      if (rows.length) {
        lines.push("*" + c.name + "*");
        rows.forEach((it) => lines.push("• " + it.name + " (" + it.unit + ") × " + cart[it.id]));
        lines.push("");
      }
    });
    if (custom.length) {
      lines.push("*Other items*");
      custom.forEach((c) => lines.push("• " + c));
      lines.push("");
    }
    lines.push("Name: " + val("cName"), "Phone: " + val("cPhone"), "Area: " + val("cArea"), "Address: " + val("cAddress"), "Payment: " + val("cPay"));
    if (val("cNote")) lines.push("Note: " + val("cNote"));
    const a = document.createElement("a");
    a.href = waLink(lines.join("\n"));
    a.target = "_blank";
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const ids = Object.keys(cart);

  let page;
  if (query) page = <SearchPage query={query} cart={cart} setQty={setQty} addCustomItem={addCustomItem} />;
  else if (cat) page = <CategoryPage c={cat} filter={filter} setFilter={setFilter} cart={cart} setQty={setQty} openCartCustom={openCartCustom} />;
  else page = <Home key={hash} cart={cart} setQty={setQty} openCartCustom={openCartCustom} openLightbox={setLightboxSrc} />;

  return (
    <>
      <header className="top">
        <div className="wrap row1">
          <a className="logo" href="#home" aria-label="Nexdo home">
            <span className="logo-word">
              NEXD
              <span className="logo-o" aria-hidden="true">
                <svg className="i">
                  <use href="#i-cart" />
                </svg>
              </span>
            </span>
            <small>
              <b>&gt;</b> You Click, We Deliver <b>&lt;</b>
            </small>
          </a>
          <div className="deliver">
            <Use id="i-pin" />
            <div>
              <b>Delivery to</b>
              <span>Balambat, Timergara</span>
            </div>
          </div>
          <label className="search">
            <Use id="i-search" />
            <input id="q" type="search" placeholder="Looking for something? Start here…" aria-label="Search products" autoComplete="off" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          <a className="toplink" href="#about">
            About Us
          </a>
          <button className="cart-btn" id="openCart" type="button" aria-label="Open your cart" onClick={openCart}>
            <Use id="i-cart" />
            <span className="lbl">Cart</span>
            <span className="count" id="cartCount">
              {count}
            </span>
          </button>
        </div>
        <div className="row2wrap">
          <div className="wrap row2">
            <div className="catdrop">
              <button
                className="catbtn"
                id="catBtn"
                type="button"
                aria-expanded={menuOpen ? "true" : "false"}
                aria-controls="catnav"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(!menuOpen);
                }}
              >
                <Use id="i-menu" />
                Categories
                <Use id="i-down" style={{ width: "1em" }} />
              </button>
              <nav className="catmenu" id="catnav" aria-label="Categories" hidden={!menuOpen} onClick={() => setMenuOpen(false)}>
                <a href="#home" className={navKey === "home" ? "on" : undefined}>
                  <img src="/images/cat-groceries.jpg" alt="" style={{ visibility: "hidden" }} />
                  All categories
                </a>
                {CATS.map((c) => (
                  <a key={c.id} href={"#cat-" + c.id} className={navKey === "cat-" + c.id ? "on" : undefined}>
                    <img src={c.img} alt="" />
                    {c.name}
                  </a>
                ))}
              </nav>
            </div>
            <span className="contact ph">
              <Use id="i-phone" />
              0945-823 322
            </span>
            <span className="contact">
              <Use id="i-wa-line" />
              0319-1309897
            </span>
            <span className="welcome">Welcome to Nexdo</span>
          </div>
        </div>
      </header>

      <main id="app">{page}</main>

      <footer>
        <div className="wrap">
          <div className="foot-wa">
            <p>Need Help? Chat with NEXDO on WhatsApp</p>
            <a href={HELP_LINK} target="_blank" rel="noopener">
              <WaIcon />
              Chat on WhatsApp
            </a>
          </div>
          <div>
            <div className="brandline">NEXDO</div>
            <p style={{ marginTop: ".4rem" }}>You Click, We Deliver. Groceries, fresh food, medicines and household items brought to your door.</p>
            <div className="follow">
              <h3>Follow NEXDO</h3>
              <div className="follow-row">
                <a className="soc fb" href="https://www.facebook.com/profile.php?id=61595836630491&mibextid=ZbWKwL" target="_blank" rel="noopener" aria-label="NEXDO on Facebook">
                  <svg aria-hidden="true">
                    <use href="#i-fb" />
                  </svg>
                </a>
                <a className="soc ig" href="https://www.instagram.com/nexdo11" target="_blank" rel="noopener" aria-label="NEXDO on Instagram">
                  <svg aria-hidden="true">
                    <use href="#i-ig" />
                  </svg>
                </a>
                <a className="soc tt" href="https://www.tiktok.com/@nexdo11" target="_blank" rel="noopener" aria-label="NEXDO on TikTok">
                  <svg aria-hidden="true">
                    <use href="#i-tt" />
                  </svg>
                </a>
              </div>
            </div>
            <p style={{ marginTop: ".8rem", fontSize: ".78rem", opacity: 0.75 }}>Some images: Freepik</p>
          </div>
          <div>
            <h3>Contact</h3>
            <ul>
              <li>
                Phone: <span className="num">0945-823 322</span>
              </li>
              <li>
                WhatsApp: <span className="num">0319-1309897</span>
              </li>
              <li>Balambat, near FC Public School</li>
            </ul>
          </div>
          <div>
            <h3>Why Nexdo</h3>
            <ul>
              <li>Free delivery on your first order</li>
              <li>Safe and secure deliveries</li>
              <li>On-time delivery</li>
              <li>Affordable delivery charges</li>
            </ul>
          </div>
        </div>
        <div className="app-badge">
          <img src="/images/nexdo-app-icon-192.png" alt="Nexdo app icon" width="34" height="34" loading="lazy" />
          <span>Nexdo — You Click, We Deliver</span>
        </div>
        <p className="dev-credit">
          Website by Manaf Yousafzai · <a href="tel:03098825090">0309-8825090</a>
        </p>
      </footer>

      <div className="cartbar" id="cartbar" hidden={count === 0}>
        <button type="button" id="cartbarBtn" onClick={openCart}>
          <span id="cartbarText">{count + (count === 1 ? " item" : " items") + " in your order"}</span>
          <span>View order →</span>
        </button>
      </div>
      <a className="wa-float" href={HELP_LINK} target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">
        <span className="tip">Chat with us</span>
        <WaIcon />
      </a>

      <div
        className="lightbox"
        id="lightbox"
        hidden={!lightboxSrc}
        role="dialog"
        aria-modal="true"
        aria-label="Nexdo gallery image"
        onClick={(e) => {
          if (e.target === e.currentTarget) setLightboxSrc(null);
        }}
      >
        <button className="lb-close" id="lightboxClose" type="button" aria-label="Close" onClick={() => setLightboxSrc(null)}>
          ×
        </button>
        {lightboxSrc && <img id="lightboxImg" src={lightboxSrc} alt="" />}
      </div>

      <div className="scrim" id="scrim" hidden={!drawerOpen} onClick={() => setDrawerOpen(false)} />
      <aside className="drawer" id="drawer" hidden={!drawerOpen} aria-label="Your order" role="dialog" aria-modal="true">
        <div className="d-head">
          <h2>Your order</h2>
          <button className="x" id="closeCart" type="button" aria-label="Close" onClick={() => setDrawerOpen(false)}>
            ×
          </button>
        </div>
        <div className="d-body">
          <div id="lines">
            {!ids.length && !custom.length ? (
              <p className="empty" style={{ padding: ".5rem 0" }}>
                Your order is empty. Add items from the categories, or write anything below.
              </p>
            ) : (
              <div style={{ display: "grid", gap: ".8rem" }}>
                {ids.map((id) => {
                  const it = ITEMS[id];
                  return (
                    <div className="line" key={id}>
                      <span className="e" aria-hidden="true">
                        <img src={it.img} alt="" />
                      </span>
                      <span className="t">
                        {it.name}
                        <small>{it.unit}</small>
                      </span>
                      <Ctrl id={id} q={cart[id]} setQty={setQty} />
                    </div>
                  );
                })}
                {custom.map((c, i) => (
                  <div className="line" key={"c" + i}>
                    <span className="e" aria-hidden="true">
                      <svg className="i">
                        <use href="#i-list" />
                      </svg>
                    </span>
                    <span className="t">
                      {c}
                      <small>Custom item</small>
                    </span>
                    <button className="rm" type="button" onClick={() => removeCustom(i)}>
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="field">
            <label htmlFor="customItem">Need something not listed?</label>
            <div className="custom-add">
              <input
                id="customItem"
                ref={customRef}
                placeholder="e.g. 2 kg kinnow, Panadol strip"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustom();
                  }
                }}
              />
              <button type="button" id="addCustom" onClick={addCustom}>
                Add
              </button>
            </div>
          </div>
          <div className="divider"></div>
          <div className="two">
            <div className="field">
              <label htmlFor="cName">Name</label>
              <input {...field("cName")} autoComplete="name" placeholder="Your name" />
            </div>
            <div className="field">
              <label htmlFor="cPhone">Phone</label>
              <input {...field("cPhone")} type="tel" inputMode="tel" autoComplete="tel" placeholder="03XX XXXXXXX" />
            </div>
          </div>
          <div className="field">
            <label htmlFor="cAddress">Delivery address</label>
            <input {...field("cAddress")} autoComplete="street-address" placeholder="Area, street, nearby landmark" />
          </div>
          <div className="two">
            <div className="field">
              <label htmlFor="cArea">Area</label>
              <select {...field("cArea")}>
                <option>Balambat</option>
                <option>Timergara</option>
                <option>Other (Dir Lower)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="cPay">Payment</label>
              <select {...field("cPay")}>
                <option>Cash on delivery</option>
                <option>JazzCash</option>
                <option>Easypaisa</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="cNote">
              Note for rider <span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 500 }}>(optional)</span>
            </label>
            <textarea {...field("cNote")} placeholder="Preferred shop, brand, delivery time…"></textarea>
          </div>
          <p className="note">Prices are confirmed on WhatsApp before we buy. Prescription medicines need a photo of the prescription, which you can send in the same chat.</p>
        </div>
        <div className="d-foot">
          <p className="err" id="err" role="alert">
            {err}
          </p>
          <button className="btn btn-wa" type="button" id="sendOrder" onClick={sendOrder}>
            <WaIcon />
            Send order on WhatsApp
          </button>
        </div>
      </aside>
    </>
  );
}
