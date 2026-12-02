export type Category = {
  id: string;
  name: string;
  icon: string; // emoji shown on chips and image placeholders
  subtitle?: string;
};

export type Product = {
  id: string;
  name: string;
  categoryId: string;
  price: number; // PKR. 0 means "price on request"
  unit: string; // e.g. "1 kg", "500 ml", "per dozen"
  image?: string; // URL
  description?: string;
  inStock: boolean;
  featured?: boolean;
};

export type Settings = {
  shopName: string;
  tagline: string;
  whatsapp: string; // international format, digits only, e.g. 923191309897
  phone: string;
  address: string;
  serviceArea: string;
  deliveryNote: string;
  announcement: string;
  contacts?: Contact[];
  socials?: { facebook?: string; instagram?: string; tiktok?: string };
};

export type Contact = {
  id: string;
  label: string; // e.g. "Orders", "Landline", "Pharmacy"
  phone: string; // as displayed, e.g. 0319-1309897
  whatsapp: boolean; // show a WhatsApp button for this number
};

export type PromoTheme = "teal" | "ink" | "leaf" | "mist";
export type PromoAction = "category" | "whatsapp" | "call" | "link" | "none";

export type Promotion = {
  id: string;
  tag?: string; // small label, e.g. "Limited offer"
  title: string;
  subtitle?: string;
  image?: string;
  theme: PromoTheme;
  ctaLabel?: string;
  ctaType: PromoAction;
  ctaValue?: string; // category id, phone number or URL
  active: boolean;
};

export type Catalog = {
  settings: Settings;
  categories: Category[];
  products: Product[];
  promotions?: Promotion[];
  updatedAt: string;
};
