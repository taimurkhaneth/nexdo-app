import type { Product, Settings } from "./types";

export const formatPrice = (n: number) =>
  n > 0 ? `Rs ${n.toLocaleString("en-PK")}` : "Price on request";

export type CartLine = { product: Product; qty: number };
export type Customer = { name: string; phone: string; address: string; note: string };

export function cartTotal(lines: CartLine[]) {
  return lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);
}

export function buildOrderMessage(lines: CartLine[], c: Customer, s: Settings) {
  const items = lines
    .map((l, i) => {
      const price = l.product.price > 0 ? `Rs ${(l.product.price * l.qty).toLocaleString("en-PK")}` : "price to confirm";
      return `${i + 1}. ${l.product.name} (${l.product.unit}) x ${l.qty} = ${price}`;
    })
    .join("\n");
  const total = cartTotal(lines);
  const onRequest = lines.some((l) => l.product.price <= 0);
  return [
    `*New ${s.shopName} Order*`,
    "",
    `*Name:* ${c.name}`,
    `*Phone:* ${c.phone}`,
    `*Address:* ${c.address}`,
    "",
    "*Items:*",
    items,
    "",
    `*Total:* Rs ${total.toLocaleString("en-PK")}${onRequest ? " + items priced on request" : ""}`,
    "(Delivery charges, if any, will be confirmed on WhatsApp)",
    c.note ? `\n*Note:* ${c.note}` : "",
  ]
    .join("\n")
    .trim();
}

export function whatsappLink(number: string, text: string) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}
