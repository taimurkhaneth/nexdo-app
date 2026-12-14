import { RAW_CATS, PHOTOS } from "./data.js";

export const WA = "923191309897";

export function waLink(t) {
  return "https://wa.me/" + WA + "?text=" + encodeURIComponent(t);
}

// Same derivation as setCatalogue() in the original index.html.
export const ITEMS = {};
export const CATS = RAW_CATS.map((raw) => {
  const c = { ...raw, img: raw.img || "/images/cat-" + raw.id + ".jpg", subs: [] };
  c.list = raw.items.map((it, i) => {
    const slug = it[0].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const o = {
      id: c.id + "-" + i,
      name: it[0],
      sub: it[1],
      unit: it[3],
      cat: c.id,
      slug,
      outOfStock: !!it[4],
      img: PHOTOS[slug]
        ? "/images/products/" + slug + ".jpg"
        : it[1] === "Vegetables"
          ? "/images/banner-left.webp"
          : c.img,
    };
    ITEMS[o.id] = o;
    if (c.subs.indexOf(it[1]) < 0) c.subs.push(it[1]);
    return o;
  });
  return c;
});

export function catById(id) {
  return CATS.find((c) => c.id === id) || null;
}

export const SLIDES = [
  { l: "/images/banner-left.webp", la: "Fresh vegetables", r: "/images/banner-right.webp", ra: "Personal care products", kind: "brand" },
  { l: "/images/banner-left.webp", la: "Fresh vegetables", r: null, kind: "veg" },
  { l: null, r: "/images/banner-right.webp", ra: "Personal care products", kind: "care" },
];

// Promo sections, exactly as in the original PROMOS list.
export const PROMOS = [
  { title: "Vegetables", cat: "fresh", sub: "Vegetables", photo: "/images/banner-vegetables.jpg", kind: "vegphoto", prefix: "Fresh",
    bg: "radial-gradient(ellipse at 30% 40%,#f4ffd9 0%,#cdeb8b 35%,#6fb43c 75%,#3f7d22 100%)",
    l1: "Fresh", l2: "Vegetables", tag: "Delivered daily in Balambat & Timergara", img: "/images/banner-left.webp" },
  { title: "Fresh Meat & Chicken", cat: "fresh", sub: "Meat, Poultry & Fish", photo: "/images/banner-meat.jpg", prefix: "Fresh",
    bg: "radial-gradient(ellipse at 30% 40%,#ffffff 0%,#f3efe9 45%,#e2d8cc 100%)",
    kind: "meatphoto", l1: "Fresh", l2: "Chicken & Beef", l3: "Mutton & Fish", tag: "Cleaned & cut to order", img: "/images/cat-fresh.jpg" },
  { title: "Home Care", cat: "homecare", sub: null, photo: "/images/banner-homecare.jpg", kind: "homephoto", prefix: "",
    bg: "#e6f3f7", l1: "", l2: "", tag: "", img: "/images/cat-homecare.jpg" },
  { title: "Fruits", sources: [{ cat: "fresh", sub: "Fruits" }], prefix: "", photo: "/images/banner-fruits.jpg",
    bg: "radial-gradient(ellipse at 30% 40%,#fff3d6 0%,#ffd98a 35%,#f2a93c 75%,#c9780f 100%)",
    l1: "Fresh", l2: "Fruits", tag: "Picked fresh, delivered daily", img: "/images/cat-fresh.jpg" },
  { title: "Grocery", sources: [{ cat: "groceries", sub: null }], prefix: "", photo: "/images/banner-grocery.jpg",
    bg: "radial-gradient(ellipse at 30% 40%,#fff6e6 0%,#ffd48a 35%,#e08a1e 75%,#9a4f08 100%)",
    l1: "Everyday", l2: "Grocery", tag: "Your monthly ration, delivered", img: "/images/cat-groceries.jpg" },
  { title: "Dairy & Frozen", sources: [{ cat: "fresh", sub: "Eggs & Dairy" }, { cat: "groceries", sub: "Canned & Frozen" }], prefix: "", photo: "/images/banner-dairy-frozen.jpg",
    bg: "radial-gradient(ellipse at 30% 40%,#eaf6ff 0%,#bfe3fb 35%,#49a6e8 75%,#155a96 100%)",
    l1: "Dairy &", l2: "Frozen", tag: "Milk, cheese, butter and freezer essentials", img: "/images/cat-fresh.jpg" },
  { title: "Snacks & Beverages", sources: [{ cat: "snacks", sub: null }, { cat: "beverages", sub: null }], prefix: "", photo: "/images/banner-snacks-beverages.jpg",
    bg: "radial-gradient(ellipse at 30% 40%,#fff1e6 0%,#f0b27a 35%,#c9780f 75%,#5b3517 100%)",
    l1: "Snacks &", l2: "Beverages", tag: "Treats and drinks for every craving", img: "/images/cat-snacks.jpg" },
].map((pr) => {
  const srcs = pr.sources || [{ cat: pr.cat, sub: pr.sub }];
  const list = srcs.flatMap((s) => {
    const c = catById(s.cat);
    return c ? c.list.filter((it) => !s.sub || it.sub === s.sub) : [];
  });
  const prefix = pr.prefix || pr.prefix === "" ? pr.prefix : "Fresh";
  return { ...pr, list, linkCat: pr.cat || srcs[0].cat, namePfx: prefix ? prefix + " " : "" };
});
