import { products } from "./menu";
export const money = (c) => "$" + (c / 100).toFixed(2);
export const stages = (mode) => [
  "Received",
  "Preparing",
  mode === "Pickup" ? "Ready for pickup" : "Out for delivery",
  "Completed",
];
export function price(cart, mode, stock = []) {
  if (
    !Array.isArray(cart) ||
    cart.length > 40 ||
    !["Delivery", "Pickup"].includes(mode)
  )
    throw Error("Invalid cart");
  const seen = new Set();
  const items = cart.map(({ id, qty }) => {
    const [key, index] = String(id).split("-"),
      p = products.find((x) => x.id === key),
      s = p?.sizes[index];
    if (
      !s?.price ||
      id !== key + "-" + Number(index) ||
      seen.has(id) ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > 30
    )
      throw Error("Invalid cart item");
    seen.add(id);
    const override = stock.find((x) => x.id === key);
    return {
      id,
      qty,
      name: p.name,
      size: s.name,
      img: p.img,
      cents: Math.round(s.price * 100) + (override?.delta || 0),
      sold: !!override?.sold,
    };
  });
  const subtotal = items.reduce((n, i) => n + i.cents * i.qty, 0),
    fee = mode === "Delivery" ? 299 : 0,
    tax = Math.round(subtotal * 0.08);
  return { items, subtotal, fee, tax, total: subtotal + fee + tax };
}
