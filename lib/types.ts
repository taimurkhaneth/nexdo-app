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
};

export type Catalog = {
  settings: Settings;
  categories: Category[];
  products: Product[];
  updatedAt: string;
};
